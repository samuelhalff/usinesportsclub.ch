"use client";
import { campaignLabel, measuring, production, record } from "@/lib/measurement";
import { failureReason, leadType, nextAttempt, statusReason, type Attempt } from "@/lib/enquiry-event";
import { labelledSummary } from "@/lib/paid-campaign";
import { Arrow } from "@/components/ui/arrow";
import { useEffect, useRef, useState } from "react";
import { locale, t } from "@/lib/locale";
import { write, formsEnabled, tel, club, path } from "@/lib/club";
import { Button } from "@/components/ui/button";

// A confirmed request counts as one lead, however many times it was sent.
const confirmed = new Set<string>();

// In-memory only. Keep contact details across edits, and keep each
// message with its own topic. No persistence across page navigations.
type Stage = "idle" | "sending" | "sent" | "conflict" | "invalid" | "error" | "limited";
function useSubmission() {
  return useState<Attempt & { key: string; stage: Stage }>();
}
export function useEnquiryDraft() {
  const data = useRef<{ fields: Record<string, string>; notes: Record<string, string> }>({
    fields: {}, notes: {},
  });
  return { data, submission: useSubmission() };
}

export function Enquiry({
  draft,
  classLabel = "",
  summary = "",
  prompt = "",
  topic = "contact",
}: {
  draft?: ReturnType<typeof useEnquiryDraft>;
  classLabel?: string;
  summary?: string;
  prompt?: string;
  topic?: string;
}) {
  const [checked, setChecked] = useState<{
    context: string;
    body: string;
  } | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const feedback = useRef<HTMLDivElement>(null);
  // Keep the in-flight lock across unmounts when changing class or editing a visit.
  const localSubmission = useSubmission();
  const [submission, update] = draft?.submission ?? localSubmission;
  const key = JSON.stringify([topic, summary, prompt]);
  const same = submission?.key === key ? submission : undefined;
  const stage = submission?.stage === "sending" ? "sending" : same?.stage ?? "idle";
  const [showTest, toggleTest] = useState(false);
  const context = summary || prompt;
  const [copy, setCopy] = useState<{ text: string; ok: boolean }>();
  const started = useRef(false);
  const manual = useRef<HTMLTextAreaElement>(null);
  const current = copy?.text === context ? copy : null;
  if (production && (!formsEnabled || topic === "candidature"))
    return (
      <div className="actualContact">
        <a
          className="cta"
          href={
            write(t("Demande au club", "Club enquiry")) +
            (context ? "&body=" + encodeURIComponent(context) : "")
          }
        >
          {t("Écrire à la réception", "Email reception")}
        </a>
        <a className="line" href={tel}>
          {t("Appeler le club", "Call the club")} · {club.phone}
        </a>
      </div>
    );
  return (
    <form
      action="/api/contact"
      className="enquiry"
      method="post"
      autoComplete={formsEnabled ? "on" : "off"}
      onInput={(event) => {
        const field = event.target;
        if (draft && (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) {
          if (field.name === "note") draft.data.current.notes[topic] = field.value;
          if (["name", "email", "phone"].includes(field.name))
            draft.data.current.fields[field.name] = field.value;
        }
        if (formsEnabled && !started.current) {
          started.current = true;
          record("enquiry_start", "body", { lead_type: leadType(topic) });
        }
        setChecked(null);
        // A timeout may hide a successful creation. Keep its idempotency key
        // through edits, even when the visitor restores the original text.
        if (submission?.stage === "sent") update(undefined);
        else if (same && stage !== "sending") update({ ...same, stage: "idle" });
      }}
      onSubmit={async (event) => {
        event.preventDefault();
        const fields = event.currentTarget.querySelectorAll<
          HTMLInputElement | HTMLTextAreaElement
        >("input, textarea:not([readonly])");
        const values: Record<string, string> = {};
        for (const field of fields) {
          const value = field.value.trim();
          if (field.required && !value) {
            field.setCustomValidity(
              t("Complétez ce champ.", "Please fill in this field."),
            );
            field.reportValidity();
            return;
          }
          if (field.dataset.field) values[field.dataset.field] = value;
        }
        const { name, email, phone, note } = values;
        if (formsEnabled) {
          if (stage === "sending" || stage === "sent") return;
          const attempt = nextAttempt(
            same,
            { campaign: campaignLabel(), measured: measuring() },
            () => crypto.randomUUID(),
          );
          const { id, campaign, measured } = attempt;
          const setStage = (stage: Stage) => update({ key, stage, ...attempt });
          const lead_type = leadType(topic);
          if (!same && measured) record("enquiry_submit", "body", { lead_type }, campaign);
          setStage("sending");
          try {
            const result = await fetch("/api/contact", {
              method: "POST",
              credentials: "omit",
              redirect: "error",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...values,
                summary: labelledSummary(summary, campaign),
                topic,
                locale,
                id,
              }),
              signal: AbortSignal.timeout(28000),
            });
            if (result.status === 204 && draft) delete draft.data.current.notes[topic];
            if (result.status !== 204) {
              if (measured) record("enquiry_error", "body", { lead_type, error_reason: statusReason(result.status) }, campaign);
            } else if (!confirmed.has(id)) {
              confirmed.add(id);
              if (measured) record("generate_lead", "body", { lead_type }, campaign);
            }
            setStage(
              result.status === 204
                ? "sent"
                : result.status === 409
                  ? "conflict"
                  : result.status === 422
                    ? "invalid"
                    : result.status === 429
                      ? "limited"
                      : "error",
            );
          } catch (error) {
            if (measured) record("enquiry_error", "body", { lead_type, error_reason: failureReason(error) }, campaign);
            setStage("error");
          }
          requestAnimationFrame(() => feedback.current?.focus());
          return;
        }
        setChecked({
          context,
          body: [
            summary,
            note && t("Message", "Message") + "\n" + note,
            t("Coordonnées", "Contact details") +
              "\n" +
              [name, email, phone].filter(Boolean).join(" · "),
          ]
            .filter(Boolean)
            .join("\n\n"),
        });
        requestAnimationFrame(() => feedback.current?.focus());
      }}
      onChange={(e) => {
        const el = e.target;
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
          el.setCustomValidity("");
      }}
    >
      {!formsEnabled && (
        <>
          <div className="actualContact">
            {context ? (
              <>
                {prompt && <p>{prompt}</p>}
                <p>
                  {t(
                    "Copiez votre demande, puis collez-la dans le champ « Message » du formulaire du club.",
                    "Copy your enquiry, then paste it into the Message field on the club’s form.",
                  )}
                </p>
                <button
                  className="line copyRequest"
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(context);
                      setCopy({ text: context, ok: true });
                    } catch {
                      setCopy({ text: context, ok: false });
                      requestAnimationFrame(() => manual.current?.select());
                    }
                  }}
                >
                  {t("Copier ma demande", "Copy my enquiry")}
                </button>
                <div role="status">
                  {current &&
                    (current.ok
                      ? t("Demande copiée.", "Enquiry copied.")
                      : t(
                          "Copiez le texte sélectionné.",
                          "Copy the selected text.",
                        ))}
                </div>
                {current && !current.ok && (
                  <textarea
                    ref={manual}
                    aria-label={t("Demande à copier", "Enquiry to copy")}
                    readOnly
                    rows={5}
                    value={context}
                  />
                )}
              </>
            ) : (
              <p>
                {t(
                  "Le formulaire s’ouvre sur le site actuel du club.",
                  "The form opens on the club’s current website.",
                )}
              </p>
            )}
            <a
              className="cta actualForm"
              href="https://www.usinesportsclub.ch/contact"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("Ouvrir le formulaire du club", "Open the club’s form")}
              <Arrow direction="external" size={16} />
            </a>
          </div>
        </>
      )}
      {!formsEnabled && (
        <button
          type="button"
          className="line previewToggle"
          aria-expanded={showTest}
          onClick={() => toggleTest(!showTest)}
        >
          {showTest
            ? t("Fermer le test", "Close preview")
            : t("Tester le futur formulaire", "Preview the new form")}
        </button>
      )}
      <div className="enquiryFields" data-trial-sent={topic === "essai" && stage === "sent" ? "yes" : undefined} hidden={!formsEnabled && !showTest}>
        {!formsEnabled && (
          <p className="testNotice">
            {t(
              "Utilisez des coordonnées fictives. Ne saisissez aucune donnée médicale. Rien ne sera envoyé.",
              "Use sample details. Leave out any medical information. Nothing will be sent.",
            )}
          </p>
        )}
        {formsEnabled && (
          <label className="enquiryGuard" aria-hidden="true">
            Website
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              name="website"
              data-field="website"
              defaultValue=""
            />
          </label>
        )}
        <label>
          {t("Nom", "Name")}
          <input
            readOnly={stage === "sending"}
            required
            name="name"
            defaultValue={draft?.data.current.fields.name}
            autoComplete={formsEnabled ? "name" : "off"}
            data-field="name"
            type="text"
            maxLength={100}
          />
        </label>
        <label>
          {t("Adresse e-mail", "Email address")}
          <input
            required
            readOnly={stage === "sending"}
            name="email"
            defaultValue={draft?.data.current.fields.email}
            autoComplete={formsEnabled ? "email" : "off"}
            data-field="email"
            type="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
          />
        </label>
        <label>
          {t("Téléphone (facultatif)", "Phone (optional)")}
          <input
            readOnly={stage === "sending"}
            name="phone"
            defaultValue={draft?.data.current.fields.phone}
            autoComplete={formsEnabled ? "tel" : "off"}
            data-field="phone"
            type="tel"
            maxLength={32}
          />
        </label>
        <label>
          {summary
            ? t("Précisions (facultatif)", "Additional details (optional)")
            : t("Votre message", "Your message")}
          <textarea
            readOnly={stage === "sending"}
            name="note"
            autoComplete={formsEnabled ? "off" : "off"}
            data-field="note"
            key={prompt}
            rows={prompt ? 5 : 3}
            required={!summary}
            maxLength={1500}
            defaultValue={draft?.data.current.notes[topic] ?? prompt}
          />
        </label>
        {formsEnabled && (
          <p className="testNotice">
            {t(
              "La réception utilise vos coordonnées pour vous répondre. Ne communiquez aucune donnée médicale dans ce formulaire. ",
              "Reception uses your details to reply. Please leave out medical information. ",
            )}
            <a href={path("mentions-legales") + "#contact"}>
              {t("Confidentialité", "Privacy")}
            </a>
          </p>
        )}
        <Button
          hidden={stage === "sent"}
          disabled={!ready || stage === "sending" || stage === "sent"}
          type="submit"
        >
          {formsEnabled
            ? stage === "sending"
              ? t("Envoi en cours…", "Sending…")
              : t("Envoyer ma demande", "Send request")
            : t("Voir le récapitulatif", "Review request")}
        </Button>
        <div role="status" ref={feedback} tabIndex={-1} className="testResult">
          {stage === "sent" && (
            <strong>
              {t(
                "Votre demande a été transmise à la réception.",
                "Your request has been sent to reception.",
              )}
              {" "}
              {topic === "essai"
                ? t(`${classLabel ? classLabel + ". " : ""}La réception vous précisera le tarif et vous dira si une place est disponible. Attendez sa confirmation avant de venir.`,
                    `${classLabel ? classLabel + ". " : ""}Reception will confirm the fee and availability. Please wait for confirmation before coming in.`)
                : ["visite", "reformer"].includes(topic)
                ? t(
                    "Attendez la confirmation du club avant de vous déplacer. Aucun créneau n’est encore réservé.",
                    "Please wait for the club to confirm before coming in. No time slot has been booked yet.",
                  )
                : t(
                    "La réception vous répondra aux coordonnées indiquées.",
                    "Reception will reply using the contact details you provided.",
                  )}
            </strong>
          )}
          {stage === "limited" && (
            <p>
              {t(
                "Trop de demandes en ce moment. Votre texte est conservé dans ce formulaire. Réessayez dans une minute ou appelez le ",
                "Too many requests right now. Your text is still in the form. Try again in a minute or call ",
              )}
              <a href={tel}>{club.phone}</a>.
            </p>
          )}
          {stage === "conflict" && (
            <p>
              {t(
                "Une première version de votre demande semble déjà avoir été reçue. Les éventuelles modifications n’ont pas été transmises. Pour vérifier, appelez le ",
                "An earlier version of your request appears to have been received. Any changes were not sent. To check, call ",
              )}
              <a href={tel}>{club.phone}</a>.
            </p>
          )}
          {stage === "invalid" && (
            <p>
              {t(
                "Vérifiez le nom, l’adresse e-mail, le téléphone et le message. Si le problème persiste, appelez la réception.",
                "Check your name, email, phone number and message. If the problem persists, call reception.",
              )}
            </p>
          )}
          {stage === "error" && (
            <p>
              {t(
                "Envoi non confirmé. Réessayez ou appelez le ",
                "Delivery unconfirmed. Try again or call ",
              )}
              <a href={tel}>{club.phone}</a>
            </p>
          )}
          {checked?.context === context && (
            <>
              <strong>
                {t("Récapitulatif de votre demande", "Request summary")}
              </strong>
              <p className="testBody">{checked.body}</p>
              <p>
                {t(
                  "Aucune demande envoyée. Vous pouvez corriger les champs ci-dessus.",
                  "No request was sent. You can edit the fields above.",
                )}
              </p>
              <Button
                variant="text"
                type="button"
                onClick={(event) => {
                  const form = event.currentTarget.form;
                  setChecked(null);
                  form?.reset();
                  form?.querySelector("input")?.focus();
                }}
              >
                {t("Effacer mes coordonnées", "Clear my details")}
              </Button>
            </>
          )}
        </div>
      </div>
    </form>
  );
}

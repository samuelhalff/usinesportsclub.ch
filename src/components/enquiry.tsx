"use client";
import { Arrow } from "@/components/ui/arrow";
import { useEffect, useRef, useState } from "react";
import { t } from "@/lib/locale";
import { indexable, tel, club, path } from "@/lib/club";
import { Button } from "@/components/ui/button";

export function Enquiry({
  summary = "",
  prompt = "",
}: {
  summary?: string;
  prompt?: string;
}) {
  const [checked, setChecked] = useState<{
    context: string;
    body: string;
  } | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const feedback = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [showTest, toggleTest] = useState(false);
  const context = summary || prompt;
  return (
    <form
      className="enquiry"
      method="post"
      autoComplete={indexable ? "on" : "off"}
      onInput={() => {
        setChecked(null);
        setStage("idle");
      }}
      onSubmit={async (event) => {
        event.preventDefault();
        const fields = event.currentTarget.querySelectorAll<
          HTMLInputElement | HTMLTextAreaElement
        >("input, textarea");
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
        if (indexable) {
          if (stage === "sending" || stage === "sent") return;
          setStage("sending");
          try {
            const result = await fetch("/api/contact", {
              method: "POST",
              credentials: "omit",
              redirect: "error",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...values, summary }),
              signal: AbortSignal.timeout(28000),
            });
            if (result.status !== 204) throw Error();
            setStage("sent");
          } catch {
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
      {!indexable && (
        <>
          <div className="actualContact">
            <p>
              {t(
                "La réception répond via le site actuel du club.",
                "Contact reception through the club’s current website.",
              )}
            </p>
            <a
              className="cta actualForm"
              href="https://www.usinesportsclub.ch/contact"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("Écrire à la réception", "Write to reception")}
              <Arrow direction="external" size={16} />
            </a>
          </div>
        </>
      )}
      {!indexable && (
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
      <div className="enquiryFields" hidden={!indexable && !showTest}>
        {!indexable && (
          <p className="testNotice">
            {t(
              "Utilisez des coordonnées fictives pour ce test. Rien ne sera envoyé.",
              "Use sample details for this test. Nothing will be sent.",
            )}
          </p>
        )}
        {indexable && (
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
            autoComplete={indexable ? "name" : "off"}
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
            autoComplete={indexable ? "email" : "off"}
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
            autoComplete={indexable ? "tel" : "off"}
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
            autoComplete={indexable ? "off" : "off"}
            data-field="note"
            key={prompt}
            rows={prompt ? 5 : 3}
            required={!summary}
            maxLength={1500}
            defaultValue={prompt}
          />
        </label>
        {indexable && (
          <p className="testNotice">
            {t(
              "La réception de L’Usine utilise ces coordonnées pour répondre à votre demande. ",
              "L’Usine reception will use these details to reply to your enquiry. ",
            )}
            <a href={path("mentions-legales")}>
              {t("Confidentialité", "Privacy")}
            </a>
          </p>
        )}
        <Button
          disabled={!ready || stage === "sending" || stage === "sent"}
          type="submit"
        >
          {indexable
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
            </strong>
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

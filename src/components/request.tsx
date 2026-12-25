"use client";
import { production } from "@/lib/measurement";
import { formsEnabled } from "@/lib/club";
import { Disclosure } from "@/components/ui/disclosure";
import { Enquiry, useEnquiryDraft } from "./enquiry";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Exceptions } from "./exceptions";
import { visitWeeks } from "@/lib/visit";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { en, t } from "@/lib/locale";
import { flexible, memberships } from "@/lib/memberships";
import { club, tel, write } from "@/lib/club";

const weekdays = en
  ? [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ]
  : ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const interests = {
  visit: [
    t("Tout le club", "The whole club"),
    t("Cours collectifs", "Group classes"),
    "Coaching",
    "Spa",
  ],
  reformer: [t("En solo", "Solo"), t("En duo", "Duo")],
  rates: [
    ...memberships.map((m) => m.title),
    t("Comparer les deux", "Compare both"),
  ],
};
type Kind = keyof typeof interests;
const prompts = {
  visit: t("J’aimerais découvrir", "I’d like to see"),
  reformer: t("Votre séance", "Your session"),
  rates: t("Votre formule", "Your membership"),
};
const times = {
  visit: en
    ? ["Morning", "Midday", "Afternoon", "Evening"]
    : ["Matin", "Midi", "Après-midi", "Soir"],
  reformer: [weekdays[0], weekdays[1], weekdays[3]],
};
export function Request({
  kind = "visit",
  initialClosures,
}: {
  kind?: Kind;
  initialClosures?: ReactNode;
}) {
  const draft = useEnquiryDraft();
  const [ready, enable] = useState(false);
  const [choice, select] = useState(-1);
  const [missingDay, showError] = useState(false);
  const dayGroup = useRef<HTMLFieldSetElement>(null);
  const [week, setWeek] = useState("");
  const [weeks, calendar] = useState<ReturnType<typeof visitWeeks>>([]);
  useEffect(() => {
    if (kind === "visit")
      calendar(visitWeeks(new Date(), club.closed, en ? "en-GB" : "fr-CH"));
  }, [kind]);
  const validDay = (d: string, w: string) =>
    !w || weeks[Number(w)]?.days[weekdays.indexOf(d)];
  const [removed, setRemoved] = useState<string[]>([]);
  const [days, setDays] = useState<string[]>([]);
  const compare = choice === memberships.length;
  const allTerms = t("Toutes les durées", "All durations");
  const terms = compare
    ? memberships[0].lengths.filter((term) =>
        memberships.every((m) => m.lengths.includes(term)),
      )
    : (memberships[choice]?.lengths ?? []);
  const durations = terms.length ? [...terms, allTerms] : [];
  const nextIndex = week
    ? (weeks[Number(week)]?.tomorrowIndex ?? -1)
    : (weeks.find((w) => w.tomorrowIndex >= 0)?.tomorrowIndex ?? -1);
  const urgentVisit =
    kind === "visit" && nextIndex >= 0 && days.includes(weekdays[nextIndex]);
  const includesSunday = kind === "visit" && days.includes(weekdays[6]);
  const available =
    kind === "rates"
      ? durations
      : includesSunday
        ? times.visit.slice(0, -1)
        : times[kind];
  const [slot, choose] = useState(-1);
  const [copied, copyStatus] = useState("");
  const [copiedItem, markCopied] = useState<"draft" | "address" | null>(null);
  const subject = {
    visit: t("Visite du club", "Club visit"),
    reformer: "Pilates Reformer",
    rates: t("Tarif d’abonnement", "Membership fees"),
  }[kind];
  const option = interests[kind][choice] || "";
  const dayLabel = (d: string) =>
    week ? d + " " + weeks[Number(week)].dates[weekdays.indexOf(d)] : d;
  const ordered = weekdays.filter((d) => days.includes(d)).map(dayLabel);
  const when = ordered.join(t(" ou ", " or "));
  const moment = ["le matin", "à midi", "l’après-midi", "le soir"][slot];
  const priceQuestion = (() => {
    const term = available[slot];
    if (compare)
      return term === allTerms
        ? t(
            "Pourriez-vous m’envoyer les tarifs Full Peak et Off Peak pour toutes les durées proposées ?",
            "Could you send me the Full Peak and Off Peak prices for all available durations?",
          )
        : t(
            `Pourriez-vous comparer les tarifs Full Peak et Off Peak pour ${term} ?`,
            `How much do Full Peak and Off Peak cost for ${term}?`,
          );
    if (term === allTerms)
      return t(
        `Pourriez-vous m’envoyer les tarifs de la formule ${option} pour toutes les durées proposées ?`,
        `Could you send me the ${option} prices for all available durations?`,
      );
    return t(
      `Pourriez-vous me confirmer le montant total, frais compris, et les possibilités de paiement pour la formule ${option} ${term === flexible ? "sans engagement" : "pour " + term} ?`,
      `Could you confirm the total including fees and the payment options for ${option} ${term === flexible ? "with no minimum term" : "for " + term}?`,
    );
  })();
  const requestText = en
    ? {
        visit: `I’d like to visit ${["the whole club", "the group class studios", "the coaching areas", "the spa"][choice]}. I’m available on ${when} ${["in the morning", "at midday", "in the afternoon", "in the evening"][slot]}. ${week ? "Could you suggest a time?" : "Could you suggest a date?"}`,
        reformer: `I’d like to try a ${option.toLowerCase()} Pilates Reformer session on a ${available[slot]}. When is the next available session and how much does it cost?`,
        rates: priceQuestion,
      }[kind]
    : {
        visit: `Je souhaiterais visiter ${["tout le club", "les studios de cours collectifs", "les espaces de coaching", "le spa"][choice]}. Je suis disponible le ${ordered.join(" ou le ").toLowerCase()}, ${moment}. ${week ? "À quelle heure pourriez-vous me recevoir ?" : "Quelle date pourriez-vous me proposer ?"}`,
        reformer: `Je souhaiterais essayer le Pilates Reformer ${option.toLowerCase()} un ${available[slot]?.toLowerCase()}. Quels sont les prochains créneaux et le tarif de la séance ?`,
        rates: priceQuestion,
      }[kind];
  const message = [
    t("Bonjour,", "Hello,"),
    requestText,

    t("Merci d’avance pour votre réponse.", "Thank you in advance."),
  ].join("\n\n");
  useEffect(() => {
    if (includesSunday && slot === 3) choose(-1);
  }, [includesSunday, slot]);
  const [done, confirm] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const edit = useRef(false);
  useEffect(() => enable(true), []);
  useEffect(() => {
    if (kind !== "rates") return;
    const navigate = () => {
      const match = /^#tarif-(\d+)(?:-([a-z0-9]+))?$/.exec(location.hash);
      if (!match) return;
      const i = Number(match[1]);
      if (!memberships[i]) return;
      select(i);
      const selectedTerm = memberships[i].keys.indexOf(match[2]);
      choose(selectedTerm);
      confirm(selectedTerm >= 0);
      requestAnimationFrame(() => {
        document.getElementById("demande")?.scrollIntoView({ block: "start" });
        if (selectedTerm >= 0)
          return heading.current?.focus({ preventScroll: true });
        document
          .querySelector<HTMLInputElement>("#demande [name=interest]:checked")
          ?.focus({ preventScroll: true });
      });
    };
    const click = (e: MouseEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest("a")?.hash === location.hash &&
        location.hash.startsWith("#tarif-")
      )
        navigate();
    };
    navigate();
    window.addEventListener("hashchange", navigate);
    document.addEventListener("click", click);
    return () => {
      window.removeEventListener("hashchange", navigate);
      document.removeEventListener("click", click);
    };
  }, [kind]);
  useEffect(() => {
    if (done) heading.current?.focus();
    else if (edit.current) first.current?.focus();
  }, [done]);
  const contact = (
    <div className="contactReal">
      <span>{t("Pour joindre le club", "Contact the club")}</span>
      <a href={tel}>{club.phone}</a>
      <a href={write(subject)} className="line directContact">
        {t("Écrire à la réception", "Email reception")}
      </a>
    </div>
  );
  const options = (
    question: string,
    values: string[],
    value: number,
    change: (index: number) => void,
    field: string,
  ) => (
    <fieldset className="choices">
      <legend>{question}</legend>
      <div>
        {values.map((v, i) => (
          <label key={v}>
            <input
              type="radio"
              required
              ref={
                field === "interest" && i === Math.max(choice, 0)
                  ? first
                  : undefined
              }
              name={field}
              value={i}
              checked={value === i}
              onChange={() => change(i)}
            />
            <span>{v}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div id="demande" className="inquiry">
      {kind === "rates" && memberships.flatMap((plan, i) =>
        plan.keys.map(term => <span className="visuallyHidden" aria-hidden="true" key={i + term} id={`tarif-${i}-${term}`} />)
      )}
      <noscript><a href={tel}>{t("Appelez la réception", "Call reception")} · {club.phone}</a></noscript>
      {done ? (
        <section className="receipt">
          <small>
            {option} ·{" "}
            {kind === "visit" &&
              weekdays
                .filter((d) => days.includes(d))
                .map((d) => d.slice(0, 3))
                .join(" / ") + " · "}
            {available[slot]}
          </small>
          <h2 ref={heading} tabIndex={-1}>
            {t("Votre demande", "Your request")}
          </h2>
          <p className="destination">
            {t("Pour", "To")} · <strong>{club.email}</strong>
          </p>
          <p className="draftBody">{message}</p>
          {urgentVisit && (
            <a className="cta visitCall" href={tel}>
              {(week
                ? t("Pour demain, appelez le ", "For tomorrow, call ")
                : t(
                    "Si c’est pour demain, appelez le ",
                    "For tomorrow, call ",
                  )) + club.phone}
            </a>
          )}
          <Enquiry
            topic={
              { visit: "visite", rates: "tarifs", reformer: "reformer" }[kind]
            }
            draft={draft}
            key={requestText}
            summary={requestText}
          />
          {(!production || formsEnabled) && (
            <Disclosure
              className="emailFallback"
              label={t("Écrire au club par e-mail", "Email the club directly")}
            >
              <p className="draftNotice">
                {t(
                  "Ajoutez vos coordonnées dans votre messagerie avant l’envoi. Les champs du formulaire ne sont pas repris.",
                  "Add your details in your email app before sending. Form fields are not included.",
                )}
              </p>
              <a
                className={urgentVisit ? "line draft" : "cta draft"}
                href={
                  write(subject + " · " + option) +
                  "&body=" +
                  encodeURIComponent(message)
                }
              >
                {t("Ouvrir dans ma messagerie", "Open in my email app")}
              </a>
              <div className="copyPair">
                <Button
                  variant="text"
                  type="button"
                  className="copySummary copyDraft"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(message);
                      markCopied("draft");
                      copyStatus(
                        t(
                          "Demande copiée. Collez-la dans un e-mail à la réception.",
                          "Request copied. Paste it into an email to reception.",
                        ),
                      );
                    } catch {
                      markCopied(null);
                      copyStatus(
                        t(
                          "Sélectionnez ce texte pour le copier.",
                          "Select the text to copy it.",
                        ),
                      );
                    }
                  }}
                >
                  {copiedItem === "draft"
                    ? t("Demande copiée", "Request copied")
                    : t("Copier ma demande", "Copy my request")}
                </Button>
                <Button
                  variant="text"
                  type="button"
                  className="copySummary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(club.email);
                      markCopied("address");
                      copyStatus(t("Adresse copiée.", "Email address copied."));
                    } catch {
                      markCopied(null);
                      copyStatus(club.email);
                    }
                  }}
                >
                  {copiedItem === "address"
                    ? t("Adresse copiée", "Address copied")
                    : t("Copier l’adresse", "Copy email address")}
                </Button>
              </div>
              {copied && <p role="status">{copied}</p>}
            </Disclosure>
          )}
          <div className="actions">
            {!urgentVisit && (
              <a className="line" href={tel}>
                {club.phone}
              </a>
            )}
            <Button
              variant="text"
              type="button"
              className=""
              onClick={() => {
                edit.current = true;
                confirm(false);
              }}
            >
              {t("Modifier", "Edit")}
            </Button>
            <Button
              variant="text"
              type="button"
              className=""
              onClick={() => {
                edit.current = true;
                draft.data.current = { fields: {}, notes: {} };
                if (draft.submission[0]?.stage !== "sending") draft.submission[1](undefined);
                select(-1);
                setWeek("");
                setRemoved([]);
                setDays([]);
                choose(-1);
                confirm(false);
              }}
            >
              {t("Effacer mes choix", "Clear my choices")}
            </Button>
          </div>
        </section>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (kind === "visit" && !days.length) {
              showError(true);
              dayGroup.current
                ?.querySelector<HTMLInputElement>("input:enabled")
                ?.focus();
              return;
            }
            if (slot >= 0 && choice >= 0 && (kind !== "visit" || days.length)) {
              copyStatus("");
              markCopied(null);
              confirm(true);
            }
          }}
        >
          <fieldset disabled={!ready} className="prepare">
            {options(
              prompts[kind],
              interests[kind],
              choice,
              (i) => {
                select(i);
                if (kind === "rates") choose(-1);
              },
              "interest",
            )}
            {kind === "visit" && (
              <label className="visitPeriod">
                {t("Période souhaitée", "Preferred week")}
                <Select
                  label={t("Période souhaitée", "Preferred week")}
                  value={week}
                  onValueChange={(w) => {
                    setWeek(w);
                    const retained = days.filter((d) => validDay(d, w));
                    setRemoved(days.filter((d) => !retained.includes(d)));
                    setDays(retained);
                    showError(!retained.length && days.length > 0);
                  }}
                  options={[
                    { value: "", label: t("Indifférent", "Any week") },
                    ...weeks.map(({ days }, i) => ({
                      value: String(i),
                      disabled: !days.some(Boolean),
                      label:
                        i === 0
                          ? t("Cette semaine", "This week")
                          : t("La semaine prochaine", "Next week"),
                    })),
                  ]}
                />
              </label>
            )}
            {kind === "visit" && !week && (
              <div className="demoNote">
                {ready ? <Exceptions /> : initialClosures}
              </div>
            )}
            {week && (
              <p className="demoNote" role="status">
                {t("Semaine du ", "Week of ")}
                {weeks[Number(week)].label}
                {removed.length > 0 && (
                  <strong>
                    {t(
                      " · Jours retirés (date passée ou club fermé) — ",
                      " · Days removed (past date or club closed) — ",
                    ) + removed.join(", ")}
                  </strong>
                )}
                {t(
                  " · Dates souhaitées dès demain, à confirmer par la réception.",
                  " · Dates from tomorrow are subject to confirmation by reception.",
                )}
              </p>
            )}
            {kind === "visit" && (
              <fieldset className="choices days" ref={dayGroup}>
                <legend>
                  {week
                    ? t("Vos jours · un ou deux choix", "Choose one or two days")
                    : t("Un ou deux jours qui vous conviennent", "One or two days that suit you")}
                </legend>
                {missingDay && (
                  <p id="day-error" role="alert">
                    {t(
                      "Choisissez au moins un jour.",
                      "Choose at least one day.",
                    )}
                  </p>
                )}
                <div>
                  {weekdays.map((d) => (
                    <label key={d}>
                      <input
                        aria-label={dayLabel(d)}
                        type="checkbox"

                        aria-describedby={missingDay ? "day-error" : undefined}
                        checked={days.includes(d)}
                        disabled={
                          !validDay(d, week) ||
                          (days.length === 2 && !days.includes(d))
                        }
                        onChange={(e) => {
                          showError(false);
                          setRemoved([]);
                          setDays(
                            e.target.checked
                              ? [...days, d]
                              : days.filter((v) => v !== d),
                          );
                        }}
                      />
                      <span>
                        {d.slice(0, 3)}
                        {week &&
                          " " +
                            weeks[Number(week)].numbers[weekdays.indexOf(d)]}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {kind === "rates" && choice < 0 && (
              <p className="demoNote">
                {t(
                  "Choisissez une formule pour voir les durées disponibles.",
                  "Select a membership to see the available durations.",
                )}
              </p>
            )}
            {includesSunday && (
              <p className="demoNote">
                {t(
                  "Le dimanche, le club ferme à 18 h. Choisissez un horaire commun aux jours sélectionnés.",
                  "The club closes at 6 pm on Sundays. Choose a time that works for all selected days.",
                )}
              </p>
            )}
            {available.length > 0 &&
              options(
                kind === "rates"
                  ? t("Durée souhaitée", "Preferred duration")
                  : kind === "reformer"
                    ? t("Jour souhaité", "Preferred day")
                    : t("Moment préféré", "Preferred time"),
                available,
                slot,
                choose,
                "slot",
              )}
            <Button type="submit">{t("Continuer", "Continue")}</Button>
            <p className="demoNote">
              {t(
                "À l’étape suivante, vérifiez vos choix et laissez vos coordonnées. La réception vous répondra avant tout engagement.",
                "Next, review your choices and add your contact details. Reception will reply before you commit.",
              )}
            </p>
          </fieldset>
        </form>
      )}
      {!done && contact}{" "}
    </div>
  );
}

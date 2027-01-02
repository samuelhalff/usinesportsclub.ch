"use client";
import { Arrow } from "@/components/ui/arrow";
import { Enquiry, useEnquiryDraft } from "./enquiry";
import { production } from "@/lib/measurement";
import { formsEnabled } from "@/lib/club";
import { Disclosure } from "@/components/ui/disclosure";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Select } from "@/components/ui/select";
import {
  feedLifetimeMs,
  classTitle,
  courseHref,
  classEvent,
  sessionId,
  sessionAnchor,
  bookingDay,
  bookingSelection,
} from "@infra/events.mjs";
import { withinTypicalHours } from "@/lib/off-peak";
import { en, t } from "@/lib/locale";
import { formats, tips, tipId } from "@/lib/guide";
import { get, courses } from "@/lib/pages";
import { useEffect, useState } from "react";
import { club, address, path, tel, write } from "@/lib/club";
type Session = {
  instructor: string | null;
  name: string;
  slug: string;
  start: string;
  end: string;
};
type Feed = { updated: string; sessions: Session[] };
const timeZone = "Europe/Zurich";
const key = new Intl.DateTimeFormat("sv-SE", { timeZone });
const hour = new Intl.DateTimeFormat(t("fr-CH", "en-GB"), {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});
const date = new Intl.DateTimeFormat(t("fr-CH", "en-GB"), {
  timeZone,
  weekday: "short",
  day: "numeric",
  month: "short",
});
const fullDay = new Intl.DateTimeFormat(t("fr-FR", "en-GB"), {
  timeZone,
  dateStyle: "full",
});
const refreshWarning = t(
  "Actualisation interrompue. Vérifiez l’horaire dans l’app.",
  "Refresh interrupted. Check the time in the app.",
);
function useFeed() {
  const [interrupted, warn] = useState(false);
  const [data, set] = useState<Feed>();
  const [now, tick] = useState(0);
  useEffect(() => {
    let active = true;
    let offset = 0;
    const currentTime = () => Date.now() + offset;
    let last: Feed | undefined;
    let expiry: ReturnType<typeof setTimeout> | undefined;
    // Only the public rows already shown on this page, for the first network failure.
    const seed = document.getElementById("schedule-seed")?.textContent;
    if (seed) {
      try {
        const initial = JSON.parse(seed);
        if (Number.isFinite(initial.renderedAt))
          offset = initial.renderedAt - Date.now();
        if (
          Array.isArray(initial.sessions) &&
          Math.abs(currentTime() - Date.parse(initial.updated)) < feedLifetimeMs
        )
          last = initial;
      } catch {
        /* A damaged seed must not block the live fetch. */
      }
    }
    const expire = () => {
      last = undefined;
      set(undefined);
      warn(false);
    };
    let pending = false;
    const sync = async () => {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const r = await fetch("/planning.json", {
          cache: "no-store",
          credentials: "omit",
          signal: AbortSignal.timeout(6000),
        });
        if (!r.ok) throw Error();
        const next = await r.json();
        const serverTime = Date.parse(r.headers.get("date") ?? "");
        if (Number.isFinite(serverTime)) offset = serverTime - Date.now();
        if (!active) return;
        if (
          !Array.isArray(next?.sessions) ||
          !Number.isFinite(Date.parse(next.updated))
        )
          throw Error();
        clearTimeout(expiry);
        document.getElementById("schedule-seed")?.remove();
        const remaining =
          feedLifetimeMs - Math.abs(currentTime() - Date.parse(next.updated));
        if (remaining <= 0) expire();
        else {
          last = next;
          set(next);
          warn(false);
          expiry = setTimeout(expire, remaining);
        }
      } catch {
        if (!active) return;
        const remaining = last
          ? feedLifetimeMs - Math.abs(currentTime() - Date.parse(last.updated))
          : 0;
        clearTimeout(expiry);
        if (remaining > 0) {
          set(last);
          warn(true);
          expiry = setTimeout(expire, remaining);
        } else expire();
      }
      pending = false;
      if (active) tick(currentTime());
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    const timer = setInterval(sync, 30000);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      active = false;
      clearInterval(timer);
      clearTimeout(expiry);
    };
  }, []);
  return {
    interrupted,
    now,
    sessions:
      data &&
      Math.abs(now - Date.parse(data.updated)) < feedLifetimeMs &&
      Array.isArray(data.sessions)
        ? data.sessions.filter(
            (s) =>
              Date.parse(s.start) > now &&
              !club.closed.includes(key.format(new Date(s.start))),
          )
        : [],
    data,
  };
}
function updateQuery(values: Record<string, string>) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  history.replaceState(history.state, "", url);
}
// Stable across languages, even when a coach changes or UTC offsets are formatted differently.

function sessionPath(s: Session, current?: string) {
  const title = classTitle(s);
  const anchor = tips[s.slug]?.some(([name]) => name === title) ? tipId(title) : "";
  return courseHref(path("cours/" + s.slug), s.slug, current, anchor);
}
const sessionLabel = (s: Session) =>
  classTitle(s) +
  " · " +
  date.format(new Date(s.start)) +
  t(" à ", " at ") +
  hour.format(new Date(s.start));
const drafts: Record<string, string> = {
  ...Object.fromEntries(courses.map(({ slug, name }) => [
    slug,
    t(`J’ai une question sur le cours « ${name} ».`, `I have a question about ${name}.`),
  ])),
  faq: t("J’ai une question sur le club.", "I have a question about the club."),
  candidature: t(
    "J’aimerais rejoindre l’équipe de L’Usine. À qui puis-je adresser ma candidature ?",
    "I’d like to join the team at L’Usine. Who should I send my application to?",
  ),
  partenariat: t(
    "J’aimerais vous proposer un partenariat. Qui puis-je contacter au club ?",
    "I’d like to discuss a partnership. Who should I contact at the club?",
  ),
  tarifs: t(
    "Pouvez-vous m’indiquer les tarifs des abonnements Full Peak et Off Peak ?",
    "Could you send me the prices for Full Peak and Off Peak memberships?",
  ),
  visite: t(
    "J’aimerais visiter L’Usine. Quand pourriez-vous me recevoir ?",
    "I’d like to visit L’Usine. When could I come in?",
  ),
  "cours/boxe": t(
    "J’aimerais prendre un cours individuel de boxe. Quels sont les horaires et les tarifs ?",
    "I’d like a private boxing lesson. When are you available and how much does it cost?",
  ),
  partenaires: t(
    "J’ai une question sur les avantages membres.",
    "I have a question about member benefits.",
  ),
  "bien-etre": t(
    "Je voudrais découvrir le spa. Quels sont les créneaux et le tarif pour une entrée ponctuelle ?",
    "I’d like to visit the spa. When could I come in and how much is a single visit?",
  ),
  "bien-etre/spa": t(
    "Je voudrais venir au sauna et au hammam. Quel est le tarif d’une entrée ponctuelle et quand puis-je passer ?",
    "I’d like to use the sauna and steam room. How much is a single visit and when could I come in?",
  ),
  "bien-etre/kobido": t(
    "Je souhaite découvrir le massage Kobido. Quels sont les tarifs pour 60 et 90 minutes et les prochaines disponibilités ?",
    "I’m interested in a Kobido massage. What are the prices for 60 and 90 minutes, and when is your next opening?",
  ),
  "bien-etre/cupping": t(
    "Je souhaite organiser une séance de cupping. Quelles sont les disponibilités et la durée du soin ?",
    "I’d like to book a cupping session. When are you available and how long does a session last?",
  ),
  coaching: t(
    "Quels sont les tarifs du coaching, à l’unité et en pack ?\n\nIndividuel ou petit groupe …\nMon objectif …\nMes horaires …",
    "How much does coaching cost, per session and in packs?\n\nPersonal or small group …\nMy goal …\nAvailability …",
  ),
  "coaching/petit-groupe": t(
    "Nous souhaitons nous entraîner à plusieurs. Quels créneaux sont encadrés et combien de personnes peuvent participer ?",
    "We’d like to train as a group. When are coached sessions available and how many people can join?",
  ),
  "coaching/individuel": t(
    "Je souhaiterais fixer un premier rendez-vous avec un coach. Quelles sont vos disponibilités ?\n\nMon objectif …\nMes horaires …\nLangue souhaitée …",
    "I’d like to arrange my first session with a coach. When are you available?\n\nMy goal …\nAvailability …\nPreferred language …",
  ),
  "coaching/running": t(
    "Je prépare une course et souhaite échanger avec un coach sur ma préparation. Quand pourrions-nous en parler ?",
    "I’m training for a race and would like to speak to a coach about my training plan. When might we talk?",
  ),
  "coaching/bilan": t(
    "Je souhaiterais faire un bilan InBody. Comment organiser le premier rendez-vous ?",
    "I’d like an InBody assessment. How can I arrange my first appointment?",
  ),
  entreprises: t(
    "Nous préparons une activité sportive pour notre équipe. Pouvez-vous nous indiquer les formats et les disponibilités ?\n\nDate souhaitée …\nNombre de participants …\nDurée …",
    "We’re planning a sports activity for our team. Could you let us know what you offer and when you’re available?\n\nPreferred date …\nGroup size …\nDuration …",
  ),
  location: t(
    "Nous souhaitons organiser un événement dans votre salle. Pouvez-vous nous préciser les disponibilités et les conditions de location ?",
    "We’d like to hold an event in your space. Could you send us your available dates and hire terms?",
  ),
  equipe: t(
    "Pouvez-vous m’aider à choisir un coach ?",
    "I’d like some help choosing a coach. Could we discuss the options?",
  ),
};
export function Trial({ dedicated = false }: { dedicated?: boolean }) {
  const draft = useEnquiryDraft();
  const [trial, setTrial] = useState(dedicated);
  const [topic, setTopic] = useState("");
  const reasons = [
    ["", t("Autre demande", "Other enquiry")],
    ["visite", t("Première visite", "First visit")],
    ["tarifs", t("Tarifs", "Membership fees")],
    ["coaching/individuel", t("Coaching individuel", "Personal training")],
    ["coaching/petit-groupe", t("Coaching en petit groupe", "Small group training")],
    ["entreprises", t("Événement d’entreprise", "Team event")],
    ["location", t("Location de salle", "Venue hire")],
    ["partenariat", t("Partenariat", "Partnership")],
    ["candidature", t("Rejoindre l’équipe", "Join the team")],
  ];
  useEffect(() => {
    function read() {
      const query = new URLSearchParams(location.search);
      setTrial(
        location.hash === "#essai" || (location.hash !== "#message" && (dedicated || query.has("seance"))),
      );
      const slug = query.get("sujet") || "";
      setTopic(Object.hasOwn(drafts, slug) ? slug : "");
    }
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [dedicated]);

  const { sessions, now, interrupted, data } = useFeed();
  const [choice, select] = useState("");
  const [copied, notify] = useState(false);
  useEffect(() => {
    select(new URLSearchParams(window.location.search).get("seance") || "");
  }, []);

  const session = sessions.find(
    (s) => sessionId(s) === choice || sessionLabel(s) === choice,
  );
  const missing = Boolean(choice && !session);
  const selected = session ? sessionLabel(session) : "";
  const urgent = session && Date.parse(session.start) - now < 86400000;
  const trialRequest = en
    ? `I’d like to try ${selected || "a group class"}. Is a trial possible and how much does it cost?`
    : "Je souhaiterais essayer " +
      (selected ? "le cours " + selected : "un cours collectif") +
      ". Est-ce possible et à quel tarif ?";
  const message = [
    t("Bonjour,", "Hello,"),
    trialRequest,
    t("Merci d’avance.", "Thank you."),
    t("Nom : \nTéléphone (facultatif) : ", "Name: \nPhone (optional): "),
  ].join("\n\n");
  return (
    <div id="message">
      <section id="essai" className="trial">
        <div>
          <h2>
            {dedicated ? t("Votre séance", "Your class") : trial
              ? t("Essayer un cours", "Try a class")
              : t("Écrire à la réception", "Contact reception")}
          </h2>
          <p>
            {dedicated ? t("Si le cours est imminent, appelez la réception pendant les heures d’ouverture. Si elle est fermée, choisissez une séance plus tardive.", "If the class starts soon, call during opening hours. If reception is closed, choose a later class.") : trial
              ? t(
                  "La réception vous confirme la possibilité d’un essai et son tarif.",
                  "Reception will confirm availability and the trial fee.",
                )
              : t(
                  "Une question sur le club ou votre abonnement ?",
                  "Have a question about the club or your membership?",
                )}
          </p>
          <p>
            {t("Contact direct avec le club", "Contact the club directly")}
            <br />
            <a href={tel}>{club.phone}</a>
            <br />
            <a
              href={
                trial || !drafts[topic]
                  ? write("Contact")
                  : write(
                      reasons.find(([key]) => key === topic)?.[1] ??
                        get(topic).name,
                    ) +
                    "&body=" +
                    encodeURIComponent(drafts[topic])
              }
            >
              {club.email}
            </a>
          </p>
          <a
            className="line switchEnquiry"
            href={trial ? "#message" : "#essai"}
          >
            {trial
              ? t("Poser une autre question", "Ask another question")
              : t("Essayer un cours", "Try a class")}
          </a>
        </div>
        {!trial ? (
          <div>
            <label>
              {t("Motif de la demande", "What can we help with?")}
              <Select
                label={t("Motif de la demande", "What can we help with?")}
                options={reasons
                  .concat(
                    topic && !reasons.some(([key]) => key === topic)
                      ? [[topic, get(topic).name]]
                      : [],
                  )
                  .map(([value, label]) => ({ value, label }))}
                value={topic}
                onValueChange={(v) => {
                  setTopic(v);
                  updateQuery({ sujet: v });
                }}
              />
            </label>
            <Enquiry
              draft={draft}
              key={topic}
              topic={topic || "contact"}
              prompt={drafts[topic] ?? ""}
            />
          </div>
        ) : (
          <>
            <div>
              {dedicated && (
                <p><a className="line" href={path("planning")}>{t("Voir les cours et les horaires", "See classes and times")}</a></p>
              )}
              {interrupted && (
                <p role="status" className="ageNote">
                  {refreshWarning}
                </p>
              )}
              {missing && (
                <div className="missingClass">
                  <p role="status">
                    {!now
                      ? t("Vérification du créneau…", "Checking the class…")
                      : !data
                        ? t(
                            "Impossible de vérifier le créneau pour le moment. Appelez la réception ou demandez conseil.",
                            "We can’t check this class right now. Call reception or ask for advice.",
                          )
                        : sessions.length
                          ? t(
                              "Ce créneau ne figure plus au planning. Choisissez un autre cours ou demandez conseil.",
                              "This class is no longer listed. Choose another class or ask for advice.",
                            )
                          : t(
                              "Ce créneau ne figure plus au planning. La réception peut vous proposer une autre séance.",
                              "This class is no longer listed. Reception can help you find another session.",
                            )}
                  </p>
                  {!!now && (
                    <Button
                      variant="text"
                      type="button"
                      onClick={() => {
                        select("");
                        notify(false);
                        updateQuery({ seance: "" });
                      }}
                    >
                      {t("Demander conseil", "Ask for advice")}
                    </Button>
                  )}
                </div>
              )}
              {sessions.length > 0 && (
                <label>
                  {t(
                    "Quel cours vous intéresse ?",
                    "Which class interests you?",
                  )}
                  <Select
                    label={t(
                      "Quel cours vous intéresse ?",
                      "Which class interests you?",
                    )}
                    className={session ? "trialChoice" : undefined}
                    value={session ? sessionId(session) : ""}
                    onValueChange={(v) => {
                      notify(false);
                      select(v);
                      updateQuery({ seance: v });
                    }}
                    options={[
                      {
                        value: "",
                        label: t(
                          "Je souhaite un conseil",
                          "I’d like a recommendation",
                        ),
                      },
                      ...sessions.map((item) => ({
                        group: date.format(new Date(item.start)),
                        value: sessionId(item),
                        label:
                          hour.format(new Date(item.start)) +
                          " · " +
                          classTitle(item),
                        selectedLabel: sessionLabel(item),
                      })),
                    ]}
                  />
                </label>
              )}
              {urgent && (
                <>
                  <p>
                    {t(
                      "La séance commence dans moins de 24 heures. Appelez pour vérifier les disponibilités.",
                      "This class starts in less than 24 hours. Call to check availability.",
                    )}
                  </p>
                  <a className="cta" href={tel}>
                    {t("Appeler le", "Call")} {club.phone}
                  </a>
                </>
              )}
              <div hidden={missing}>
                <p className="trialSummary">{trialRequest}</p>
                <p className="fine">{t("Votre demande ne vaut pas réservation. Attendez que la réception confirme votre place et le tarif avant de venir.", "Your request is not a booking. Wait for reception to confirm your place and the fee before you come.")}</p>
                <Enquiry key={choice} draft={draft} topic="essai" classLabel={selected} summary={trialRequest} />
                {(!production || formsEnabled) && (
                  <Disclosure
                    className="trialPreview"
                    label={t(
                      "Écrire au club par e-mail",
                      "Email the club directly",
                    )}
                  >
                    <a
                      className={urgent ? "line trialEmail" : "cta trialEmail"}
                      href={
                        write(t("Demande d’essai", "Trial class enquiry")) +
                        "&body=" +
                        encodeURIComponent(message)
                      }
                    >
                      {t("Ouvrir ma messagerie", "Open email app")}
                    </a>
                    <p>{club.email}</p>

                    <Button
                      variant="plain"
                      type="button"
                      className="line"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(message);
                          notify(true);
                        } catch {
                          const el = document.querySelector(".trialSummary");
                          if (el) {
                            const r = document.createRange();
                            r.selectNodeContents(el);
                            window.getSelection()?.removeAllRanges();
                            window.getSelection()?.addRange(r);
                          }
                        }
                      }}
                    >
                      {copied
                        ? t("Message copié", "Message copied")
                        : t("Copier le message", "Copy message")}
                    </Button>
                  </Disclosure>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
export function Planning({
  slug,
  short = false,
  children,
}: {
  slug?: string;
  short?: boolean;
  children?: React.ReactNode;
}) {
  const { data, now, interrupted, sessions: upcoming } = useFeed();
  const empty = { discipline: "", coach: "", off: false };
  const [requested, filterBy] = useState(empty);
  const [day, choose] = useState("");
  const [target, setTarget] = useState("");
  useEffect(() => {
    if (!target || !data) return;
    const row = document.getElementById(target);
    if (row && row.closest(".schedule")) {
      row.scrollIntoView({ block: "center" });
      setTarget("");
    }
  }, [target, data, day]);
  useEffect(() => {
    // Once hydrated, each schedule owns its live event graph.
    document.getElementById("week-data")?.remove();
    if (short) return;
    const query = new URLSearchParams(location.search);
    filterBy({
      discipline: query.get("discipline") || "",
      coach: query.get("coach") || "",
      off: ["1", "true"].includes(query.get("off") || ""),
    });
    choose(query.get("day") || "");
    if (location.hash.startsWith("#session-")) setTarget(location.hash.slice(1));
  }, [short]);
  if (!now)
    return (
      <div
        className="initialWeek"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: t(
            "<p>Consultez les cours dans l’application L’Usine.</p>",
            "<p>See classes in the L’Usine app.</p>",
          ),
        }}
      />
    );
  if (
    !data ||
    !(Math.abs(now - Date.parse(data.updated)) < feedLifetimeMs) ||
    !Array.isArray(data.sessions)
  )
    return short ? null : (
      <p className="fallback">
        {t(
          "Les horaires détaillés sont disponibles dans l’application.",
          "See the full timetable in the app.",
        )}
      </p>
    );
  const sessions = upcoming.filter((s) => !slug || s.slug === slug);
  if (!sessions.length)
    return slug ? (
      <p className="fallback">
        {t(
          "Aucune séance collective publiée sur cette période.",
          "No group classes listed for this period.",
        )}
      </p>
    ) : short ? null : (
      <p className="fallback">
        {t(
          "Aucune séance publiée pour cette période.",
          "No classes listed for this period.",
        )}
      </p>
    );
  const firstNoon = Date.parse(
    key.format(new Date(data.updated)) + "T12:00:00Z",
  );
  const week = Array.from({ length: 7 }, (_, i) =>
    key.format(new Date(firstNoon + i * 86400000)),
  ).filter((d) => d >= key.format(new Date(now)));
  const closed = (d: string) => club.closed.includes(d);
  const instructors = [
    ...new Set(sessions.flatMap((s) => (s.instructor ? [s.instructor] : []))),
  ].sort();
  const unlisted = "unlisted";
  if (sessions.some((s) => !s.instructor)) instructors.push(unlisted);
  const accepts = (s: Session, v: typeof empty) =>
    (!v.discipline || s.slug === v.discipline) &&
    (!v.coach || (s.instructor ?? unlisted) === v.coach) &&
    (!v.off ||
      withinTypicalHours(
        key.format(new Date(s.start)),
        hour.format(new Date(s.start)),
        hour.format(new Date(s.end)),
      ));
  const disciplines = [...new Set(sessions.map((s) => s.slug))];
  const filter = {
    discipline: disciplines.includes(requested.discipline)
      ? requested.discipline
      : "",
    coach: instructors.includes(requested.coach) ? requested.coach : "",
    off: requested.off,
  };
  const firstDay = (s?: Session) =>
    key.format(new Date((s ?? sessions[0]).start));
  const apply = (
    v: typeof empty,
    d = firstDay(sessions.find((s) => accepts(s, v))),
  ) => {
    filterBy(v);
    choose(d);
    updateQuery({ ...v, off: v.off ? "1" : "", day: d });
  };
  const matches = sessions.filter((s) => accepts(s, filter));
  const activeDays = new Set(sessions.map(firstDay));
  const selected =
    activeDays.has(day) && !closed(day)
      ? day
      : firstDay(matches[0]);
  // A rolling feed can extend past the seven calendar dates. Keep the
  // linked date visible without widening the seven-button mobile toolbar.
  const days = week.includes(selected) ? week : [...week.slice(0, 6), selected].sort();
  const visible = short
    ? sessions.slice(0, 3)
    : matches.filter((s) => key.format(new Date(s.start)) === selected);
  const nextDay = short
    ? undefined
    : matches.find((s) => key.format(new Date(s.start)) > selected);
  return (
    <section
      className={short ? "schedule excerpt" : "schedule"}
      aria-label={t("Planning des cours", "Class timetable")}
    >
      {short && <h2>{t("Prochains cours", "Upcoming classes")}</h2>}
      <p className="updated">
        {t("Mis à jour le", "Updated")} {date.format(new Date(data.updated))}{" "}
        {t("à", "at")} {hour.format(new Date(data.updated))} ·{" "}
        {t("Heure de Genève", "Geneva time")}
        {interrupted && (
          <span role="status" className="ageNote">
            {refreshWarning}
          </span>
        )}
      </p>
      {!short && (
        <>
          <div className="planningFilters">
            <Select
              className="discipline"
              label={t("Discipline", "Class type")}
              value={filter.discipline}
              onValueChange={(discipline) => apply({ ...filter, discipline })}
              options={[
                { value: "", label: t("Tous les cours", "All classes"), selectedLabel: t("Cours", "Classes") },
                ...disciplines.map((k) => ({
                  value: k,
                  label: get("cours/" + k).name,
                })),
              ]}
            />
            <Select
              className="coach"
              label="Coach"
              disabled={!instructors.length}
              value={filter.coach}
              onValueChange={(coach) => apply({ ...filter, coach })}
              options={[
                { value: "", label: t("Tous les coachs", "All coaches"), selectedLabel: t("Coachs", "Coaches") },
                ...instructors.map((n) => ({
                  value: n,
                  label:
                    n === unlisted
                      ? t("Coach non précisé", "Coach not specified")
                      : n,
                })),
              ]}
            />
            <label>
              <Checkbox
                label="Off Peak"
                checked={filter.off}
                onChange={(off) => apply({ ...filter, off })}
              />
              Off Peak
            </label>
          </div>
          {filter.off && (
            <p className="updated">
              {t(
                "En semaine, toute la séance doit tenir dans une plage Off Peak. Le week-end, vérifiez votre accès au club avec la réception, même si l’app accepte la réservation.",
                "On weekdays the whole class must fit within Off Peak hours. For weekends, check club access with reception even if the app accepts your booking.",
              )}{" "}
              <a className="line" href={path("abonnements")}>
                {t("Horaires de l’abonnement", "Membership hours")}
              </a>
            </p>
          )}
          <ToggleGroup
            className="week"
            label={t("Choisir la date", "Choose a date")}
            value={selected}
            onValueChange={(d) => apply(filter, d)}
          >
            {days.map((d) => (
              <ToggleGroupItem
                key={d}
                value={d}
                aria-label={
                  fullDay.format(new Date(d + "T12:00:00Z")) +
                  (closed(d)
                    ? t(" fermé", " closed")
                    : !activeDays.has(d)
                      ? t(", aucun cours à venir", ", no upcoming classes")
                      : "")
                }

                disabled={closed(d) || !activeDays.has(d)}
              >
                {date.format(new Date(d + "T12:00:00Z")).slice(0, 3)}
                <strong>{d.slice(-2)}</strong>
                <small>
                  {closed(d)
                    ? t("Fermé", "Closed")
                    : !activeDays.has(d)
                      ? "—"
                      : date
                          .format(new Date(d + "T12:00:00Z"))
                          .split(" ")
                          .at(-1)}
                </small>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </>
      )}
      {!short && visible.length > 0 && (
        <p className="updated">{t("Pour un essai, la réception vous confirme le tarif et la place disponible.", "For a trial, reception will confirm the fee and availability.")}</p>
      )}
      {!short && visible.length > 0 && (
        <div className="dayBooking">
          <div>
            <strong>{date.format(new Date(visible[0].start))}</strong>
            <span>
              {t(
                "La réservation se termine dans l’espace membre.",
                "Finish booking in the member area.",
              )}
            </span>
          </div>
          <a className="cta bookClass" target="_blank" rel="noopener" href={bookingDay(visible[0].start)}>
            {t("Espace membre", "Member area")}
          </a>
        </div>
      )}
      {(short ? visible : matches).length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": (short ? visible : matches).map((s) => {
                const course = get("cours/" + s.slug);
                return classEvent(
                  s,
                  club.origin,
                  {
                    path: path(course.slug),
                    planning: path("planning"),
                    description:
                      tips[s.slug]?.find(
                        ([name]) => name === classTitle(s),
                      )?.[1] ?? course.intro,
                    image: club.origin + "/photos/" + course.pic + "-1280.webp",
                  },
                  { name: club.name, address },
                );
              }),
            }).replaceAll("<", "\\u003c"),
          }}
        />
      )}
      <p className="visuallyHidden" role="status">
        {visible.length}{" "}
        {t(
          visible.length > 1 ? "séances" : "séance",
          visible.length === 1 ? "class" : "classes",
        )}{" "}
        ·{" "}
        {short
          ? t("Prochains cours", "Upcoming classes")
          : date.format(new Date(selected + "T12:00:00Z"))}
      </p>
      <ul>
        {!visible.length && (
          <li>
            {matches.length
              ? t(
                  "Aucun cours pour cette sélection ce jour-là.",
                  "No matching classes on this day.",
                )
              : t(
                  "Aucun cours pour cette sélection sur la période.",
                  "No matching classes this week.",
                )}
            <Button
              variant="plain"
              onClick={() => {
                apply(empty);
              }}
            >
              {t("Revenir aux prochains cours", "Back to upcoming classes")}
            </Button>
          </li>
        )}
        {visible.map((s, i) => (
          <li id={short ? undefined : sessionAnchor(s)} key={s.start + s.name + i}>
            {short && (
              <span className="sessionDay">
                {date.format(new Date(s.start))}
              </span>
            )}
            <time dateTime={s.start}>
              {hour.format(new Date(s.start))}
              <span className="finish">
                <span className="visuallyHidden">{t(" à ", " to ")}</span>
                {hour.format(new Date(s.end))}
              </span>
            </time>
            <a className="classInfo" href={sessionPath(s, slug)}>
              <span className="sessionTitle">{classTitle(s)}</span>

              <span className="format">
                {formats[classTitle(s)] || get("cours/" + s.slug).name}
                {s.instructor ? (
                  <span className="teacher">
                    {t("Avec ", "With ") + s.instructor}
                  </span>
                ) : null}
              </span>
            </a>
            <span className="sessionDuration">
              {Math.round((Date.parse(s.end) - Date.parse(s.start)) / 60000)}{" "}
              min
            </span>
            {(!short || slug) && (
              <div className="sessionActions">
                <a
                  className="bookClass"
                  href={bookingSelection(s)}
                  target="_blank"
                  rel="noopener"
                  onClick={event => {
                    const row = event.currentTarget.closest("li");
                    row?.closest("ul")?.querySelector("[data-chosen]")?.removeAttribute("data-chosen");
                    row?.setAttribute("data-chosen", "");
                  }}
                  aria-label={
                    t("Réserver", "Book") +
                    " · " +
                    sessionLabel(s) +
                    t(
                      " · vérifier le créneau dans l’espace membre, nouvel onglet",
                      " · check the time in the member area, new tab",
                    )
                  }
                >
                  {t("Réserver", "Book")}
                </a>
                <a
                  className="tryClass"
                  href={
                    path("essai") +
                    "?seance=" +
                    encodeURIComponent(sessionId(s)) +
                    "#essai"
                  }
                  aria-label={
                    t("Faire un essai · ", "Try a class · ") + sessionLabel(s)
                  }
                >
                  {t("Faire un essai", "Try a class")}
                </a>
              </div>
            )}
          </li>
        ))}
      </ul>
      {nextDay && visible.length < 5 && (
        <div className="following">
          <Button
            variant="plain"
            type="button"
            className="nextSessions"
            onClick={() => {
              apply(filter, firstDay(nextDay));
              document
                .querySelector(".week")
                ?.scrollIntoView({ block: "nearest" });
            }}
          >
            {t("Voir les cours du", "See classes on")}{" "}
            {date.format(new Date(nextDay.start))} <Arrow />
          </Button>
          {matches
            .filter(
              (s) =>
                key.format(new Date(s.start)) ===
                key.format(new Date(nextDay.start)),
            )
            .slice(0, 3)
            .map((s, i) => (
              <a key={i} href={sessionPath(s, slug)}>
                <span>{hour.format(new Date(s.start))}</span>
                {classTitle(s)}
                <span>{s.instructor}</span>
              </a>
            ))}
        </div>
      )}
      {children}
    </section>
  );
}

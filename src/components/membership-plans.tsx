"use client";
import { useEffect, useState } from "react";
import { Select } from "@/components/ui/select";
import { Arrow } from "@/components/ui/arrow";
import { Disclosure } from "@/components/ui/disclosure";
import { windows } from "@/lib/off-peak";
import "@/components/plan-fit.css";
import { memberships } from "@/lib/memberships";
import { club, path } from "@/lib/club";
import { en, t } from "@/lib/locale";
import { priceSheet } from "@infra/price-sheet.mjs";
import { maxAgeMs, validateRates } from "@infra/prices.mjs";

type Prices = ReturnType<typeof validateRates>;

// Use the relay's clock. Never persist quotes on the device or send a member cookie.
function useRates() {
  const [data, set] = useState<Prices>();
  useEffect(() => {
    let stopped = false;
    let pending = false;
    let expiry: ReturnType<typeof setTimeout>;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    async function refresh() {
      if (stopped || pending || document.hidden) return;
      pending = true;
      clearTimeout(timer);
      const started = performance.now();
      let next = 120000;
      try {
        const response = await fetch("/tarifs.json", {
          cache: "no-store",
          credentials: "omit",
          redirect: "error",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(5000),
          ]),
        });
        if (stopped) return;
        if (response.status === 204) {
          set(undefined);
          return;
        }
        if (!response.ok) throw Error();
        const serverTime =
          Date.parse(response.headers.get("Date") ?? "") + 1000;
        const prices = validateRates(await response.json(), serverTime);
        const remaining =
          maxAgeMs -
          (serverTime - Date.parse(prices.updated)) -
          (performance.now() - started);
        if (!(remaining > 0)) throw Error();
        if (stopped) return;
        clearTimeout(expiry);
        set(prices);
        expiry = setTimeout(() => set(undefined), remaining);
        next = Math.min(next, Math.max(15000, remaining));
      } catch {
        if (!stopped) set(undefined);
        next = 60000;
      } finally {
        pending = false;
      }
      if (!stopped) timer = setTimeout(refresh, next);
    }
    function visibility() {
      if (document.hidden) {
        clearTimeout(timer);
        set(undefined);
      } else void refresh();
    }
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pageshow", visibility);
    void refresh();
    return () => {
      stopped = true;
      controller.abort();
      clearTimeout(expiry);
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pageshow", visibility);
    };
  }, []);
  return data;
}

// Ordinary access hours only. The member app decides actual rights on specific dates.
function PlanFit() {
  const [day, setDay] = useState("0");
  const [start, setStart] = useState("17:00");
  const [duration, setDuration] = useState("60");
  const [, opens, closes] = club.hours[Number(day)];
  const [hours, minutes] = start.split(":").map(Number);
  const finish = hours * 60 + minutes + Number(duration);
  const end = [Math.floor(finish / 60), finish % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  const open = start && start >= opens && end <= closes;
  const offPeak =
    day !== "0" || windows.some(([from, to]) => start >= from && end <= to);
  const plan = offPeak ? "OP" : "FP";
  return (
    <Disclosure
      className="planFit"
      label={t(
        "Off Peak convient-il à mes horaires ?",
        "Would Off Peak work for me?",
      )}
    >
      <div className="fitInputs">
        <div>
          <span>{t("Jour habituel", "Usual day")}</span>
          <Select
            label={t("Jour habituel", "Usual day")}
            value={day}
            onValueChange={setDay}
            options={club.hours.map(([label], i) => ({
              label: i === 0 ? t("En semaine", "Weekday") : label,
              value: String(i),
            }))}
          />
        </div>
        <label>
          {t("Arrivée", "Arrival")}
          <input
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <div>
          <span>{t("Durée", "Length of stay")}</span>
          <Select
            label={t("Durée de la visite", "Length of stay")}
            value={duration}
            onValueChange={setDuration}
            options={[30, 45, 60, 75, 90, 120].map((n) => ({
              value: String(n),
              label: n + " min",
            }))}
          />
        </div>
      </div>
      <div role="status" aria-atomic="true" className="fitResult">
        {!start ? (
          t("Indiquez votre heure d’arrivée.", "Enter your arrival time.")
        ) : !open ? (
          t(
            `Prévoyez votre séance entre ${opens} et ${closes} ce jour-là.`,
            `Plan your visit between ${opens} and ${closes} on this day.`,
          )
        ) : (
          <>
            {offPeak
              ? t(
                  `De ${start} à ${end}, les deux formules conviennent.`,
                  `Both memberships cover ${start}–${end}.`,
                )
              : t(
                  `De ${start} à ${end}, seule la formule Full Peak couvre toute la séance.`,
                  `Only Full Peak covers the whole visit from ${start} to ${end}.`,
                )}{" "}
            <a href={"#plan-" + plan}>
              {t("Voir", "View")}{" "}
              {memberships.find((item) => item.family === plan)?.title}{" "}
              <Arrow size={15} />
            </a>
          </>
        )}
      </div>
      <p className="fine">
        {t(
          "Horaires habituels, hors jours fériés et fermetures exceptionnelles.",
          "Regular hours only. Public holidays and special closures may vary.",
        )}
      </p>
    </Disclosure>
  );
}

function Plan({ index, rates }: { index: number; rates: Prices | undefined }) {
  const plan = memberships[index];
  const [term, change] = useState(plan.keys[0]);
  const offer = rates?.offers.find(
    (row: { family: string; unit: string; duration: number }) =>
      row.family === plan.family && row.unit[0] + row.duration === term,
  );
  const label = t("Durée", "Duration");
  const amount =
    offer &&
    new Intl.NumberFormat(en ? "en-CH" : "fr-CH", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(offer.cents / 100);
  return (
    <article id={"plan-" + plan.family} tabIndex={-1}>
      <div className="planCover">
        <small>{plan.tag}</small>
        <h2>{plan.title}</h2>
      </div>
      <p>{plan.hours}</p>
      <div className="planTerm">
        <span>{label}</span>
        <Select
          label={label + " · " + plan.title}
          value={term}
          onValueChange={change}
          options={plan.keys.map((value, i) => ({
            value,
            label: plan.lengths[i],
          }))}
        />
      </div>
      <div className="planTotal" aria-live="polite" aria-atomic="true">
        {offer ? (
          <>
            <b>{amount} CHF</b> {t("en une fois", "paid upfront")}
          </>
        ) : term === "open" ? (
          t("Conditions à la réception", "Ask reception about this option")
        ) : (
          <a className="shopLink" href={club.shop}>
            {t("Tarifs dans l’espace membre", "Prices in the member area")}{" "}
            <Arrow direction="external" size={15} />
          </a>
        )}
      </div>
      <a
        href={"#tarif-" + index + "-" + term}
        aria-label={
          t("Demander une offre", "Request a quote") +
          " · " +
          plan.title +
          " · " +
          plan.lengths[plan.keys.indexOf(term)]
        }
      >
        {t("Demander une offre", "Request a quote")} <Arrow />
      </a>
    </article>
  );
}

export function MembershipPlans() {
  const rates = useRates();
  const [ready, markReady] = useState(false);
  useEffect(() => {
    document.getElementById("rate-data")?.remove();
    markReady(true);
  }, []);
  const sheet = rates
    ? priceSheet(rates, en, club.origin + path("abonnements") + "#service")
    : undefined;
  return (
    <>
      <p className="fine">
        {t("À la première inscription, les ", "When you first join, the ")}
        <a href={path("conditions-generales")}>
          {t("conditions générales", "membership terms")}
        </a>
        {t(
          " prévoient 99 CHF de frais en plus de l’abonnement, à régler au premier paiement.",
          " specify a CHF 99 joining fee on top of your first membership payment.",
        )}
      </p>
      <PlanFit />
      {!ready ? (
        <div
          className="initialRates"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: "" }}
        />
      ) : (
        sheet && (
          <>
            <div dangerouslySetInnerHTML={{ __html: sheet.table }} />
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(sheet.graph) }}
            />
          </>
        )
      )}
      <div className="plansGrid">
        {memberships.map((plan, index) => (
          <Plan key={plan.family} index={index} rates={rates} />
        ))}
      </div>
      {rates && (
        <a className="line" href={club.shop}>
          {t(
            "Voir les tarifs dans la boutique membre",
            "View prices in the member shop",
          )}{" "}
          <Arrow direction="external" />
        </a>
      )}
      {rates && (
        <p className="fine">
          {t(
            "Tarifs pour toute la durée choisie, hors frais d’inscription. Vérifiez les frais et les modalités de paiement auprès de la réception.",
            "Prices cover the selected term, excluding joining fees. Check fees and payment options with reception.",
          )}
        </p>
      )}
    </>
  );
}

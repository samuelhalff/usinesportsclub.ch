import routes from "@/i18n/routes.json";
import { continueSession } from "@/lib/anonymous-session";
import type { ErrorReason, LeadType } from "@/lib/enquiry-event";
import { current, paidMedium, parsePilot, pilotLabel, restorePilot, withoutAdIds, type DatedPilot } from "@/lib/paid-campaign";
export const production = process.env.NEXT_PUBLIC_SITE_MODE === "official";
export const ga = "G-GNP2DRDTMS";
export const posthog = process.env.NEXT_PUBLIC_USINE_POSTHOG_KEY || "";
const origin = "https://www.usinesportsclub.ch";
const paths = new Map(
  Object.entries(routes).flatMap(
    ([fr, en]) =>
      [
        ["/fr/" + (fr ? fr + "/" : ""), fr],
        ["/en/" + (en ? en + "/" : ""), fr],
      ] as [string, string][],
  ),
);
export const allowed = () =>
  production && location.origin === origin && paths.has(location.pathname);
export const globalPrivacyControl = () =>
  Boolean(Reflect.get(navigator, "globalPrivacyControl"));
// v1: Google Analytics. v2: PostHog added. v3: campaign code added to the CRM enquiry.
// Accepting an earlier purpose must never silently enable a new one.
const choice = "usine-measure-v3";
const earlierChoices = ["usine-measure-v2", "usine-measure-v1"];
export const choices = [choice, ...earlierChoices];
function savedPreference(key: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (saved && Number.isFinite(saved.until) && Date.now() < saved.until && typeof saved.yes === "boolean")
      return {
        yes: saved.yes as boolean,
        until: Number(saved.until),
        // Existing v3 choices used their expiry as the grant identifier.
        id: typeof saved.grant === "string" && saved.grant ? saved.grant : Number(saved.until),
      };
  } catch {}
  return null;
}
function decision() {
  const saved = savedPreference(choice);
  // Respect an earlier refusal, including one made in an older version restored
  // by a rollback after v3 was accepted. An earlier acceptance requires a new choice.
  for (const key of earlierChoices) {
    const earlier = savedPreference(key);
    if (earlier?.yes === false && (!saved || earlier.until > saved.until)) return earlier;
  }
  return saved;
}
export function preference() {
  return decision()?.yes ?? null;
}
const choiceLifetime = 15552000000;
function acceptance() {
  const saved = decision();
  return saved?.yes && !globalPrivacyControl() ? saved : null;
}
// A refusal stays recorded in the earlier versions even after a new acceptance.
const refusedAt = () =>
  Math.max(0, ...earlierChoices.map((key) => {
    const earlier = savedPreference(key);
    return earlier?.yes === false ? earlier.until - choiceLifetime : 0;
  }));
// The acceptance this page measures under. A page left open, asleep or in the
// back/forward cache may miss a withdrawal followed by another acceptance: that
// new acceptance never covers what this page already holds.
let grant: string | number = 0;
const granted = () => grant !== 0 && acceptance()?.id === grant;
let consentTimer: ReturnType<typeof setTimeout> | undefined;
function watchConsentEnd(until: number) {
  clearTimeout(consentTimer);
  // Browsers fire at once any timer longer than 2^31 - 1 ms, about 25 days.
  consentTimer = setTimeout(
    () => (granted() ? watchConsentEnd(until) : syncChoice()),
    Math.min(2147483647, Math.max(1, until - Date.now())),
  );
}
const pilotKey = "usine-paid-campaign-v1";
const sessionKey = "usine-session";
let pilot: DatedPilot | null = null;
let pilotTimer: ReturnType<typeof setTimeout> | undefined;
const campaignLifetime = 24 * 3600000;
const emptyCampaign = { campaign_source: "", campaign_medium: "", campaign_name: "", campaign_content: "" };
// Another visit in this tab may have replaced or ended the campaign while this
// document was cached. Reconcile before use, including when an old timer wakes.
function currentPilot() {
  let next: DatedPilot | null = null;
  try {
    const stored = sessionStorage.getItem(pilotKey);
    next = restorePilot(stored, Date.now(), grant);
    if (!next && stored && JSON.parse(stored)?.grant === grant)
      sessionStorage.removeItem(pilotKey);
  } catch {}
  if (pilot?.at !== next?.at || pilot?.name !== next?.name ||
      pilot?.source !== next?.source || pilot?.content !== next?.content) {
    pilot = next;
    watchPilotExpiry();
    // Explicitly clear any fields missing from the replacement campaign.
    const defaults = { ...emptyCampaign, ...campaign(pilot) };
    tag("set", defaults);
    tag("config", ga, { ...defaults, send_page_view: false });
  }
  return pilot;
}
function watchPilotExpiry() {
  clearTimeout(pilotTimer);
  if (!pilot) return;
  pilotTimer = setTimeout(() => {
    if (active() && currentPilot()) watchPilotExpiry();
  }, Math.max(1, pilot.at + campaignLifetime - Date.now()));
}
let session = "";
// A restored page shares tab storage with newer pages and cookies with other tabs.
// When a new grant exists, only remove records belonging to the outgoing grant.
export function forgetMeasurement(keepNewer = false) {
  const previous = grant;
  grant = 0;
  clearTimeout(consentTimer);
  pilot = null;
  clearTimeout(pilotTimer);
  pilotTimer = undefined;
  session = "";
  originalCampaign = {};
  for (const key of [pilotKey, sessionKey])
    try {
      if (!keepNewer || (previous && JSON.parse(sessionStorage.getItem(key) || "null")?.grant === previous))
        sessionStorage.removeItem(key);
    } catch {}
  if (keepNewer) return;
  for (const key of ["_ga", "_ga_" + ga.slice(2)])
    for (const domain of ["", "; Domain=www.usinesportsclub.ch"])
      document.cookie =
        key + "=; Path=/; Max-Age=0; Secure; SameSite=Lax" + domain;
}
function sessionId() {
  let saved = session;
  try {
    saved = sessionStorage.getItem(sessionKey) || "";
  } catch {}
  // Never link what was measured under two different acceptances.
  try {
    if (JSON.parse(saved).grant !== grant) saved = "";
  } catch {
    saved = "";
  }
  const current = { ...continueSession(saved, Date.now()), grant };
  session = JSON.stringify(current);
  try {
    sessionStorage.setItem(sessionKey, session);
  } catch {}
  return current.id;
}
// A reload keeps the original external referrer although the visit continues.
let restoredDocument = false;
function replayed() {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return restoredDocument || entry?.type === "reload" || entry?.type === "back_forward";
}
function internal() {
  try {
    return [origin, "https://app.usinesportsclub.ch"].includes(new URL(document.referrer).origin);
  } catch {
    return false;
  }
}
// The address is a real arrival only when the visitor just opened it. Its date is
// unknown after a reload or the Back button. A refusal also ends the campaign it
// follows, even when a language link carried the address to another page.
function arrival(now: number) {
  const landed = parsePilot(location.search);
  const at = Math.floor(performance.timeOrigin);
  const refused = refusedAt();
  if (!landed || replayed() || !current(at, now)) return null;
  if (refused && (at <= refused || internal())) return null;
  return { ...landed, at };
}
function attribute() {
  const recognised = Boolean(parsePilot(location.search));
  const tagged = [...new URLSearchParams(location.search).keys()].some((key) => key.toLowerCase().startsWith("utm_"));
  const now = Date.now();
  let landed = arrival(now);
  let saved: DatedPilot | null = null;
  try { saved = restorePilot(sessionStorage.getItem(pilotKey), now, grant); } catch {}
  // An older document must not replace a more recent, measured campaign.
  if (landed && saved && saved.at > landed.at) landed = null;
  const continuing = replayed() || !document.referrer || internal();
  const newer = saved && saved.at > Math.floor(performance.timeOrigin);
  const selected = restoredDocument || newer ? saved : landed ?? (!tagged && continuing ? saved : null);
  // Remove advertising identifiers and raw campaign parameters before Analytics boots.
  // If the history operation fails, neither analytics provider may start on this page.
  const clean = withoutAdIds(location.href);
  if (clean !== location.href) {
    try { history.replaceState(history.state, "", clean); }
    catch { return null; }
    if (withoutAdIds(location.href) !== location.href) return null;
  }
  if (!granted()) return null;
  pilot = selected;
  try {
    if (pilot) sessionStorage.setItem(pilotKey, JSON.stringify({ ...pilot, grant }));
    else sessionStorage.removeItem(pilotKey);
  } catch {}
  return { recognised, landed: Boolean(landed) };
}
function active() {
  if (enabled && !granted()) stop();
  return enabled && allowed();
}
export function campaignLabel() {
  const pilot = active() && currentPilot();
  return pilot && active() ? pilotLabel(pilot) : "";
}
type EventName =
  | "page_view"
  | "campaign_landing"
  | "enquiry_submit"
  | "enquiry_start"
  | "enquiry_error"
  | "generate_lead"
  | "contact_email"
  | "contact_phone"
  | "trial_open"
  | "visit_open"
  | "timetable_open"
  | "directions_open"
  | "booking_open"
  | "membership_open"
  | "store_open"
  | "app_open"
  | "contact_open";
let enabled = false;
export const measuring = () => active();
function tag(..._args: unknown[]) {
  const w = window as Window & { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push(arguments);
}
type Campaign = {
  campaign_source?: string;
  campaign_medium?: string;
  campaign_name?: string;
  campaign_content?: string;
};
let originalCampaign: Campaign = {};
function campaign(pilot: DatedPilot | null): Campaign {
  if (pilot) return {
    campaign_source: pilot.source,
    campaign_medium: "cpc",
    campaign_name: pilot.name,
    ...(pilot.content ? { campaign_content: pilot.content } : {}),
  };
  return originalCampaign;
}
function readCampaign(): Campaign {
  const query = new URLSearchParams(location.search);
  const source = query.get("utm_source")?.toLowerCase() || "";
  const medium = query.get("utm_medium")?.toLowerCase() || "";
  // An unknown or altered paid link must not enter the pilot's google / cpc figures.
  if (paidMedium(medium)) return {};
  if (
    !/^(google|bing|chatgpt|chatgpt\.com|claude|perplexity|gemini|instagram|facebook|whatsapp|newsletter|qr|club)$/.test(
      source,
    )
  )
    return {};
  return {
    campaign_source: source,
    campaign_medium: /^(social|organic|email|referral|qr|print)$/.test(
      medium,
    )
      ? medium
      : "referral",
  };
}
// Only well-known public sites. Any other host could identify a person or an employer.
function referringDomain() {
  try {
    const url = new URL(document.referrer);
    if (
      url.protocol === "https:" &&
      /^(www\.)?(google\.(ch|com|fr)|bing\.com|chatgpt\.com|chat\.openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|instagram\.com|facebook\.com|linkedin\.com)$/.test(
        url.hostname,
      )
    )
      return url.hostname;
  } catch {}
  return "";
}
function referrer() {
  const domain = referringDomain();
  return domain && "https://" + domain + "/";
}
export function record(
  name: EventName,
  area: "footer" | "menu" | "body" = "body",
  detail: { lead_type?: LeadType; error_reason?: ErrorReason } = {},
  expectedCampaign?: string,
) {
  if (!active()) return;
  const page = location.pathname;
  const pilot = currentPilot();
  // Do not attribute a delayed response to a different campaign, or after withdrawal.
  if (!active() || (expectedCampaign !== undefined && expectedCampaign !== (pilot ? pilotLabel(pilot) : ""))) return;
  const source = campaign(pilot);
  const meta = {
    ...source,
    ...detail,
    measurement_origin: "usine_web_v3",
    page_location: origin + page,
    page_referrer: referrer(),
    page_title: paths.get(page) || "home",
    site_language: page.slice(1, 3),
    cta_area: area,
  };
  tag("event", name, { ...meta, send_to: ga });
  if (/^phc_[a-zA-Z0-9]{20,}$/.test(posthog)) {
    const id = sessionId();
    const domain = referringDomain();
    void fetch("https://eu.i.posthog.com/capture/", {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "text/plain" },
      // JSON.stringify leaves out the undefined campaign properties.
      body: JSON.stringify({
        api_key: posthog,
        event: name === "page_view" ? "$pageview" : name,
        distinct_id: id,
        properties: {
          ...meta,
          utm_source: source.campaign_source,
          utm_medium: source.campaign_medium,
          utm_campaign: source.campaign_name,
          utm_content: source.campaign_content,
          ...(domain ? { $referring_domain: domain } : {}),
          $session_id: id,
          $current_url: origin + page,
          $pathname: page,
          $process_person_profile: false,
          $geoip_disable: true,
        },
      }),
    }).catch(() => {});
  }
}
export function enable() {
  if (enabled || !allowed()) return;
  const accepted = acceptance();
  if (!accepted) {
    stop();
    return;
  }
  if (stopped) return;
  grant = accepted.id;
  const declared = readCampaign();
  const attribution = attribute();
  if (!attribution || !granted()) {
    stopped = true;
    stop();
    return;
  }
  enabled = true;
  // Google reads this switch before every request. A getter closes it at the very
  // moment consent ends, even if timers sleep and no event has reached the page.
  Object.defineProperty(window, "ga-disable-" + ga, {
    configurable: true,
    get: () => !enabled || !granted(),
  });
  // A recognised pilot must not fall back to its own undated source once it expires.
  originalCampaign = pilot || attribution.recognised ? {} : declared;
  watchPilotExpiry();
  watchConsentEnd(accepted.until);
  const config = {
    // page_location carries no utm_ parameter: name the campaign for the tag's own events too.
    ...campaign(pilot),
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_domain: "www.usinesportsclub.ch",
    cookie_expires: 15552000,
    page_location: origin + location.pathname,
    page_referrer: referrer(),
    page_title: paths.get(location.pathname) || "home",
  };
  // This code only runs after acceptance, which covers audience measurement and never ads.
  tag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  tag("consent", "update", { analytics_storage: "granted" });
  // Set defaults before js: some Google tag builds start collecting at bootstrap.
  tag("set", config);
  tag("js", new Date());
  tag("config", ga, config);
  record("page_view");
  if (attribution.landed) record("campaign_landing");
  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + ga;
  if (active()) document.head.append(script);
}
// Stop before cleaning: a running Google tag could write its cookies again.
// Once stopped, this page stays silent: the Google tag is already loaded and cannot be
// restarted cleanly. Measurement resumes on the next page if the visitor accepts again.
let stopped = false;
function stop() {
  const running = enabled;
  enabled = false;
  if (running) stopped = true;
  forgetMeasurement(Boolean(acceptance()));
  changed();
  return running;
}
let changed = () => {};
// The choice ended or changed in another tab, or while this page was asleep or in the
// back/forward cache. Never reload here: the visitor may be writing an enquiry.
export function syncChoice() {
  if (document.readyState !== "complete") return;
  if (enabled) {
    if (granted()) currentPilot();
    else stop();
  } else {
    enable();
    changed();
  }
}
// Calls back whenever the choice may have changed. Returns the cleanup.
export function watchConsent(callback: () => void) {
  changed = callback;
  const onStorage = (e: StorageEvent) => {
    // A null key means the whole storage was cleared.
    if (e.key === null || choices.includes(e.key)) syncChoice();
  };
  // A page restored by the Back button missed the storage events.
  const onHide = (e: PageTransitionEvent) => {
    if (e.persisted) restoredDocument = true;
  };
  const onShow = (e: PageTransitionEvent) => {
    if (e.persisted) {
      restoredDocument = true;
      syncChoice();
    }
  };
  // Leave the banner as the visitor left it when there is nothing to apply.
  const onVisible = () => {
    if (document.visibilityState === "visible" && (enabled || (!stopped && acceptance())))
      syncChoice();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("pagehide", onHide);
  window.addEventListener("pageshow", onShow);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    changed = () => {};
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pagehide", onHide);
    window.removeEventListener("pageshow", onShow);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
export function choose(yes: boolean) {
  // An acceptance given after an expiry starts on the next page, never on this one.
  if (enabled && !granted()) stop();
  // Accepting twice neither extends the choice nor cuts the other tabs.
  if (yes && preference() === true) return enable();
  // A refusal and renewed acceptance can share a timestamp. This identifier
  // stays in browser storage and is never sent to either provider or the CRM.
  const saved = JSON.stringify({ yes, until: Date.now() + choiceLifetime, grant: yes ? crypto.randomUUID() : undefined });
  // A rollback must also respect a refusal made in the newer version.
  for (const key of yes ? [choice] : choices)
    try {
      localStorage.setItem(key, saved);
    } catch {
      // Without room for a refusal, at least drop the acceptance it replaces.
      try {
        if (!yes) localStorage.removeItem(key);
      } catch {}
    }
  if (yes) enable();
  else if (stop()) location.reload();
}
export function action(url: URL): EventName | undefined {
  if (url.protocol === "tel:") return "contact_phone";
  if (url.protocol === "mailto:") return "contact_email";
  if (url.origin === origin) {
    if (url.hash === "#essai") return "trial_open";
    switch (paths.get(url.pathname)) {
      case "essai":
        return "trial_open";
      case "visite":
        return "visit_open";
      case "planning":
        return "timetable_open";
      case "contact":
        return "contact_open";
    }
  }
  if (url.hostname === "app.usinesportsclub.ch") {
    if (url.pathname === "/compte/reserver") return "booking_open";
    if (url.pathname === "/compte/boutique") return "membership_open";
    if (url.pathname.startsWith("/compte")) return "app_open";
  }
  if (["apps.apple.com", "play.google.com"].includes(url.hostname))
    return "store_open";
  if (url.hostname === "www.google.com" && url.pathname.startsWith("/maps/"))
    return "directions_open";
}

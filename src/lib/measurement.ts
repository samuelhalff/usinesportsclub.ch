import routes from "@/i18n/routes.json";
import { continueSession } from "@/lib/anonymous-session";
import type { ErrorReason, LeadType } from "@/lib/enquiry-event";
import { current, parsePilot, pilotLabel, restorePilot, samePilot, type DatedPilot } from "@/lib/paid-campaign";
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
    if (saved && Date.now() < saved.until && typeof saved.yes === "boolean")
      return { yes: saved.yes as boolean, until: Number(saved.until) };
  } catch {}
  return null;
}
export function preference() {
  const saved = savedPreference(choice);
  // Respect an earlier refusal, including one made in an older version restored
  // by a rollback after v3 was accepted. An earlier acceptance requires a new choice.
  for (const key of earlierChoices) {
    const earlier = savedPreference(key);
    if (earlier?.yes === false && (!saved || earlier.until > saved.until)) return false;
  }
  return saved ? saved.yes : null;
}
const pilotKey = "usine-paid-campaign-v1";
const sessionKey = "usine-session";
let pilot: DatedPilot | null = null;
let pilotTimer: ReturnType<typeof setTimeout> | undefined;
const campaignLifetime = 24 * 3600000;
const emptyCampaign = { campaign_source: "", campaign_medium: "", campaign_name: "", campaign_content: "" };
// The page may stay open longer than the campaign may be used. Clear explicit
// tag defaults too, without claiming to override Google's native session attribution.
function currentPilot() {
  if (pilot && !current(pilot.at, Date.now())) {
    pilot = null;
    clearTimeout(pilotTimer);
    pilotTimer = undefined;
    try {
      sessionStorage.removeItem(pilotKey);
    } catch {}
    if (enabled) {
      tag("set", emptyCampaign);
      tag("config", ga, { ...emptyCampaign, send_page_view: false });
    }
  }
  return pilot;
}
function watchPilotExpiry() {
  clearTimeout(pilotTimer);
  if (!pilot) return;
  pilotTimer = setTimeout(() => {
    if (currentPilot()) watchPilotExpiry();
  }, Math.max(1, pilot.at + campaignLifetime - Date.now()));
}
let session = "";
// Remove everything measurement may have left on this device, except the choice itself.
export function forgetMeasurement() {
  pilot = null;
  clearTimeout(pilotTimer);
  pilotTimer = undefined;
  session = "";
  originalCampaign = {};
  for (const key of [pilotKey, sessionKey])
    try {
      sessionStorage.removeItem(key);
    } catch {}
  for (const key of ["_ga", "_ga_" + ga.slice(2)])
    for (const domain of ["", "; Domain=www.usinesportsclub.ch"])
      document.cookie =
        key + "=; Path=/; Max-Age=0; Secure; SameSite=Lax" + domain;
}
function sessionId() {
  let saved = session;
  try {
    saved = sessionStorage.getItem(sessionKey) || session;
  } catch {}
  const current = continueSession(saved, Date.now());
  session = JSON.stringify(current);
  try {
    sessionStorage.setItem(sessionKey, session);
  } catch {}
  return current.id;
}
// A reload keeps the original external referrer although the visit continues.
function continuing() {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (entry?.type === "reload" || entry?.type === "back_forward") return true;
  if (!document.referrer) return true;
  try {
    return [origin, "https://app.usinesportsclub.ch"].includes(new URL(document.referrer).origin);
  } catch {
    return false;
  }
}
function attribute() {
  const url = new URL(location.href);
  const landed = parsePilot(url.search);
  const tagged = [...url.searchParams.keys()].some((key) => key.toLowerCase().startsWith("utm_"));
  const now = Date.now();
  const arrived = Math.floor(performance.timeOrigin);
  let saved: DatedPilot | null = null;
  try { saved = restorePilot(sessionStorage.getItem(pilotKey), now); } catch {}
  pilot = landed
    ? current(arrived, now) ? { ...landed, at: arrived } : null
    : !tagged && continuing() ? saved : null;
  // Remove advertising identifiers and raw campaign parameters before Analytics boots.
  // If the history operation fails, neither analytics provider may start on this page.
  const adIds = /^(gclid|gclsrc|gbraid|wbraid|gad_source|gad_campaignid|_gl|srsltid|dclid|msclkid|fbclid|igshid|ttclid|li_fat_id)$/i;
  const sensitive = (key: string) => adIds.test(key) || key.toLowerCase().startsWith("utm_");
  const remove = [...url.searchParams.keys()].filter(sensitive);
  for (const key of remove) url.searchParams.delete(key);
  if (remove.length) {
    try { history.replaceState(history.state, "", url); }
    catch { return null; }
    if ([...new URL(location.href).searchParams.keys()].some(sensitive)) return null;
  }
  try {
    if (pilot) sessionStorage.setItem(pilotKey, JSON.stringify(pilot));
    else sessionStorage.removeItem(pilotKey);
  } catch {}
  return { recognised: Boolean(landed), landed: Boolean(pilot && landed && !samePilot(landed, saved)) };
}
const active = () =>
  enabled && allowed() && preference() === true && !globalPrivacyControl();
export function campaignLabel() {
  const pilot = active() && currentPilot();
  return pilot ? pilotLabel(pilot) : "";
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
export const measuring = () => enabled;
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
function campaign(): Campaign {
  const pilot = currentPilot();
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
  if (
    !/^(google|bing|chatgpt|chatgpt.com|claude|perplexity|gemini|instagram|facebook|whatsapp|newsletter|qr|club)$/.test(
      source,
    )
  )
    return {};
  return {
    campaign_source: source,
    campaign_medium: /^(social|organic|cpc|email|referral|qr|print)$/.test(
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
) {
  if (!active()) return;
  const page = location.pathname;
  const source = campaign();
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
  if (enabled || stopped || !allowed() || globalPrivacyControl() || preference() !== true)
    return;
  const arrival = readCampaign();
  const attribution = attribute();
  if (!attribution) {
    stopped = true;
    forgetMeasurement();
    return;
  }
  enabled = true;
  // A recognised pilot must not fall back to its own undated source once it expires.
  originalCampaign = pilot || attribution.recognised ? {} : arrival;
  watchPilotExpiry();
  const config = {
    // page_location carries no utm_ parameter: name the campaign for the tag's own events too.
    ...campaign(),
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
  document.head.append(script);
}
// Stop before cleaning: a running Google tag could write its cookies again.
// Once stopped, this page stays silent: the Google tag is already loaded and cannot be
// restarted cleanly. Measurement resumes on the next page if the visitor accepts again.
let stopped = false;
function stop() {
  const running = enabled;
  enabled = false;
  if (running) {
    stopped = true;
    Reflect.set(window, "ga-disable-" + ga, true);
  }
  forgetMeasurement();
  return running;
}
// The choice changed in another tab, or while this page was in the back/forward cache.
// Never reload here: the visitor may be writing an enquiry in this tab.
export function syncChoice() {
  if (preference() === true) enable();
  else stop();
}
export function choose(yes: boolean) {
  const saved = JSON.stringify({ yes, until: Date.now() + 15552000000 });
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

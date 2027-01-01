import routes from "@/i18n/routes.json";
import { parsePilot, restorePilot, type Pilot } from "@/lib/paid-campaign";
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
export const choice = "usine-measure-v2";
const pilotKey = "usine-paid-campaign-v1";
let pilot: Pilot | null = null;
export function forgetAttribution() {
  pilot = null;
  try {
    sessionStorage.removeItem(pilotKey);
    sessionStorage.removeItem("usine-session");
  } catch {}
}
function attribute() {
  const url = new URL(location.href);
  const landed = parsePilot(url.search);
  const tagged = [...url.searchParams.keys()].some((key) => key.toLowerCase().startsWith("utm_"));
  const internal = !document.referrer || (() => {
    try { return new URL(document.referrer).origin === origin; } catch { return false; }
  })();
  let saved: Pilot | null = null;
  try { saved = restorePilot(sessionStorage.getItem(pilotKey)); } catch {}
  pilot = landed ?? (!tagged && internal ? saved : null);
  try {
    if (pilot) sessionStorage.setItem(pilotKey, JSON.stringify(pilot));
    else sessionStorage.removeItem(pilotKey);
  } catch {}
  // Remove advertising identifiers and raw campaign/search parameters before Analytics boots.
  const adIds = /^(gclid|gbraid|wbraid|gad_source|gad_campaignid|dclid|msclkid|fbclid|ttclid)$/i;
  const remove = [...url.searchParams.keys()].filter((key) => adIds.test(key) || key.toLowerCase().startsWith("utm_"));
  for (const key of remove) url.searchParams.delete(key);
  if (remove.length) {
    try { history.replaceState(history.state, "", url); } catch {}
  }
  return Boolean(landed && (!saved || saved.name !== landed.name || saved.source !== landed.source));
}
export function campaignLabel() {
  if (!enabled || !allowed() || preference() !== true || Reflect.get(navigator, "globalPrivacyControl") || !pilot) return "";
  return `Origine déclarée par le lien publicitaire : ${pilot.name} / ${pilot.source}`;
}
export function preference() {
  try {
    const saved = JSON.parse(localStorage.getItem(choice) || "null");
    if (saved && Date.now() < saved.until && typeof saved.yes === "boolean")
      return saved.yes as boolean;
    // Respect an existing refusal; an old acceptance does not cover the new purpose.
    const previous = JSON.parse(localStorage.getItem("usine-measure-v1") || "null");
    if (previous && Date.now() < previous.until && previous.yes === false) return false;
  } catch {}
  return null;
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
let anonymous = "";
function tag(..._args: unknown[]) {
  const w = window as Window & { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push(arguments);
}
function campaign() {
  if (pilot) return {
    campaign_source: pilot.source,
    campaign_medium: "cpc",
    campaign_name: pilot.name,
    ...(pilot.content ? { campaign_content: pilot.content } : {}),
  };
  return originalCampaign;
}
let originalCampaign: { campaign_source?: string; campaign_medium?: string } = {};
function readCampaign() {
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
function referrer() {
  try {
    const url = new URL(document.referrer);
    if (
      url.protocol === "https:" &&
      /^(www\.)?(google\.(ch|com|fr)|bing\.com|chatgpt\.com|chat\.openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|instagram\.com|facebook\.com|linkedin\.com)$/.test(
        url.hostname,
      )
    )
      return url.origin + "/";
  } catch {}
  return "";
}
export function record(
  name: EventName,
  area: "footer" | "menu" | "body" = "body",
) {
  if (!enabled || !allowed() || preference() !== true || Reflect.get(navigator, "globalPrivacyControl")) return;
  const page = location.pathname;
  const meta = {
    ...campaign(),
    measurement_origin: "usine_web_v2",
    page_location: origin + page,
    page_referrer: referrer(),
    page_title: paths.get(page) || "home",
    site_language: page.slice(1, 3),
    cta_area: area,
  };
  tag("event", name, { ...meta, send_to: ga });
  if (/^phc_[a-zA-Z0-9]{20,}$/.test(posthog)) {
    void fetch("https://eu.i.posthog.com/capture/", {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({
        api_key: posthog,
        event: name === "page_view" ? "$pageview" : name,
        distinct_id: anonymous,
        properties: {
          ...meta,
          ...(pilot ? {
            $utm_source: pilot.source,
            $utm_medium: "cpc",
            $utm_campaign: pilot.name,
            ...(pilot.content ? { $utm_content: pilot.content } : {}),
          } : {}),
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
  if (enabled || !allowed() || Reflect.get(navigator, "globalPrivacyControl"))
    return;
  if (preference() !== true) return;
  enabled = true;
  originalCampaign = readCampaign();
  const landed = attribute();
  if (posthog) {
    anonymous = crypto.randomUUID();
    try {
      anonymous = sessionStorage.getItem("usine-session") || anonymous;
      sessionStorage.setItem("usine-session", anonymous);
    } catch {}
  }
  const config = {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_domain: "www.usinesportsclub.ch",
    cookie_expires: 15552000,
    page_location: origin + location.pathname,
    page_referrer: referrer(),
    page_title: paths.get(location.pathname) || "home",
  };
  // Set defaults before js: some Google tag builds start collecting at bootstrap.
  tag("set", config);
  tag("js", new Date());
  tag("config", ga, config);
  record("page_view");
  if (landed) record("campaign_landing");
  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + ga;
  document.head.append(script);
}
export function choose(yes: boolean) {
  try {
    localStorage.setItem(
      choice,
      JSON.stringify({ yes, until: Date.now() + 15552000000 }),
    );
  } catch {}
  if (yes) {
    enable();
    return;
  }
  const active = enabled;
  enabled = false;
  forgetAttribution();
  for (const key of ["_ga", "_ga_" + ga.slice(2)])
    for (const domain of ["", "; Domain=www.usinesportsclub.ch"])
      document.cookie =
        key + "=; Path=/; Max-Age=0; Secure; SameSite=Lax" + domain;
  if (active) {
    Reflect.set(window, "ga-disable-" + ga, true);
    location.reload();
  }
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

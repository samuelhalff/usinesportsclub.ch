import routes from "@/i18n/routes.json";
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
const legacyChoice = "usine-measure-v1";
// Accepting Google Analytics alone must never silently enable a new provider.
export const choice = posthog ? "usine-measure-v2" : legacyChoice;
function savedPreference(key: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (saved && Date.now() < saved.until && typeof saved.yes === "boolean")
      return saved.yes as boolean;
  } catch {}
  return null;
}
export function preference() {
  const saved = savedPreference(choice);
  if (saved !== null) return saved;
  // Respect an earlier refusal. An earlier acceptance requires a new choice.
  return posthog && savedPreference(legacyChoice) === false ? false : null;
}
type EventName =
  | "page_view"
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
  if (!enabled || !allowed() || preference() === false) return;
  const page = location.pathname;
  const meta = {
    ...campaign(),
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
  enabled = true;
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
  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + ga;
  document.head.append(script);
}
export function choose(yes: boolean) {
  try {
    const saved = JSON.stringify({ yes, until: Date.now() + 15552000000 });
    localStorage.setItem(choice, saved);
    // A rollback must also respect a refusal made in the newer version.
    if (!yes && posthog) localStorage.setItem(legacyChoice, saved);
  } catch {}
  if (yes) {
    enable();
    return;
  }
  const active = enabled;
  enabled = false;
  try {
    sessionStorage.removeItem("usine-session");
  } catch {}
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

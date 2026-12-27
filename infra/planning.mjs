import {
  feedLifetimeMs,
  classTitle,
  courseHref,
  classEvent,
  sessionId,
  sessionAnchor,
  bookingSelection,
  bookingLabel,
} from "./events.mjs";
// Rendu à la demande du planning et des extraits de cours. Aucun cookie, aucune connexion à Odoo.
import { renderRates } from "./price-sheet.mjs";
import { priceReader } from "./prices.mjs";
import { publicFeed } from "./live.mjs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
const root =
  process.env.PUBLIC_DIR ||
  (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
    ? "/site"
    : "out");
const catalog = JSON.parse(
  await readFile(root + "/schedule-catalog.json", "utf8"),
);
const routes = new Map();
for (const [lang, site] of Object.entries(catalog)) {
  routes.set("/" + lang + "/", "home");
  routes.set(site.planning, undefined);
  // The agenda renders the same three-session excerpt as the homepage.
  // Seed it in the initial response instead of inserting it after hydration.
  if (site.agenda) routes.set(site.agenda, "home");
  for (const [slug, c] of Object.entries(site.courses))
    routes.set(c.path, slug);
}
const escapeText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export function render(html, feed, now = Date.now(), slug) {
  const en = html.includes('<html lang="en-CH"');
  const site = catalog[en ? "en" : "fr"];
  const date = new Intl.DateTimeFormat(en ? "en-GB" : "fr-FR", {
    dateStyle: "full",
    timeZone: "Europe/Zurich",
  });
  const hour = new Intl.DateTimeFormat(en ? "en-GB" : "fr-CH", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Zurich",
  });
  const age = now - Date.parse(feed?.updated);
  if (!(age >= 0 && age < feedLifetimeMs) || !Array.isArray(feed.sessions))
    return html;
  const dayKey = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Zurich",
  });
  const sessions = feed.sessions.filter(
    (s) =>
      (!slug || slug === "home" || s.slug === slug) &&
      Date.parse(s.start) > now &&
      Date.parse(s.end) > Date.parse(s.start) &&
      !site.closed.includes(dayKey.format(new Date(s.start))) &&
      Object.hasOwn(site.courses, s.slug),
  );
  if (slug) sessions.splice(3);
  if (!sessions.length) return html;
  const graph = JSON.parse(
    html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1],
  )["@graph"];
  const club = graph.find((o) => o["@type"] === "HealthClub");
  const origin = new URL(club.url).origin;
  let prev = "",
    table =
      '<section class="plainWeek"><h2>' +
      (en
        ? "Upcoming classes</h2><p>Geneva time · Updated on "
        : "Les prochains cours</h2><p>Heure de Genève · Relevé du ") +
      date.format(new Date(feed.updated)) +
      (en ? " at " : " à ") +
      hour.format(new Date(feed.updated)) +
      "</p>";
  if (!slug) table += en
    ? "<p>Choose your class and confirm in the member area. For a trial, reception confirms the fee and availability.</p>"
    : "<p>Choisissez votre cours et confirmez dans l’espace membre. Pour un essai, la réception confirme le prix et la place disponible.</p>";
  const events = sessions.map((s) => {
    const d = date.format(new Date(s.start)),
      title = escapeText(classTitle(s));
    const course = site.courses[s.slug];
    const anchor = course.anchors[classTitle(s)];
    const url = courseHref(course.path, s.slug, slug, anchor);
    if (d !== prev) {
      if (prev) table += "</ul>";
      table += "<h3>" + d + "</h3><ul>";
      prev = d;
    }
    table +=
      '<li id="' + sessionAnchor(s) + '"><time datetime="' +
      new Date(s.start).toISOString() +
      '">' +
      hour.format(new Date(s.start)) +
      " – " +
      hour.format(new Date(s.end)) +
      '</time> <a href="' +
      url +
      '">' +
      title +
      "</a>" +
      (s.instructor ? " · " + escapeText(s.instructor) : "") +
      (slug === "home"
        ? ""
        : '<div class="plainActions"><a class="bookClass" href="' +
          bookingSelection(s).replaceAll("&", "&amp;") +
          '">' +
          bookingLabel(s.start, en) +
          '</a><a href="' +
          site.trial +
          "?seance=" +
          encodeURIComponent(sessionId(s)) +
          '#essai">' +
          (en ? "Trial" : "Essai") +
          "</a></div>") +
      "</li>";
    return classEvent(
      s,
      origin,
      {
        ...course,
        planning: site.planning,
        description: course.notes?.[classTitle(s)] ?? course.description,
      },
      club,
    );
  });
  const json = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": events,
  }).replaceAll("<", "\\u003c");
  return html
    .replace(
      /<div class="initialWeek"><p>[^<]+<\/p><\/div>/,
      () => '<div class="initialWeek">' + table + "</ul></section></div>",
    )
    .replace(
      "</head>",
      () =>
        '<script type="application/json" id="schedule-seed">' +
        JSON.stringify({
          updated: feed.updated,
          sessions,
          renderedAt: now,
        }).replaceAll("<", "\\u003c") +
        '</script><script id="week-data" type="application/ld+json">' +
        json +
        "</script></head>",
    );
}
export function isPlanningRoute(route) {
  return (
    routes.has(route) ||
    [
      "/planning.json",
      "/tarifs.json",
      "/fr/abonnements/",
      "/en/memberships/",
    ].includes(route)
  );
}
export async function planningHandler(decorate = (html) => html) {
  const feed = publicFeed(
    JSON.parse(await readFile(root + "/public-activities.json", "utf8")),
    JSON.parse(await readFile(root + "/public-first-names.json", "utf8")),
  );
  const prices = priceReader();
  feed().catch(() => {});
  return async (req, res) => {
    const route = req.url.split("?")[0];
    if (route === "/tarifs.json" && ["GET", "HEAD"].includes(req.method)) {
      res.setHeader("Cache-Control", "no-store");
      if (process.env.PUBLIC_MEMBERSHIP_PRICES !== "1") {
        res.writeHead(204).end();
        return;
      }
      try {
        const data = await prices();
        res
          .writeHead(200, { "Content-Type": "application/json" })
          .end(JSON.stringify(data));
      } catch {
        res.writeHead(503, { "Retry-After": "15" }).end();
      }
      return;
    }
    if (route === "/planning.json" && ["GET", "HEAD"].includes(req.method)) {
      res.setHeader("X-Planning-Version", "1");
      res.setHeader("Cache-Control", "no-store");
      try {
        const data = await feed();
        res
          .writeHead(200, {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
          })
          .end(JSON.stringify(data));
      } catch {
        res.writeHead(503, { "Retry-After": "5" }).end();
      }
      return;
    }
    if (
      ["/fr/abonnements/", "/en/memberships/"].includes(route) &&
      ["GET", "HEAD"].includes(req.method)
    ) {
      res.setHeader("Cache-Control", "no-store");
      try {
        const html = await readFile(root + route + "index.html", "utf8");
        let result = html;
        if (process.env.PUBLIC_MEMBERSHIP_PRICES === "1") {
          try {
            result = renderRates(html, await prices(), Date.now());
          } catch {
            console.warn("Catalogue non affiché");
          }
        }
        res
          .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
          .end(decorate(result, route));
      } catch {
        res.writeHead(503).end();
      }
      return;
    }
    if (!routes.has(route) || !["GET", "HEAD"].includes(req.method)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const html = await readFile(root + route + "index.html", "utf8");
      let body = html;
      try {
        body = render(
          html,
          await feed(),
          feed.currentTime(),
          routes.get(route),
        );
      } catch {
        console.error("Repli sur la page statique");
      }
      res
        .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
        .end(decorate(body, route));
    } catch {
      res.writeHead(503).end();
    }
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  createServer(await planningHandler()).listen(
    8080,
    process.env.HOST || "0.0.0.0",
  );
}

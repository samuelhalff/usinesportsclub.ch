import { renderAgenda } from "./agenda.mjs";
import {
  createHash,
  createHmac,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  existsSync,
  realpathSync,
} from "node:fs";
import { join, isAbsolute } from "node:path";

const hash = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex");
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });
const check = (ok, status = 422) => {
  if (!ok) throw Object.assign(new Error("Invalid edit"), { status });
};
const plain = (x) =>
  typeof x === "string" &&
  x.trim().length >= 4 &&
  x.length <= 480 &&
  !/[<>\p{Cc}\p{Cf}]|https?:|www\.|mailto:|\b(?:CHF|francs?)\b|\d[.]–|\d[.]-/iu.test(
    x,
  );
const validDate = (x) =>
  /^\d{4}-\d\d-\d\d$/.test(x) &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().startsWith(x);
const clock = (x) =>
  typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const instant = (x) =>
  typeof x === "string" &&
  validDate(x.slice(0, 10)) &&
  /^.{10}T\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)$/.test(x) &&
  Number.isFinite(Date.parse(x));
const html = (x) =>
  x.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const safe = (x) => JSON.stringify(x).replaceAll("<", "\\u003c");

const notice = (k) => k === "annonce" || k.startsWith("annonce/");
const slug = /^[a-z][a-z0-9-]{1,44}$/;
function fields(k, base) {
  if (k.startsWith("faq/")) return "faq";
  if (k.startsWith("article/")) return "journal/" + k.split("/")[1];
  if (/^(coach|formation)\//.test(k)) return "equipe";
  if (k === "accueil/club") return "accueil";
  if (k.startsWith("bloc/")) return k.slice(5, k.lastIndexOf("/"));
  if (k.startsWith("evenement/") || k.startsWith("agenda/")) return "agenda";
  if (k.startsWith("horaire/")) return "horaires";
  if (notice(k)) return "annonces";
  return k.slice(k.indexOf("/") + 1);
}
function change(base, current, d, now) {
  const next = structuredClone(current);
  const { cible: k, debut, fin, format } = d;
  check(typeof k === "string" && k.length <= 96);
  const hours = k.startsWith("horaire/");
  const shared = k.startsWith("agenda/") && slug.test(k.slice(7));
  const event =
    shared ||
    (k.startsWith("evenement/") &&
      Object.hasOwn(current, k) &&
      slug.test(k.slice(10)));
  check(shared || (d.diffusion === undefined && d.participation === undefined));
  const block =
    k.startsWith("bloc/") &&
    base.pages.includes(fields(k, base)) &&
    slug.test(k.slice(k.lastIndexOf("/") + 1)) &&
    k.split("/").length >= 3;
  const announcement =
    k === "annonce" || (k.startsWith("annonce/") && slug.test(k.slice(8)));
  if (d.retirer === true) {
    check(Object.hasOwn(next, k));
    delete next[k];
    return next;
  }
  check(
    Object.hasOwn(base.texts, k) || hours || event || block || announcement,
  );
  if (hours) {
    const date = k.slice(8);
    check(
      validDate(date) &&
        date >= day.format(now) &&
        !base.closed.includes(date) &&
        clock(debut) &&
        clock(fin) &&
        debut < fin,
    );
    next[k] = { debut, fin };
    return next;
  }
  const old = next[k] ?? base.texts[k];
  const fr = d.fr ?? old?.fr,
    en = d.en ?? old?.en;
  check(plain(fr) && plain(en));
  const value = { fr, en };
  if (block || event) {
    for (const field of ["titre_fr", "titre_en"]) {
      const title = d[field] ?? old?.[field];
      check(plain(title) && title.length <= 90);
      value[field] = title;
    }
  }
  if (event || announcement) {
    const start = debut ?? old?.debut,
      end = fin ?? old?.fin;
    check(
      instant(start) &&
        instant(end) &&
        Date.parse(end) > Date.parse(start) &&
        Date.parse(end) > now,
    );
    Object.assign(value, { debut: start, fin: end });
    if (event) {
      const lieu = d.lieu ?? old?.lieu;
      check(
        plain(lieu) &&
          lieu.length <= 120 &&
          Date.parse(day.format(Date.parse(end))) -
            Date.parse(day.format(Date.parse(start))) <=
            86400000,
      );
      if (shared) {
        const diffusion = d.diffusion ?? old?.diffusion;
        const participation = d.participation ?? old?.participation;
        check(["membres", "site", "site_et_app"].includes(diffusion));
        check(["membres", "tous"].includes(participation));
        check(diffusion !== "membres" || participation === "membres");
        Object.assign(value, { diffusion, participation });
      }
      value.lieu = lieu;
      value.modified = now;
    } else {
      value.format = format ?? old?.format;
      check(
        ["bandeau", "popup"].includes(value.format) &&
          Math.max(fr.length, en.length) <= 280 &&
          Date.parse(end) - Date.parse(start) <= 31 * 86400000,
      );
      value.id =
        old && Date.parse(old.fin) > now ? (old.id ?? hash(old)) : randomUUID();
    }
  }
  if (k.startsWith("article/")) {
    check(fr !== old.fr || en !== old.en);
    value.modified = day.format(now);
    value.original = hash(base.texts[k]);
  }
  next[k] = value;
  return next;
}
function validateSet(changes, now) {
  for (const [key, item] of Object.entries(changes)) {
    if (!key.startsWith("agenda/")) continue;
    const id = key.slice(7);
    check(!changes["evenement/" + id]);
    if (item.diffusion === "membres") check(!changes["annonce/" + id]);
  }
  const announcements = Object.entries(changes)
    .filter(([k, v]) => notice(k) && Date.parse(v.fin) > now)
    .sort(([, a], [, b]) => Date.parse(a.debut) - Date.parse(b.debut));
  for (let i = 1; i < announcements.length; i++)
    check(
      Date.parse(announcements[i - 1][1].fin) <=
        Date.parse(announcements[i][1].debut),
    );
  check(announcements.length <= 12);
}
function prepare(base, current, d, now) {
  const list = d.modifications ?? [d];
  check(
    Array.isArray(list) &&
      list.length >= 1 &&
      list.length <= 6 &&
      new Set(list.map((x) => x?.cible)).size === list.length,
  );
  const result = list.reduce(
    (out, item) => change(base, out, item, now),
    current,
  );
  const writes = list.filter((d) => !d.retirer);
  if (writes.some((d) => result[d.cible]?.diffusion === "membres")) {
    check(writes.every((d) => result[d.cible]?.diffusion === "membres"));
  }
  return result;
}
function differences(base, before, after) {
  const lines = [];
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const old = before[k] ?? base.texts[k] ?? null;
    const value = after[k] ?? base.texts[k] ?? null;
    if (hash(old) !== hash(value))
      lines.push(
        k +
          (k.startsWith("agenda/") && value
            ? " · " +
              {
                membres: "App privée, membres actifs uniquement",
                site: "Site public seul",
                site_et_app: "Site public et app",
              }[value.diffusion] +
              " · " +
              (value.participation === "membres"
                ? "Participation réservée aux membres"
                : "Ouvert à tous")
            : "") +
          " · " +
          JSON.stringify(old) +
          " → " +
          JSON.stringify(value),
      );
  }
  check(lines.length > 0);
  return lines;
}
// Only the changed fragments, never a public URL or the entire draft snapshot.
function changed(before, after) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (k) => hash(before[k] ?? null) !== hash(after[k] ?? null),
  );
}
function noticeData(k, a, changes, lang, now) {
  const id = k.startsWith("annonce/") ? k.slice(8) : undefined;
  const linked = id && (changes["agenda/" + id] ?? changes["evenement/" + id]);
  return {
    event: Date.parse(linked?.fin) > now ? id : undefined,
    id: a.id ?? hash(a),
    text:
      (linked?.participation === "membres"
        ? lang === "fr"
          ? "Réservé aux membres. "
          : "Members only. "
        : "") + a[lang],
    format: a.format,
    start: Date.parse(a.debut),
    end: Date.parse(a.fin),
  };
}
function preview(root, before, after, lang) {
  const en = lang === "en";
  const source = readFileSync(
    join(root, en ? "en/events/index.html" : "fr/agenda/index.html"),
    "utf8",
  );
  const css = [
    ...source.matchAll(
      /<link rel="stylesheet" href="(\/_next\/static\/css\/[\w.-]+\.css)"/g,
    ),
  ]
    .map((m) => readFileSync(join(root, m[1]), "utf8"))
    .join("\n")
    .replace(
      "url(/m.woff2)",
      () =>
        "url(data:font/woff2;base64," +
        readFileSync(join(root, "m.woff2")).toString("base64") +
        ")",
    );
  check(css.includes(".siteNews"), 503);
  let content = "",
    overlays = "";
  for (const key of changed(before, after)) {
    const v = after[key];
    if (!v) {
      content +=
        "<p>" + (en ? "Removed" : "Retrait") + " · " + html(key) + "</p>";
      continue;
    }
    if (notice(key)) {
      const popup = v.format === "popup",
        tag = popup ? "dialog" : "aside";
      const { event: linked, text: body } = noticeData(
        key,
        v,
        after,
        lang,
        Date.now(),
      );
      const date = new Intl.DateTimeFormat(en ? "en-GB" : "fr-CH", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Zurich",
      });
      content +=
        "<p>" + date.formatRange(new Date(v.debut), new Date(v.fin)) + "</p>";
      const id = "n" + overlays.length;
      content +=
        '<p><label for="' +
        id +
        '">' +
        (popup
          ? en
            ? "Bottom panel"
            : "Panneau inférieur"
          : en
            ? "Banner"
            : "Bandeau") +
        " · " +
        (en ? "Show / hide" : "Afficher / masquer") +
        "</label></p>";
      overlays +=
        '<input type="checkbox" id="' +
        id +
        '" ' +
        (overlays ? "" : "checked") +
        '><div class="layer ' +
        (popup ? "dim" : "") +
        '"><' +
        tag +
        ' class="siteNews" ' +
        (popup ? "open" : "") +
        ">" +
        (popup ? '<div class="newsGrip"></div>' : "") +
        "<div><strong>" +
        (en ? "Club notice" : "Information du club") +
        "</strong><p>" +
        html(body) +
        "</p>" +
        (linked
          ? '<label for="' +
            id +
            '" class="' +
            (popup ? "cta" : "line") +
            '">' +
            (en ? "View event" : "Voir l’événement") +
            "</label>"
          : "") +
        '</div><label class="dismiss" aria-label="' +
        (en ? "Close" : "Fermer") +
        '" for="' +
        id +
        '">×</label></' +
        tag +
        "></div>";
    } else if (/^(agenda|evenement)\//.test(key)) {
      content +=
        "<p>" +
        {
          membres: en ? "Private · app only" : "Privé · app uniquement",
          site_et_app: en ? "Website and app" : "Site et app",
          site: en ? "Website" : "Site",
        }[v.diffusion ?? "site"] +
        "</p>";
      content += renderAgenda(
        '<section data-agenda=""></section>',
        { ["evenement/" + key.split("/")[1]]: v },
        lang,
        0,
        html,
      )
        .replace(/<a\b[^>]*>/gi, "<span class='line'>")
        .replaceAll("</a>", "</span>");
    } else {
      content +=
        '<div data-club-blocks=""><article><h2>' +
        html(v["titre_" + lang] ?? key) +
        "</h2><p>" +
        html(v[lang] ?? v.debut + " – " + v.fin) +
        "</p></article></div>";
    }
  }
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'"><style>${css}
body{padding:1rem;overflow-wrap:anywhere}label{cursor:pointer}p>label{text-decoration:underline}.layer.dim{position:fixed;inset:0;background:#16130eb0;backdrop-filter:blur(4px)}input{position:absolute;width:1px;height:1px;opacity:0}input:focus-visible+.layer .dismiss,body:has(input:focus-visible) p>label{outline:2px solid currentColor}input:not(:checked)+.layer{display:none}html:not(:has(input:checked+.dim)){overflow:auto}.dismiss{display:grid;place-items:center;flex:none;width:44px;height:44px;border:1px solid var(--rule);border-radius:50%;font-size:24px;margin-left:auto}
</style></head><body>${content}${overlays}</body></html>`;
}

export function editor({ dir, secret, root, base }) {
  if (!dir || !secret) return null;
  check(
    isAbsolute(dir) &&
      /^[0-9a-f]{64}$/.test(secret) &&
      secret !== process.env.SITE_LEAD_SECRET,
  );
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  check(!realpathSync(dir).startsWith(realpathSync(root)));
  const file = join(dir, "editor.json");
  const initial = { version: hash(base), changes: {}, date: null };
  let state = existsSync(file)
    ? JSON.parse(readFileSync(file, "utf8"))
    : { versions: [initial], drafts: [] };
  const current = () => state.versions.at(-1);
  const save = (s) => {
    const tmp = file + "." + randomUUID();
    writeFileSync(tmp, JSON.stringify(s), {
      mode: 0o600,
      flag: "wx",
      flush: true,
    });
    renameSync(tmp, file);
    state = s;
  };
  const seen = new Map();
  function run({ actor, action, time, nonce, data: d }) {
    const now = Date.now();
    check(
      Number.isSafeInteger(actor) &&
        (action === "agenda_app" ? actor === 0 : actor > 0) &&
        Number.isSafeInteger(time) &&
        Math.abs(now - time) < 90000 &&
        typeof nonce === "string" &&
        d &&
        typeof d === "object",
      401,
    );
    for (const [n, t] of seen) if (t < now) seen.delete(n);
    check(!seen.has(nonce), 409);
    seen.set(nonce, time + 90000);
    if (action === "agenda_app") {
      const events = Object.entries(current().changes)
        .filter(
          ([k, v]) =>
            k.startsWith("agenda/") &&
            ["membres", "site_et_app"].includes(v.diffusion) &&
            Date.parse(v.fin) > now,
        )
        .sort(([, a], [, b]) => Date.parse(a.debut) - Date.parse(b.debut))
        .map(
          ([
            k,
            {
              titre_fr,
              titre_en,
              fr,
              en,
              debut,
              fin,
              lieu,
              diffusion,
              participation,
            },
          ]) => ({
            id: k.slice(7),
            titre_fr,
            titre_en,
            fr,
            en,
            debut,
            fin,
            lieu,
            diffusion,
            participation,
          }),
        );
      return { events };
    }
    const active = (changes) =>
      Object.fromEntries(
        Object.entries(changes).filter(([k, v]) => {
          if (k.startsWith("horaire/"))
            return !base.closed.includes(k.slice(8));
          if (k.startsWith("bloc/"))
            return base.pages.includes(fields(k, base));
          if (k.startsWith("article/"))
            return base.texts[k] && v.original === hash(base.texts[k]);
          return (
            notice(k) ||
            k.startsWith("evenement/") ||
            k.startsWith("agenda/") ||
            Object.hasOwn(base.texts, k)
          );
        }),
      );
    const cur = { ...current(), changes: active(current().changes) },
      version = hash([cur.version, base, "agenda-v1"]);
    const drafts = state.drafts.filter(
      (x) => x.expire > now && x.version === version,
    );
    const own = drafts.filter((x) => x.actor === actor);
    const compare = (changes) => ({
      titre: [...Object.keys(changes), ...Object.keys(cur.changes)].some(
        (k) =>
          k.startsWith("agenda/") &&
          hash(changes[k] ?? null) !== hash(cur.changes[k] ?? null),
      )
        ? "Publier les modifications de l’agenda du club"
        : "Publier sur le site de L’Usine",
      lignes: differences(base, cur.changes, changes),
    });
    if (action === "mes_brouillons")
      return {
        drafts: own
          .slice()
          .reverse()
          .map(({ brouillon, changes, expire }) => {
            const keys = changed(cur.changes, changes);
            const heading = keys
              .map((k) => changes[k])
              .find((x) => x?.titre_fr);
            return {
              brouillon,
              expire,
              fr: heading?.titre_fr ?? keys.join(" · "),
              en: heading?.titre_en ?? keys.join(" · "),
            };
          }),
      };
    if (action === "lire") {
      const pages = [...base.pages, "annonces", "horaires"];
      const page = d.page;
      check(!page || pages.includes(page));
      const all = { ...base.texts, ...cur.changes };
      return {
        pages,
        cles: Object.keys(all).filter((k) => !page || fields(k, base) === page),
        version,
        questions: page === "faq" ? base.questions : undefined,
        contenu: Object.fromEntries(
          Object.entries(all).filter(([k]) => fields(k, base) === page),
        ),
        fermetures: base.closed,
        regles:
          "Relire avec page pour obtenir le texte. Clés stables en minuscules et tirets. Textes fr et en de 4 à 480 caractères sans HTML, lien ni tarif. Corriger une seule langue si nécessaire. Ajouter bloc/page/slug avec titre_fr, titre_en, fr, en. Créer agenda/slug avec titres, textes, lieu, debut/fin ISO avec fuseau, fin au plus tard le lendemain à Genève. Choisir diffusion membres (app privée), site (public) ou site_et_app (public sur les deux) et participation membres ou tous. Demander si ambigu. Une fiche privée impose participation membres et un brouillon distinct des ajouts publics, sans annonce liée. Les anciennes clés evenement/ restent publiques sur le site seul. annonce/slug avec fr, en, format popup pour un panneau inférieur refermable ou bandeau pour un encart discret, et dates ISO sans chevauchement. Une annonce et un événement de même clé sont liés. Retirer aussi l’annonce liée en cas de suppression ou de passage en privé. Une question se crée avec bloc/faq/slug. Retirer avec retirer=true. Annonce limitée à 280 caractères et 31 jours. Horaires ponctuels à Genève hors fermetures. Brouillon valable 24 h.",
        historique: state.versions.map(({ version, date }) => ({
          version,
          date,
        })),
        brouillons: own.map(({ brouillon, changes }) => ({
          brouillon,
          ...compare(changes),
        })),
      };
    }
    if (action === "preparer" || action === "restaurer") {
      check(d.version === version, 409);
      const previous = state.versions.find((v) => v.version === d.restaurer);
      const changes =
        action === "restaurer"
          ? previous && active(previous.changes)
          : prepare(base, cur.changes, d, now);
      check(changes);
      if (action === "preparer") {
        for (const key of Object.keys(cur.changes)) {
          if (!key.startsWith("agenda/") || changes[key]) continue;
          const linked = changes["annonce/" + key.slice(7)];
          check(!linked || Date.parse(linked.fin) <= now);
        }
      }
      validateSet(changes, now);
      const summary = compare(changes);
      const brouillon = hash([actor, version, changes]);
      const draft = {
        actor,
        version,
        changes,
        brouillon,
        expire: now + 86400000,
      };
      save({
        ...state,
        drafts: [
          ...drafts.filter((x) => x.brouillon !== brouillon),
          draft,
        ].slice(-40),
      });
      return { brouillon, ...summary, publie: false };
    }
    const draft = own.find((x) => x.brouillon === d.brouillon);
    check(
      draft && draft.brouillon === hash([actor, version, draft.changes]),
      409,
    );
    if (action === "apercu") {
      check(["fr", "en"].includes(d.lang));
      return { html: preview(root, cur.changes, draft.changes, d.lang) };
    }
    if (action === "comparer") return compare(draft.changes);
    check(action === "publier");
    const item = {
      changes: draft.changes,
      actor,
      date: new Date(now).toISOString(),
      version: hash([draft.brouillon, nonce]),
    };
    save({
      versions: [
        state.versions[0],
        ...[...state.versions.slice(1), item].slice(-29),
      ],
      drafts: [],
    });
    return { publie: true, version: hash([item.version, base, "agenda-v1"]) };
  }
  async function handle(req, res) {
    res.setHeader("Cache-Control", "no-store");
    try {
      check(req.method === "POST", 405);
      const sig = req.headers["x-editor-signature"] ?? "";
      check(/^[a-f0-9]{64}$/.test(sig), 401);
      const chunks = [];
      let size = 0;
      for await (const c of req) {
        size += c.length;
        check(size <= 32768, 413);
        chunks.push(c);
      }
      const bytes = Buffer.concat(chunks);
      check(
        timingSafeEqual(
          Buffer.from(sig, "hex"),
          createHmac("sha256", secret).update(bytes).digest(),
        ),
        401,
      );
      const out = run(JSON.parse(bytes.toString()));
      res
        .writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(e.status ?? 503).end();
    }
  }
  return {
    handle,
    render: (text, route) => renderPublic(text, route, current().changes, base),
  };
}

export function renderPublic(text, route, changes, base) {
  // Only the public projection reaches any HTML, structured data or calendar file.
  const visible = {};
  for (const [k, v] of Object.entries(changes)) {
    if (k.startsWith("agenda/")) {
      if (["site", "site_et_app"].includes(v.diffusion))
        visible["evenement/" + k.slice(7)] = v;
    } else if (
      !k.startsWith("annonce/") ||
      changes["agenda/" + k.slice(8)]?.diffusion !== "membres"
    )
      visible[k] = v;
  }
  changes = visible;
  const lang = route.startsWith("/en/") ? "en" : "fr";
  const now = Date.now(),
    today = day.format(now);
  const hours = Object.entries(changes)
    .filter(
      ([k]) =>
        k.startsWith("horaire/") &&
        k.slice(8) >= today &&
        !base.closed.includes(k.slice(8)),
    )
    .sort(([a], [b]) => a.localeCompare(b));
  text = renderAgenda(text, changes, lang, now, html);
  const notices = Object.entries(changes)
    .filter(([k, a]) => notice(k) && Date.parse(a.fin) > now)
    .map(([k, a]) => noticeData(k, a, changes, lang, now))
    .sort((a, b) => a.start - b.start);
  if (notices.length)
    text = text.replace(
      'id="site-news"',
      () =>
        'id="site-news" data-news="' +
        encodeURIComponent(JSON.stringify(notices)) +
        '"',
    );
  if (hours.length) {
    const date = new Intl.DateTimeFormat(lang === "fr" ? "fr-CH" : "en-GB", {
      dateStyle: "long",
      timeZone: "Europe/Zurich",
    });
    const label = hours
      .map(
        ([k, v]) =>
          date.format(new Date(k.slice(8) + "T12:00Z")) +
          " · " +
          v.debut +
          "–" +
          v.fin,
      )
      .join(" / ");
    text = text.replaceAll(
      '<span data-special=""></span>',
      () =>
        '<span data-special="">' +
        (lang === "fr" ? "Horaires exceptionnels · " : "Special hours · ") +
        html(label) +
        "</span>",
    );
  }
  const id = (k) => (k.startsWith("faq/") ? base.faq[Number(k.slice(4))] : k);
  text = text.replace(
    /(<p [^>]*data-edit="([^"]+)">)[^<]*(<\/p>)/g,
    (all, open, k, end) =>
      changes[id(k)] &&
      (!k.startsWith("article/") || changes[k].original === hash(base.texts[k]))
        ? open + html(changes[id(k)][lang]) + end
        : all,
  );
  let revised;
  if (route.includes("/journal/")) {
    text = text.replace(
      /<time dateTime="[^"]+" data-revised="([^"]+)">[^<]+<\/time>/i,
      (whole, key) => {
        revised = Object.entries(changes)
          .filter(
            ([k, v]) =>
              k.startsWith("article/") &&
              base.texts[k] &&
              fields(k, base) === key &&
              v.original === hash(base.texts[k]),
          )
          .map(([, v]) => v.modified)
          .sort()
          .at(-1);
        if (!revised) return whole;
        const label = new Intl.DateTimeFormat(
          lang === "fr" ? "fr-CH" : "en-GB",
          { dateStyle: "long", timeZone: "Europe/Zurich" },
        ).format(new Date(revised + "T12:00Z"));
        return (
          '<time dateTime="' +
          revised +
          '" data-revised="' +
          key +
          '">' +
          label +
          "</time>"
        );
      },
    );
  }
  if (!revised && !hours.length && !/\/(faq|equipe|team)\/$/.test(route))
    return text;
  return text.replace(
    /(<script type="application\/ld\+json">)([^<]+)(<\/script>)/g,
    (_, start, json, end) => {
      const data = JSON.parse(json);
      for (const node of data["@graph"]) {
        if (revised && node.dateModified) node.dateModified = revised;
        if (node["@type"] === "Person") {
          const key = node["@id"].split("#").at(-1);
          const role = changes["coach/" + key],
            certificate = changes["formation/" + key];
          if (role) node.description = role[lang];
          if (certificate && node.hasCredential)
            node.hasCredential.name = certificate[lang];
        }
        if (node["@type"] === "FAQPage") {
          node.mainEntity.forEach((q, i) => {
            const answer = changes[base.faq[i]];
            if (answer) q.acceptedAnswer.text = answer[lang];
          });
          for (const [k, v] of Object.entries(changes))
            if (k.startsWith("bloc/faq/"))
              node.mainEntity.push({
                "@type": "Question",
                name: v["titre_" + lang],
                acceptedAnswer: { "@type": "Answer", text: v[lang] },
              });
        }
        if (node["@type"] === "HealthClub")
          for (const [k, v] of hours)
            node.specialOpeningHoursSpecification.push({
              "@type": "OpeningHoursSpecification",
              validFrom: k.slice(8),
              validThrough: k.slice(8),
              opens: v.debut,
              closes: v.fin,
            });
      }
      return start + safe(data) + end;
    },
  );
}

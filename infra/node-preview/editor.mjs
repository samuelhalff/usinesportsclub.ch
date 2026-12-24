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
  !/[<>\p{Cc}\p{Cf}]|https?:|www\.|mailto:|\bCHF\b/iu.test(x);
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

function change(base, current, d, now) {
  const next = structuredClone(current);
  const { cible: k, fr, en, debut, fin, format } = d;
  check(typeof k === "string");
  const hours = k.startsWith("horaire/");
  check(Object.hasOwn(base.texts, k) || k === "annonce" || hours);
  if (d.retirer) {
    check(Object.hasOwn(next, k));
    delete next[k];
  } else if (hours) {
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
  } else {
    check(plain(fr) && plain(en));
    if (k === "annonce") {
      check(
        ["bandeau", "popup"].includes(format) && instant(debut) && instant(fin),
      );
      const duration = Date.parse(fin) - Date.parse(debut);
      check(
        duration > 0 &&
          duration <= 31 * 86400000 &&
          Date.parse(fin) > now &&
          Math.max(fr.length, en.length) <= 280,
      );
      next[k] = { fr, en, format, debut, fin };
    } else {
      const old = next[k] ?? base.texts[k];
      check(old.fr !== fr && old.en !== en);
      next[k] = { fr, en };
    }
  }
  return next;
}
function differences(base, before, after) {
  const lines = [];
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const old = before[k] ?? base.texts[k] ?? null;
    const value = after[k] ?? base.texts[k] ?? null;
    if (hash(old) !== hash(value))
      lines.push(
        k + " · " + JSON.stringify(old) + " → " + JSON.stringify(value),
      );
  }
  check(lines.length > 0);
  return lines;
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
        actor > 0 &&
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
    const cur = current(),
      version = hash([cur.version, base]);
    const drafts = state.drafts.filter(
      (x) => x.expire > now && x.version === version,
    );
    const own = drafts.filter((x) => x.actor === actor);
    const compare = (changes) => ({
      titre: "Publier sur le site de L’Usine",
      lignes: differences(base, cur.changes, changes),
    });
    if (action === "lire")
      return {
        version,
        questions: base.questions,
        contenu: { ...base.texts, ...cur.changes },
        fermetures: base.closed,
        regles:
          "Textes FR et EN de 4 à 480 caractères sans HTML, lien ni tarif. Annonce limitée à 280 caractères et 31 jours. Horaires ponctuels à Genève hors fermetures. Brouillon valable 24 h.",
        historique: state.versions.map(({ version, date }) => ({
          version,
          date,
        })),
        brouillons: own.map(({ brouillon, changes }) => ({
          brouillon,
          ...compare(changes),
        })),
      };
    if (action === "preparer" || action === "restaurer") {
      check(d.version === version, 409);
      const changes =
        action === "restaurer"
          ? state.versions.find((v) => v.version === d.restaurer)?.changes
          : change(base, cur.changes, d, now);
      check(changes);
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
    if (action === "comparer") return compare(draft.changes);
    check(action === "publier");
    const item = {
      changes: draft.changes,
      actor,
      date: new Date(now).toISOString(),
      version: hash([draft.brouillon, nonce]),
    };
    save({ versions: [...state.versions, item].slice(-30), drafts: [] });
    return { publie: true, version: hash([item.version, base]) };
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
        check(size <= 8192, 413);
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
    render: (text, route) => decorate(text, route, current().changes, base),
  };
}

function decorate(text, route, changes, base) {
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
  const a = changes.annonce;
  if (a && Date.parse(a.fin) > now) {
    const info = {
      id: hash(a),
      text: a[lang],
      format: a.format,
      start: Date.parse(a.debut),
      end: Date.parse(a.fin),
    };
    text = text.replace(
      'id="site-news"',
      'id="site-news" data-news="' +
        encodeURIComponent(JSON.stringify(info)) +
        '"',
    );
  }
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
    /(<p data-edit="([^"]+)">)[^<]*(<\/p>)/g,
    (all, open, k, end) =>
      changes[id(k)] ? open + html(changes[id(k)][lang]) + end : all,
  );
  if (!hours.length && !route.endsWith("/faq/")) return text;
  return text.replace(
    /(<script type="application\/ld\+json">)([^<]+)(<\/script>)/g,
    (_, start, json, end) => {
      const data = JSON.parse(json);
      for (const node of data["@graph"]) {
        if (node["@type"] === "FAQPage")
          node.mainEntity.forEach((q, i) => {
            const answer = changes[base.faq[i]];
            if (answer) q.acceptedAnswer.text = answer[lang];
          });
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

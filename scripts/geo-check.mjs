import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "https://usine.ark-fid.ch";
const checks = [
  ["", [/Bovy-Lysberg/]],
  ["journal/apres-60-ans", [/InBody/i, /Cirque/, /\d{2}:\d{2}–\d{2}:\d{2}/]],
  ["journal/running", [/Maxime/, /U Run/, /trail/i]],
  ["journal/preparation", [/InBody/, /Swiss Olympic/i]],
  ["journal/trail", [/trail/i]],
  ["journal/sauna-hammam", [/sauna/i, /spa/i]],
  ["bien-etre/spa", [/sauna/i, /hammam|steam room/i, /07:30/, /Bovy-Lysberg/]],
  ["journal/reformer", [/Ruth/, /duo|pairs/]],
  ["journal/premier-coaching", [/Sébastien/, /Gaël/]],
  ["cours/pilates", [/Pilates Dynamique/, /Pilates Burn/]],

  ["cours/reformer", [/reformer/i, /Ruth/, /solo|privat|one.to.one/i]],
  ["le-club", [/cycling/i, /musculation|weights/i, /hammam|steam room/i]],
  ["cours/boxe", [/boxe|boxing/i, /coach/i]],
  ["planning", [/application|app/i, /espace membre|member/i]],
  ["visite", [/Bovy-Lysberg/, /022 319 60 30/, /Cirque/]],
  ["equipe", [/Sébastien/, /Gaël/, /anglais|english/i, /Cirque/]],
  ["abonnements", [/Flex/, /pressing|laundry/i, /casier|locker/i]],
  ["faq", [/Bovy-Lysberg/, /Flex/, /Reformer/, /Cirque/]],
];
for (const lang of ["fr", "en"]) {
  for (const [slug, patterns] of checks) {
    const path = link(lang, slug);
    const response = await fetch(base + path, { redirect: "manual" });
    assert.equal(response.status, 200, path);
    const raw = await response.text();
    const text = raw
      .match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1]
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");
    assert(!text.includes("{{"), path);
    if (!slug) {
      assert.match(raw.split("<main")[0], lang === "fr" ? /club de sport à taille humaine/i : /boutique gym/i);
      assert.match(text,lang==="fr"?/de la place/:/room to train/);
    }
    if (slug === "faq") {
      const graph = JSON.parse(raw.match(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/)[1])["@graph"];
      const answers = graph.find(node=>node["@type"]==="FAQPage").mainEntity;
      for (const phrase of lang==="fr"?["L’affluence varie","Le coaching individuel est facultatif"]:["a quieter time","Personal training is optional"]) {
        assert(text.includes(phrase),path + " " + phrase);
        assert(answers.some(q=>q.acceptedAnswer.text.includes(phrase)),phrase);
      }
    }
    if (!slug || slug === "le-club") {
      const club = Array.from(
        raw.matchAll(
          /<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/g,
        ),
        (m) => JSON.parse(m[1])["@graph"] ?? [],
      )
        .flat()
        .find((x) => x["@type"] === "HealthClub");
      assert.equal(club.additionalProperty.unitCode, "MTK");
      const area =
        club.additionalProperty.value
          .toLocaleString(lang === "fr" ? "fr-FR" : "en-GB")
          .replace(/\s/g, " ") + " m²";
      assert(text.includes(area), path);
      if (slug)
        assert(
          raw
            .match(/<meta name="description" content="([^"]+)"/)[1]
            .replace(/\s/g, " ")
            .includes(area),
          path,
        );
    }
    if (slug === "journal/sauna-hammam") {
      const entity = JSON.parse(
        raw.match(
          /<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/,
        )[1],
      )["@graph"].find((x) => x["@type"] === "HealthClub");
      for (const { opens, closes } of entity.containsPlace
        .openingHoursSpecification)
        assert(text.includes(opens + "–" + closes), path);
    }
    for (const re of patterns) assert(re.test(text), path + " " + re);
    console.log(lang, slug, "OK", patterns.map(x=>x.source).join(" · "));
  }
}

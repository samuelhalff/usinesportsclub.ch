import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  symlinkSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import routes from "../src/i18n/routes.json" with { type: "json" };
import { link } from "./paths.mjs";
// Only the throwaway copy may emit indexable metadata. The public export must remain blocked.
const cwd = mkdtempSync(join(tmpdir(), "usine-metadata-"));
try {
  for (const file of [
    "src",
    "scripts",
    "infra",
    "integration/app",
    "public",
    "package.json",
    "tsconfig.json",
    "next.config.ts",
  ])
    cpSync(file, join(cwd, file), {
      recursive: true,
      filter: (path) =>
        !path.startsWith("infra/private") && !path.endsWith("/node_modules"),
    });
  symlinkSync(resolve("node_modules"), join(cwd, "node_modules"), "dir");
  const config = join(cwd, "src/lib/club.ts");
  const original = readFileSync(config, "utf8");
  assert.match(original, /export const formsEnabled = false;/);
  writeFileSync(
    config,
    original.replace(
      "export const formsEnabled = false;",
      "export const formsEnabled = true;",
    ),
  );
  execFileSync("npm", ["run", "build"], {
    cwd,
    env: { ...process.env, NEXT_PUBLIC_SITE_MODE: "official" },
    stdio: ["ignore", "ignore", "inherit"],
  });
  const origin = "https://www.usinesportsclub.ch";
  const ids = new Set(["", ...Object.keys(routes)]);
  assert.equal(ids.size, Object.keys(routes).length);
  const canonicals = new Set();
  for (const id of ids)
    for (const lang of ["fr", "en"]) {
      const path = link(lang, id);
      const html = readFileSync(join(cwd, "out", path, "index.html"), "utf8");
      const links = [...html.matchAll(/<link [^>]+>/g)].map((m) =>
        m[0].toLowerCase(),
      );
      assert(!html.includes("noindex"));
      assert(
        links.some(
          (s) =>
            s.includes('rel="canonical"') &&
            s.includes('href="' + origin + path + '"'),
        ),
        path,
      );
      assert(!html.includes("usine.ark-fid.ch"), path);
      const image = html.match(
        /<meta property="og:image" content="([^"]+)"/,
      )[1];
      assert(
        image.startsWith(origin + "/share/") &&
          existsSync(join(cwd, "out", new URL(image).pathname)),
        path,
      );
      assert.equal(
        html.match(/<meta property="og:url" content="([^"]+)"/)[1],
        origin + path,
      );
      const graph = JSON.parse(
        html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1],
      )["@graph"];
      const page = graph.find((n) => n["@id"] === origin + path + "#page");
      assert(page && page.inLanguage === lang + "-CH", path);
      const entity = graph.find((n) => n["@type"] === "HealthClub");
      assert.equal(entity["@id"], origin + "/#club");
      assert.equal(page.about["@id"], entity["@id"]);
      assert(
        !entity.floorSize,
        "Conflicting floor areas must be reconciled before publication",
      );
      assert.equal(entity.openingHoursSpecification.length, 3);
      if (id === "equipe") {
        const profiles = graph.filter((n) => n["@type"] === "Person");
        assert.equal(profiles.length, 12);
        for (const person of profiles)
          assert(
            html.includes('id="' + new URL(person.url).hash.slice(1) + '"'),
          );
      }
      if (id.startsWith("journal/")) {
        const story = graph.find((n) => n["@type"] === "BlogPosting");
        assert.equal(story.author["@id"], entity["@id"]);
        assert.equal(page.mainEntity["@id"], story["@id"]);
        assert(
          story.datePublished <= story.dateModified &&
            html
              .toLowerCase()
              .includes('datetime="' + story.datePublished + '"'),
        );
        assert(
          html.includes('dateTime="' + story.dateModified + '"') ||
            html.includes('datetime="' + story.dateModified + '"'),
        );
        assert(
          existsSync(
            join(
              cwd,
              "out",
              new URL(story.about["@id"]).pathname,
              "index.html",
            ),
          ),
        );
      }
      canonicals.add(origin + path);
      for (const [locale, dest] of [
        ["fr-ch", "fr"],
        ["en-ch", "en"],
        ["x-default", "fr"],
      ])
        assert(
          links.some(
            (s) =>
              s.includes('hreflang="' + locale + '"') &&
              s.includes('href="' + origin + link(dest, id) + '"'),
          ),
          path + " " + locale,
        );
      assert(
        readFileSync(join("out", path, "index.html"), "utf8").includes(
          "noindex",
        ),
      );
    }
  assert.equal(canonicals.size, ids.size * 2);
  const isolated = join(cwd, "out");
  const parsed = JSON.parse(
    execFileSync(
      "python3",
      [
        "-c",
        'import json,xml.etree.ElementTree as ET;print(json.dumps([el.text for el in ET.parse("sitemap.xml").findall("{*}url/{*}loc")]))',
      ],
      { cwd: isolated, encoding: "utf8" },
    ),
  );
  assert.deepEqual(parsed, [...canonicals]);
  assert.match(
    readFileSync(join(isolated, "robots.txt"), "utf8"),
    /Allow: \/\nSitemap: https:\/\/www\.usinesportsclub\.ch\/sitemap\.xml/,
  );
  if (process.env.TEST_CONTACT)
    execFileSync(process.execPath, ["infra/contact/test.mjs", isolated], {
      stdio: "inherit",
    });
  if (process.env.TEST_NGINX)
    await (await import("./server-rehearsal.mjs")).testOrigin(cwd);
  if (
    process.env.RELEASE_DIR ||
    (process.env.TEST_NGINX && process.env.TEST_CONTACT)
  ) {
    assert(
      process.env.TEST_CONTACT && process.env.TEST_NGINX,
      "Release requires form and Nginx checks",
    );
    (await import("./package-site.mjs")).packageSite(
      isolated,
      process.env.RELEASE_DIR || join(cwd, "release"),
    );
  }
  assert(!existsSync("out/sitemap.xml"));
  assert.match(readFileSync("out/robots.txt", "utf8"), /Disallow: \/\s*$/);
  console.log(
    "Sitemap temporaire relu en XML, pages canoniques distinctes. Robots de lancement simulé en local. Aucun sitemap dans l’export de préversion.",
  );
  console.log(
    `Export temporaire local, ${canonicals.size} URL canoniques, ${canonicals.size * 3} liens hreflang. Préversion inchangée et ${canonicals.size} noindex vérifiés. Aucun déploiement.`,
  );
} finally {
  rmSync(cwd, { recursive: true, force: true });
}

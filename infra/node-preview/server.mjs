import { editor, renderPublic } from "./editor.mjs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import compression from "compression";
import serveStatic from "serve-static";
import manifest from "./manifest.json" with { type: "json" };

import { prospects } from "./prospects.mjs";
const contact = prospects(process.env.SITE_LEAD_SECRET);
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw Error("PORT invalide");
const root = fileURLToPath(new URL("./site/", import.meta.url));
process.env.PUBLIC_DIR = root;
process.env.PUBLIC_MEMBERSHIP_PRICES =
  manifest.official && process.env.PUBLIC_MEMBERSHIP_PRICES !== "0" ? "1" : "0";
const { isPlanningRoute, planningHandler } = await import("./planning.mjs");
const publishing =
  manifest.official &&
  editor({
    dir: process.env.SITE_EDITOR_DIR,
    secret: process.env.SITE_EDITOR_SECRET,
    root,
    base: manifest.editor,
  });
const decorate =
  publishing?.render ??
  (manifest.official && manifest.editor
    ? (text, route) => renderPublic(text, route, {}, manifest.editor)
    : undefined);
const planning = await planningHandler(decorate);
const pages = new Set(manifest.pages);
const notFound = readFileSync(root + "404.html");
const serve = serveStatic(root, {
  redirect: false,
  cacheControl: false,
  dotfiles: "deny",
  setHeaders(res, file) {
    if (file.startsWith(root + "_next/static/"))
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    else if (/\.(?:jpg|webp|avif|woff2|svg|mp4|webm)$/.test(file))
      res.setHeader("Cache-Control", "public, max-age=86400");
  },
});
const compress = compression();
const server = createServer({ requestTimeout: 15000 }, (req, res) => {
  const publicHost =
    manifest.official &&
    req.headers.host?.toLowerCase() === "www.usinesportsclub.ch";
  if (publicHost && process.env.USINE_RELEASE)
    res.setHeader("X-Usine-Release", process.env.USINE_RELEASE);
  if (!publicHost)
    res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Content-Security-Policy", manifest.csp);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  const fail = () =>
    res
      .writeHead(404, { "Content-Type": "text/html; charset=utf-8" })
      .end(notFound);
  if (publicHost && publishing && req.url === "/api/site-editor")
    return publishing.handle(req, res);
  if (publicHost && manifest.leads && req.url === "/api/contact")
    return contact(req, res).catch(() => res.destroy());
  if (!["GET", "HEAD"].includes(req.method))
    return res.writeHead(405, { Allow: "GET, HEAD" }).end();
  const [path] = req.url.split("?");
  if (path === "/robots.txt" && !publicHost) {
    res.setHeader("Content-Type", "text/plain");
    return res.end("User-agent: *\nDisallow: /\n");
  }
  if (
    publicHost &&
    ["/sitemap.xml", "/llms.txt", "/BingSiteAuth.xml"].includes(path)
  ) return serve(req, res, fail);
  const query = req.url.slice(path.length);
  if (!/^\/(?!\/)/.test(path) || path.includes("\\")) return fail();
  const redirect = (url, q = query) => {
    const [dest, anchor] = url.split("#");
    res
      .writeHead(301, { Location: dest + q + (anchor ? "#" + anchor : "") })
      .end();
  };
  if (/^\/component\/users\/login\/?$/i.test(path))
    return redirect("/fr/application/", "");
  if (/^\/images\/planning\/planning[^/]*\.pdf$/i.test(path))
    return redirect("/fr/planning/");
  if (path === "/index.php") return redirect("/fr/", "");
  if (pages.has(path + "/")) return redirect(path + "/");
  const old = path
    .toLowerCase()
    .replace(/^\/index\.php\//, "/")
    .replace(/(?:\.html)?\/?$/, "");
  const target = manifest.redirects[path] || manifest.redirects[old];
  if (target) {
    const params = new URLSearchParams(query);
    for (const key of ["Itemid", "option", "view", "layout"]) params.delete(key);
    return redirect(target, params.size ? "?" + params.toString() : "");
  }
  compress(req, res, () => {
    if (isPlanningRoute(path))
      return planning(req, res).catch(() => res.destroy());
    if (
      !pages.has(path) &&
      !/^\/(?:_next\/static\/|photos\/|share\/|films\/|[\w-]+\.(?:svg|webp|woff2)$|robots\.txt$)/.test(
        path,
      )
    )
      return fail();
    if (/%(?:2e|2f|5c)|(?:^|\/)\.\.?\//i.test(path)) return fail();
    if (publishing && pages.has(path))
      return readFile(root + path + "index.html", "utf8")
        .then((text) => {
          const output = publishing.render(text, path);
          res
            .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
            .end(output);
        })
        .catch(fail);
    serve(req, res, fail);
  });
}).listen(port, "0.0.0.0");

// Finish pending CRM submissions before switching to another release.
process.once("SIGTERM", () => server.close(() => process.exit(0)));

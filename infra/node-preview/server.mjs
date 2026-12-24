import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import compression from "compression";
import serveStatic from "serve-static";
import manifest from "./manifest.json" with { type: "json" };

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw Error("PORT requis");
const root = fileURLToPath(new URL("./site/", import.meta.url));
process.env.PUBLIC_DIR = root;
process.env.PUBLIC_MEMBERSHIP_PRICES = "0";
const { isPlanningRoute, planningHandler } = await import("./planning.mjs");
const planning = await planningHandler();
const pages = new Set(manifest.pages);
const notFound = readFileSync(root + "404.html");
const serve = serveStatic(root, {
  redirect: false,
  cacheControl: false,
  dotfiles: "deny",
});
const compress = compression();
createServer({ requestTimeout: 15000 }, (req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Content-Security-Policy", manifest.csp);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  const fail = () =>
    res
      .writeHead(404, { "Content-Type": "text/html; charset=utf-8" })
      .end(notFound);
  if (!["GET", "HEAD"].includes(req.method))
    return res.writeHead(405, { Allow: "GET, HEAD" }).end();
  const [path] = req.url.split("?");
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
  if (pages.has(path + "/")) return redirect(path + "/");
  const old = path
    .toLowerCase()
    .replace(/^\/index\.php\//, "/")
    .replace(/(?:\.html)?\/?$/, "");
  const target = manifest.redirects[path] || manifest.redirects[old];
  if (target) return redirect(target);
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
    serve(req, res, fail);
  });
}).listen(port, "0.0.0.0");

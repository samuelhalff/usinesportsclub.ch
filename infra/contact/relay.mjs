import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import nodemailer from "nodemailer";

const reception = "reception@usinesportsclub.ch";
export function contactServer(
  transport,
  sender,
  origin = "https://www.usinesportsclub.ch",
) {
  const recent = new Map();
  // The internal proxy replaces the header. No client address is logged.
  const byClient = new Map();
  let windowStart = 0,
    attempts = 0;
  return createServer({ requestTimeout: 10000 }, async (req, res) => {
    const finish = (code) =>
      res.writeHead(code, { "Cache-Control": "no-store" }).end();
    if (req.method !== "POST" || req.url !== "/api/contact") return finish(404);
    if (
      req.headers.origin !== origin ||
      req.headers["content-type"] !== "application/json"
    )
      return finish(403);
    const size = Number(req.headers["content-length"]);
    if (!Number.isInteger(size) || size <= 0 || size > 16384)
      return finish(413);
    let body;
    try {
      const buffers = [];
      for await (const chunk of req) buffers.push(chunk);
      body = JSON.parse(Buffer.concat(buffers).toString());
    } catch {
      return finish(400);
    }
    const { name, email, phone, note, summary, website } = body ?? {};
    if (
      website !== "" ||
      Object.entries({
        name: 100,
        email: 254,
        phone: 32,
        note: 1500,
        summary: 1500,
      }).some(([k, n]) => typeof body[k] !== "string" || body[k].length > n) ||
      !name.trim() ||
      !(note.trim() || summary.trim()) ||
      /[\r\n\0]/.test(name + email + phone) ||
      !/^[^\s<>,;@"\\]+@[^\s<>,;@"\\]+\.[a-z]{2,}$/i.test(email)
    )
      return finish(422);
    const now = Date.now();
    for (const [key, value] of recent)
      if (value.until <= now) recent.delete(key);
    const key = createHash("sha256")
      .update(JSON.stringify([name, email, phone, note, summary]))
      .digest("hex");
    if (!recent.has(key)) {
      if (now - windowStart >= 60000) {
        windowStart = now;
        attempts = 0;
        byClient.clear();
        setTimeout(() => {
          if (windowStart === now) byClient.clear();
        }, 60000).unref();
      }
      const client = req.headers["x-usine-client"] || req.socket.remoteAddress;
      const count = byClient.get(client) || 0;
      if (count >= 4 || attempts >= 12) return finish(429);
      byClient.set(client, count + 1);
      attempts++;
      const delivery = Promise.resolve()
        .then(() =>
          transport.sendMail({
            from: sender,
            to: reception,
            subject: "Demande depuis le site de L’Usine",
            replyTo: { address: email, name },
            text: [summary, note, name, email, phone]
              .filter(Boolean)
              .join("\n\n"),
            disableUrlAccess: true,
            disableFileAccess: true,
          }),
        )
        .then((info) => info.accepted?.includes(reception))
        .catch(() => false);
      recent.set(key, { until: now + 300000, delivery });
    }
    const ok = await recent.get(key).delivery;
    if (!ok) recent.delete(key);
    return finish(ok ? 204 : 503);
  });
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { SMTP_HOST: host, SMTP_USER: user } = process.env;
  const pass = readFileSync("/run/secrets/smtp_password", "utf8").trim();
  if (!host || !user || !pass) throw Error("Configuration SMTP incomplète");
  const smtp = nodemailer.createTransport({
    host,
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });
  contactServer(smtp, user).listen(8081);
}

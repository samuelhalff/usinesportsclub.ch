import { createHmac } from "node:crypto";

export function prospects(secret, send = fetch) {
  const clients = new Map();
  let start = 0,
    count = 0;
  return async (req, res) => {
    const end = (status) =>
      res.writeHead(status, { "Cache-Control": "no-store" }).end();
    if (!secret || !/^[a-f0-9]{64}$/.test(secret)) return end(404);
    if (req.method !== "POST") return end(405);
    if (req.headers.origin !== "https://www.usinesportsclub.ch")
      return end(403);
    if (req.headers["content-type"] !== "application/json") return end(415);
    const now = Date.now();
    if (now - start >= 60000) {
      start = now;
      clients.clear();
      count = 0;
    }
    // One upstream proxy can serve many visitors. Bound the entire relay
    // before reading the body. Never rely on client-supplied IP headers.
    if (count >= 12) return end(429);
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 24576) return end(413);
      chunks.push(chunk);
    }
    let data;
    try {
      data = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      return end(400);
    }
    // Separate callers behind the same proxy without storing their email.
    const email = typeof data?.email === "string" ? data.email.trim().toLowerCase() : "";
    const client = createHmac("sha256", secret).update("quota:" + email).digest("hex");
    const hits = clients.get(client) || 0;
    if (hits >= 4 || count >= 12) return end(429);
    count++;
    clients.set(client, hits + 1);
    if (data?.website !== "" || data.topic === "candidature") return end(422);
    delete data.website;
    const body = JSON.stringify(data);
    const time = String(Date.now());
    const signature = createHmac("sha256", secret)
      .update(time + "." + body)
      .digest("hex");
    try {
      const reply = await send(
        "https://app.usinesportsclub.ch/api/site/prospects",
        {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(22000),
          headers: {
            "content-type": "application/json",
            "x-site-time": time,
            "x-site-signature": signature,
          },
          body,
        },
      );
      return end([204, 409, 422, 429].includes(reply.status) ? reply.status : 503);
    } catch {
      return end(503);
    }
  };
}

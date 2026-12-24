import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import { prospects } from "../infra/node-preview/prospects.mjs";
const key = randomBytes(32).toString("hex");
const data = {
  id: randomUUID(),
  topic: "visite",
  locale: "fr",
  name: "Test",
  email: "test@example.org",
  phone: "",
  summary: "Visite",
  note: "Équipe",
};
let calls = 0;
const server = createServer(
  prospects(key, async (url, options) => {
    assert.equal(url, "https://app.usinesportsclub.ch/api/site/prospects");
    const { headers, body } = options;
    assert.deepEqual(JSON.parse(body), data);
    assert.equal(
      headers["x-site-signature"],
      createHmac("sha256", key)
        .update(headers["x-site-time"] + "." + body)
        .digest("hex"),
    );
    calls++;
    if (calls === 1) throw Error("timeout");
    return new Response(null, { status: calls === 2 ? 204 : 409 });
  }),
).listen(0, "127.0.0.1");
await once(server, "listening");
async function send(website = "", origin = "https://www.usinesportsclub.ch") {
  const r = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/contact",
    {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ ...data, website }),
    },
  );
  assert.equal(await r.text(), "");
  return r.status;
}
try {
  assert.equal(await send("", "https://example.org"), 403);
  assert.equal(await send("bot"), 422);
  assert.equal(await send(), 503);
  assert.equal(await send(), 204);
  assert.equal(await send(), 409);
  for (let i = 0; i < 10; i++) assert.equal(await send(), 429);
  assert.equal(calls, 3);
  data.email = "second@example.org";
  assert.equal(await send(), 409);
  assert.equal(calls, 4);
  for (let i = 0; i < 7; i++) {
    data.email = "other" + i + "@example.org";
    assert.equal(await send(), 409);
  }
  data.email = "last@example.org";
  assert.equal(await send(), 429);
  assert.equal(calls, 11);
  console.log(
    "Relais CRM simulé · origine, spam, signature, panne, reprise, conflit, quota",
  );
} finally {
  server.close();
}

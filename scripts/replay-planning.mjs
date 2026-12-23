import { readFileSync } from "node:fs";
const fixture = JSON.parse(readFileSync("/site/planning.json", "utf8"));
globalThis.fetch = async () =>
  Response.json(
    { ...fixture, updated: new Date().toISOString() },
    { headers: { date: new Date().toUTCString() } },
  );

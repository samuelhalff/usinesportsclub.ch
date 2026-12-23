import { feedLifetimeMs } from "./events.mjs";
// Fetch a fixed public URL only. Never forward cookies, request headers or member identifiers.
const endpoint = "https://app.usinesportsclub.ch/api/public/planning";
export function publicFeed(
  activities,
  names,
  request = fetch,
  clock = Date.now,
) {
  let cache,
    inflight,
    retry = 0;
  let offset = 0;
  function currentTime() {
    return clock() + offset;
  }
  async function update() {
    const r = await request(endpoint, {
      redirect: "error",
      signal: AbortSignal.timeout(4000),
      credentials: "omit",
    });
    if (!r.ok) throw Error("Planning indisponible");
    const { updated, sessions } = await r.json();
    const stamp = Date.parse(updated);
    // HTTP Date has second precision. Compare times on the app's clock, then advance locally.
    const server = Date.parse(r.headers.get("date")) + 1000;
    const reference = Number.isFinite(server) ? server : clock();
    const delta = reference - clock();
    if (Math.abs(delta) > 60000)
      console.warn("Horloge du planning décalée de plus de 60 s");
    if (
      !Number.isFinite(stamp) ||
      Math.abs(delta) > 60000 ||
      stamp > reference ||
      reference - stamp >= feedLifetimeMs ||
      !Array.isArray(sessions) ||
      sessions.length > 500
    )
      throw Error("Relevé invalide");
    const safe = [];
    for (const row of sessions) {
      const { name, instructor, start, end, slug } = row ?? {};
      if (
        typeof name !== "string" ||
        typeof start !== "string" ||
        typeof end !== "string"
      )
        continue;
      const label = name.replace(/ (30|45|60|90) min$/, "");
      if (
        !Object.hasOwn(activities, label) ||
        activities[label] !== slug ||
        /[\r\n]/.test(name) ||
        !(
          Date.parse(start) >= stamp &&
          Date.parse(start) < stamp + 8 * 86400000 &&
          Date.parse(end) > Date.parse(start) &&
          Date.parse(end) - Date.parse(start) <= 10800000
        )
      )
        continue;
      safe.push({
        name,
        slug,
        instructor: names.includes(instructor) ? instructor : null,
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString(),
      });
    }
    if (sessions.length !== safe.length) {
      console.warn(
        "Séances ignorées par le relais",
        sessions.length - safe.length,
      );
      if (!safe.length) throw Error("Aucune séance valide");
    }
    offset = delta;
    cache = { updated: new Date(stamp).toISOString(), sessions: safe };
    retry = clock() + 15000;
  }
  async function read() {
    if (clock() >= retry) {
      inflight ??= update()
        .catch(() => {
          retry = clock() + 5000;
          console.warn("Planning de l’app indisponible");
        })
        .finally(() => {
          inflight = undefined;
        });
      // Give a fast refresh priority, but never hold fresh HTML for a slow app.
      if (
        cache &&
        currentTime() - Date.parse(cache.updated) < feedLifetimeMs - 250
      ) {
        let timer;
        try {
          await Promise.race([
            inflight,
            new Promise((resolve) => {
              timer = setTimeout(resolve, 250);
            }),
          ]);
        } finally {
          clearTimeout(timer);
        }
      } else await inflight;
    }
    if (!cache || currentTime() - Date.parse(cache.updated) >= feedLifetimeMs)
      throw Error("Planning expiré");
    return {
      ...cache,
      sessions: cache.sessions.filter(
        (s) => Date.parse(s.start) > currentTime(),
      ),
    };
  }
  return Object.assign(read, { currentTime });
}

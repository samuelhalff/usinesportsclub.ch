import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "https://usine.ark-fid.ch";
const dir = "docs/revue/" + (process.argv[2] || "T49");
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"])
      for (const slug of ["", "le-club", "location"]) {
        const mobile = lang === "fr";
        const p = await b.newPage({
          viewport: mobile
            ? { width: 390, height: 844 }
            : { width: 1280, height: 840 },
          isMobile: mobile,
          colorScheme: mobile ? "dark" : "light",
        });
        p.setDefaultTimeout(7000);
        const requests = [];
        p.on("request", (r) => requests.push(r.url()));
        await p.goto(base + link(lang, slug));
        const v = p.locator("video.ambient"),
          toggle = p.locator(".motionToggle");
        await v.evaluate((e) =>
          e.scrollIntoView({ block: "center", behavior: "instant" }),
        );
        await p.waitForFunction(
          () => document.querySelector("video")?.currentTime > 0.92,
        );
        assert(
          await v.evaluate(
            (e) => e.muted && e.playsInline && e.loop && !e.paused,
          ),
        );
        assert(
          (await v.getAttribute("src")).endsWith(
            (slug === "location" ? "event" : "club") +
              (mobile ? "-small" : "-wide") +
              ".mp4",
          ),
        );
        assert.equal(await p.locator("iframe").count(), 0);
        assert(!requests.some((u) => /youtube|ytimg/.test(u)));
        if (engine === webkit)
          await p.screenshot({
            path: dir + "/" + (slug || "home") + "-" + lang + ".jpg",
          });
        await toggle.click();
        await p.waitForFunction(() => document.querySelector("video").paused);
        await toggle.click();
        await p.waitForFunction(() => !document.querySelector("video").paused);
        await p.evaluate(() =>
          window.scrollTo({
            top: document.body.scrollHeight,
            behavior: "instant",
          }),
        );
        await p.waitForFunction(() => document.querySelector("video").paused);
        await p.evaluate(() =>
          document
            .querySelector("video")
            .scrollIntoView({ behavior: "instant", block: "center" }),
        );
        await p.waitForFunction(() => !document.querySelector("video").paused);
        console.log(
          engine.name(),
          lang,
          slug || "home",
          "autoplay, pause, reprise, défilement OK",
        );
        await p.close();
      }
    for (const mode of ["reduce", "saveData", "failure"]) {
      const p = await b.newPage({
        reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
      });
      const media = [];
      p.on("request", (r) => {
        if (r.url().includes(".mp4")) media.push(r.url());
      });
      if (mode === "saveData")
        await p.addInitScript(() =>
          Object.defineProperty(navigator, "connection", {
            value: { saveData: true },
          }),
        );
      if (mode === "failure") await p.route("**/*.mp4", (r) => r.abort());
      await p.goto(base + "/fr/");
      if (mode === "failure") {
        await p.waitForSelector(".motionToggle", {
          state: "detached",
          timeout: 6500,
        });
        assert(media.length > 0);
        assert(await p.locator(".homeCover .photo").isVisible());
      } else {
        await p.waitForTimeout(450);
        assert.equal(media.length, 0);
        await p.locator(".motionToggle").click();
        await p.waitForFunction(
          () => document.querySelector("video")?.currentTime > 0.1,
        );
      }
      console.log(engine.name(), mode, "OK");
      await p.close();
    }
  } finally {
    await b.close();
  }
}

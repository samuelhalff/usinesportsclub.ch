import { chromium } from "playwright";
const base = process.env.BASE || "https://usine.ark-fid.ch";
const browser = await chromium.launch();
try {
  console.log(
    process.env.SLOW
      ? "Chromium 390 × 844, cache froid, latence simulée 100 ms, 4 Mbit/s, CPU ralenti x4, un chargement par page, laboratoire."
      : "Chromium 390 × 844, profils neufs, réseau de la machine, sans bridage. Mesures de laboratoire sur un chargement, pas de données terrain.",
  );
  for (const slug of ["", "planning/", "visite/", "cours/", "bien-etre/"]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    if (process.env.SLOW) {
      const client = await page.context().newCDPSession(page);
      await client.send("Network.enable");
      await client.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 100,
        downloadThroughput: 500000,
        uploadThroughput: 187500,
      });
      await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    await page.addInitScript(() => {
      window.shifts = 0;
      new PerformanceObserver((l) => {
        for (const event of l.getEntries())
          if (!event.hadRecentInput) window.shifts += event.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver(
        (l) => (window.lcp = l.getEntries().at(-1).startTime),
      ).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto(base + "/fr/" + slug, { waitUntil: "networkidle" });
    console.log(
      slug || "accueil",
      await page.evaluate(() => ({
        LCP_ms: Math.round(window.lcp),
        somme_decalages: +window.shifts.toFixed(3),
        Ko_transfert: Math.round(
          performance
            .getEntries()
            .reduce((acc, entry) => acc + (entry.transferSize || 0), 0) / 1024,
        ),
      })),
    );
    await page.close();
  }
} finally {
  await browser.close();
}

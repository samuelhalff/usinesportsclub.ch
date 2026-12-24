"""Track actual Google coverage of five pages daily, rotating across the sitemap."""

from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote
from xml.etree import ElementTree as ET
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
import json, os, requests
from portfolio import google_session

origin = "https://www.usinesportsclub.ch/"
folder = Path(__file__).resolve().parent
today = datetime.now(ZoneInfo("Europe/Zurich")).date()


def inspect(url):
    try:
        sc = google_session()
        r = sc.post(
            "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
            json={"inspectionUrl": url, "siteUrl": origin},
            timeout=35,
        )
        r.raise_for_status()
        result = r.json()["inspectionResult"]["indexStatusResult"]
        return dict(
            date=str(today),
            **{
                k: result.get(k)
                for k in [
                    "verdict",
                    "coverageState",
                    "lastCrawlTime",
                    "googleCanonical",
                    "robotsTxtState",
                    "indexingState",
                ]
            },
        )
    except Exception:
        return None


def update():
    s = google_session()
    url = (
        "https://www.googleapis.com/webmasters/v3/sites/"
        + quote(origin, safe="")
        + "/sitemaps/"
        + quote(origin + "sitemap.xml", safe="")
    )
    result = s.get(url, timeout=20)
    result.raise_for_status()
    sm = result.json()
    r = requests.get(origin + "sitemap.xml", timeout=15)
    r.raise_for_status()
    urls = [x.text for x in ET.fromstring(r.content).findall("{*}url/{*}loc")]
    if not urls or not all(u.startswith(origin) for u in urls):
        raise ValueError("sitemap")
    target = folder / "coverage.json"
    state = json.loads(target.read_text()) if target.exists() else {}
    pages = state.get("pages", {})
    queue = sorted(urls, key=lambda u: pages.get(u, {}).get("date", ""))
    chosen = [u for u in queue if pages.get(u, {}).get("date") != str(today)][:5]
    with ThreadPoolExecutor(max_workers=2) as pool:
        for u, row in zip(chosen, pool.map(inspect, chosen)):
            if row:
                pages[u] = row
    state = dict(sitemap=sm, pages={u: pages[u] for u in urls if u in pages})
    tmp = target.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, indent=2))
    tmp.replace(target)
    counts = [
        len(state["pages"]),
        sum(p["verdict"] == "PASS" for p in state["pages"].values()),
    ]
    return f"Le site publie {len(urls)} URL dans le sitemap de L’Usine. Nombre d’erreurs signalées par Google · {sm.get('errors', '?')}. Sur {counts[0]} pages inspectées à des dates différentes, {counts[1]} ont un verdict positif. Ce contrôle tourne par lots de cinq."


if __name__ == "__main__":
    os.umask(0o077)
    print(update())

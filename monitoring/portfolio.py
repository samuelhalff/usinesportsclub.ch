"""Run with Immich seo-suivi venv. Aggregate read-only checks, no test hits."""

from datetime import timedelta, datetime
from pathlib import Path
from urllib.parse import quote
from zoneinfo import ZoneInfo
import json, sys, requests, re
from xml.etree import ElementTree as ET

root = Path.home() / "dev/seo-suivi"
sys.path.insert(0, str(root))
from lib import google_session, PostHog
from canaux import ai_source

sites = json.loads((root / "observatoire.json").read_text())["sites"]
sites.update(
    {
        "episto.ch": dict(ga4_property="546701401", gsc="sc-domain:episto.ch"),
        "usinesportsclub.ch": dict(
            ga4_property="571502002", gsc="https://www.usinesportsclub.ch/", project=422418
        ),
    }
)
ga = google_session(["https://www.googleapis.com/auth/analytics.readonly"])
sc = google_session()
ph = PostHog()
end = datetime.now(ZoneInfo("Europe/Zurich")).date() - timedelta(days=3)
period = dict(startDate=str(end - timedelta(days=27)), endDate=str(end))


def rows(response):
    response.raise_for_status()
    d = response.json()
    if d.get("rowCount", 0) > len(d.get("rows", [])):
        raise ValueError("incomplete")
    return d.get("rows", [])


def report(pid, dim, metric):
    return {
        r["dimensionValues"][0]["value"]: int(r["metricValues"][0]["value"])
        for r in rows(
            ga.post(
                f"https://analyticsdata.googleapis.com/v1beta/properties/{pid}:runReport",
                json=dict(
                    dateRanges=[period],
                    dimensions=[dict(name=dim)],
                    metrics=[dict(name=metric)],
                    limit="10000",
                ),
                timeout=30,
            )
        )
    }


def audit(site, c):
    out = {}

    def check(k, fn):
        try:
            out[k] = fn()
        except Exception as exc:
            out[k] = {"error": type(exc).__name__}

    origin = "https://" + ("www." if site == "usinesportsclub.ch" else "") + site

    def checks():
        h = requests.get(origin + "/", timeout=12)
        rob = requests.get(origin + "/robots.txt", timeout=12)
        sm = requests.get(origin + "/sitemap.xml", timeout=15)
        return dict(
            home=h.status_code,
            https=h.url.startswith("https://"),
            noindex="noindex" in h.headers.get("X-Robots-Tag", "").lower()
            or bool(
                re.search("<meta[^>]+(?:robots|googlebot)[^>]+noindex", h.text, re.I)
            ),
            robots=rob.status_code,
            blocked=bool(
                re.search(r"(?im)^user-agent:\s*\*\s+disallow:\s*/\s*$", rob.text)
            ),
            sitemap=sm.status_code,
            entries=len(ET.fromstring(sm.content)) if sm.ok else None,
        )

    check("web", checks)

    def search():
        r = rows(
            sc.post(
                "https://www.googleapis.com/webmasters/v3/sites/"
                + quote(c["gsc"], safe="")
                + "/searchAnalytics/query",
                json=period,
                timeout=20,
            )
        )
        return (
            {k: int(r[0][k]) for k in ["clicks", "impressions"]}
            if r
            else {"status": "no_rows"}
        )

    check("gsc", search)
    pid = c["ga4_property"]
    important = {
        "generate_lead",
        "letter_dispatched",
        "checkout_started",
        "draft_entry_started",
        "qualify_lead",
        "close_convert_lead",
        "demande_envoyee",
        "page_view",
        "form_submit",
        "contact_form_start",
        "consultation_form_start",
        "demande_ouverte",
        "rappel_vu",
        "contact_channel_click",
        "cta_click",
        "contact_open",
        "contact_phone",
        "contact_email",
        "booking_open",
        "store_open",
        "membership_open",
        "directions_open",
        "trial_open",
        "visit_open",
        "enquiry_start",
        "enquiry_error",
        "sign_up",
        "purchase",
        "timetable_open",
        "app_open",
    }
    important.update(c.get("lead_events", []))
    check(
        "ga4",
        lambda: {
            k: n
            for k, n in report(pid, "eventName", "eventCount").items()
            if k in important
        },
    )

    def conversions():
        key = "letter_dispatched" if site == "episto.ch" else "generate_lead"
        metrics = ["sessions", "sessionKeyEventRate:" + key]
        response = ga.post(
            f"https://analyticsdata.googleapis.com/v1beta/properties/{pid}:runReport",
            json=dict(dateRanges=[period], metrics=[dict(name=k) for k in metrics]),
            timeout=25,
        )
        data = rows(response)
        if not data:
            return {"goal": key, "status": "empty"}
        n, rate = (r["value"] for r in data[0]["metricValues"])
        return {"goal": key, "sessions": int(n), "rate": float(rate)}

    check("conversion", conversions)

    def recent():
        return {
            r["dimensionValues"][0]["value"]: int(r["metricValues"][0]["value"])
            for r in rows(
                ga.post(
                    f"https://analyticsdata.googleapis.com/v1beta/properties/{pid}:runReport",
                    json=dict(
                        dateRanges=[dict(startDate="2daysAgo", endDate="today")],
                        metrics=[dict(name="eventCount")],
                        dimensions=[dict(name="eventName")],
                    ),
                    timeout=20,
                )
            )
            if r["dimensionValues"][0]["value"] in important
        }

    check("recent", recent)

    def referrals():
        counts = {}
        for source, n in report(pid, "sessionSource", "sessions").items():
            key = ai_source(source)
            if key:
                counts[key] = counts.get(key, 0) + n
        return counts

    check("ai_referrals", referrals)
    if c.get("project"):

        def events():
            data = ph.hogql(
                c["project"],
                f"""SELECT event,count() FROM events WHERE timestamp>=toDateTime('{period["startDate"]} 00:00:00','Europe/Zurich') AND timestamp<toDateTime('{end + timedelta(days=1)} 00:00:00','Europe/Zurich') AND event IN ('$pageview','contact_form_start','demande_ouverte','rappel_vu','generate_lead','demande_envoyee','sign_up','purchase','enquiry_start','enquiry_error','contact_email','contact_phone','trial_open','visit_open','timetable_open','directions_open','booking_open','membership_open','store_open','app_open','contact_open') GROUP BY event""",
            )
            return dict(data)

        check("posthog", events)
    return out


if __name__ == "__main__":
    data = dict(period=period, sites={k: audit(k, v) for k, v in sites.items()})
    print(json.dumps(data, ensure_ascii=False, indent=2))

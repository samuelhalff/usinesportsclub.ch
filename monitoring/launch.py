"""Submit the sitemap once, only after the public migration is observable."""

from pathlib import Path
from urllib.parse import quote, urlsplit
from xml.etree import ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
import json, os, re, sys, requests
from datetime import datetime, timezone

sys.path.insert(0, str(Path.home() / "dev/seo-suivi"))
from lib import google_session

folder = Path(__file__).resolve().parent
origin = "https://www.usinesportsclub.ch/"


def check(route, code=200):
    r = requests.get(origin + route, timeout=15, allow_redirects=False)
    if r.status_code != code or "noindex" in r.headers.get("X-Robots-Tag", "").lower():
        raise ValueError("HTTP / robots " + route)
    return r.text


def page(url):
    if (
        not url.startswith((origin + "fr/", origin + "en/"))
        or urlsplit(url).query
        or urlsplit(url).fragment
    ):
        raise ValueError("URL hors périmètre")
    html = check(url[len(origin) :])
    if 'rel="canonical" href="' + url + '"' not in html or re.search(
        r"<meta[^>]+(?:robots|googlebot)[^>]+noindex", html, re.I
    ):
        raise ValueError("canonical ou robots " + url)
    if (
        "google-site-verification" not in html
        or 'hreflang="x-default"' not in html.lower()
    ):
        raise ValueError("validation ou hreflang " + url)


def submit():
    check("", 301)
    robots = check("robots.txt")
    sm = origin + "sitemap.xml"
    if "Sitemap: " + sm not in robots or re.search(r"(?im)^disallow:\s*/\s*$", robots):
        raise ValueError("robots.txt")
    urls = [
        x.text for x in ET.fromstring(check("sitemap.xml")).findall("{*}url/{*}loc")
    ]
    if len(urls) != 84 or len(set(urls)) != 84:
        raise ValueError("sitemap")
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(page, urls))
    s = google_session(["https://www.googleapis.com/auth/webmasters"])
    base = "https://www.googleapis.com/webmasters/v3/sites/" + quote(origin, safe="")
    if s.get(base, timeout=20).json().get("permissionLevel") != "siteOwner":
        raise ValueError("propriété")
    url = base + "/sitemaps/" + quote(sm, safe="")
    result = s.get(url, timeout=20)
    if result.status_code == 404 or (
        result.ok and result.json().get("lastSubmitted", "") < "2026-12-24"
    ):
        s.put(url, timeout=20).raise_for_status()
        result = s.get(url, timeout=20)
    result.raise_for_status()
    data = result.json()
    if data.get("path") != sm or data.get("lastSubmitted", "") < "2026-12-24":
        raise ValueError("réception GSC à confirmer")
    return {
        k: data.get(k)
        for k in ["path", "lastSubmitted", "isPending", "errors", "warnings"]
    }


if __name__ == "__main__":
    os.umask(0o077)
    if (folder / "submitted.json").exists():
        sys.exit(0)
    try:
        result = submit()
        (folder / "submitted.json").write_text(json.dumps(result, indent=2))
        print(result)
    except Exception as err:
        message = str(err)[:125] if isinstance(err, ValueError) else type(err).__name__
        state = datetime.now(timezone.utc).isoformat() + " · " + message
        (folder / "pending.txt").write_text(state)
        print(state)
        sys.exit(1)

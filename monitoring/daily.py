"""Daily aggregate report. No mail, paid GEO queries or test leads."""

import json, os
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from portfolio import audit, sites, period

os.umask(0o077)
here = Path(__file__).resolve().parent
now = datetime.now(ZoneInfo("Europe/Zurich"))
dest = here / "history"
dest.mkdir(exist_ok=True)
result = {"checked": now.isoformat(), "period": period, "sites": {}}
lines = [
    f"# Suivi du {now.date()}",
    "",
    f"Du {period['startDate']} au {period['endDate']} inclus. Les événements GA4 et PostHog ne s’additionnent pas.",
    "",
    "| Site | GSC clics | Vues GA4 | Vues PostHog | Sessions IA GA4 | Points à vérifier |",
    "|---|---:|---:|---:|---:|---|",
]
for site, c in sites.items():
    row = audit(site, c)
    result["sites"][site] = row
    web = row["web"]
    issues = [k + " inaccessible" for k, v in row.items() if "error" in v]
    if "error" not in web:
        if web["home"] != 200 or not web["https"]:
            issues.append("accueil HTTPS")
        if web["blocked"] or web["noindex"] or web["robots"] != 200:
            issues.append("indexabilité")
        if not web["entries"]:
            issues.append("sitemap")
    if not row["ga4"].get("page_view") and not row["recent"].get("page_view"):
        issues.append("aucune vue GA4 confirmée")
    if c.get("project") and not row["posthog"].get("$pageview"):
        issues.append("pas de vue PostHog sur les 28 jours")
    if row["gsc"].get("status"):
        issues.append("GSC sans données")
    refs = row["ai_referrals"]

    def read(k, field):
        return row.get(k, {}).get(field, "—")

    lines.append(
        f"| {site} | {read('gsc', 'clicks')} | {read('ga4', 'page_view')} | {read('posthog', '$pageview')} | {sum(refs.values()) if 'error' not in refs else '—'} | {', '.join(issues) or '—'} |"
    )
from discovery import update

try:
    lines += ["", update()]
except Exception as error:
    lines += ["", "Couverture Google indisponible · " + type(error).__name__]
lines += ["", "## Actions et conversions observées", ""]
for site, row in result["sites"].items():
    lines += ["### " + site, ""]
    conversion = row["conversion"]
    if conversion.get("sessions"):
        lines += [
            f"- {conversion['sessions']} sessions GA4 · {conversion['rate']:.2%} avec {conversion['goal']}"
        ]
    if row["recent"].get("page_view"):
        lines += [
            f"- {row['recent']['page_view']} vues GA4 depuis avant-hier, hors période comparative (données provisoires)"
        ]
    for channel, skip in [
        ("ga4", "page_view"),
        ("posthog", "$pageview"),
        ("ai_referrals", ""),
    ]:
        if channel in row:
            items = [f"{k} ({v})" for k, v in row[channel].items() if k != skip]
            lines += [
                "- " + channel + " · " + (", ".join(items) or "aucun signal mesuré")
            ]
    lines += [""]
lines += [
    "Les référents IA identifiés ne mesurent ni les citations sans clic ni la fréquence des recommandations. Les clics téléphone, boutique, réservation et stores sont des intentions. Une demande reçue ne vaut pas un abonnement."
]
for path, body in [
    (
        dest / (str(now.date()) + ".json"),
        json.dumps(result, indent=2, ensure_ascii=False),
    ),
    (here / "dernier.md", "\n".join(lines) + "\n"),
]:
    tmp = path.with_suffix(".tmp")
    tmp.write_text(body)
    tmp.replace(path)

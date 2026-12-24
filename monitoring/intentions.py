"""Weekly Swiss query groups. One row per query, no raw terms persisted."""

from collections import Counter
from datetime import timedelta
from pathlib import Path
from urllib.parse import quote
import os, re, json, unicodedata
from portfolio import end, google_session

root = Path(__file__).resolve().parent
site = "https://www.usinesportsclub.ch/"
endpoint = (
    "https://www.googleapis.com/webmasters/v3/sites/"
    + quote(site, safe="")
    + "/searchAnalytics/query"
)
terms = {
    "Salle de sport": "salle de sport geneve",
    "Fitness": "fitness geneve",
    "Sauna": "sauna geneve",
    "Spa": "spa geneve",
    "Hammam": "hammam geneve",
    "Kobido": "massage kobido geneve",
    "Coach sportif": "coach sportif geneve",
    "Boxe": "cours de boxe geneve",
    "Danse": "cours de danse adulte geneve",
    "Cycling": "spinning geneve",
    "Reformer": "pilates reformer geneve",
    "Gym": "gym geneva",
    "Personal trainer": "personal trainer geneva",
}
niche = {
    "Ambiance": r"\b(boutique gym|boutique fitness|club boutique|taille humaine|convivial|friendly gym|petite salle)\b",
    "Affluence": r"\b(au calme|calme|tranquille|peu de monde|moins de monde|peu frequente|quiet|crowded|uncrowded|affluence|bond[ée]e?)\b",
    "Autonomie": r"\b(sans coach|sans coaching|sans pression|without a trainer|no pressure|on my own)\b",
}


def group(rows):
    result = {}
    for row in rows:
        q = (
            unicodedata.normalize("NFKD", row["keys"][0].casefold())
            .encode("ascii", "ignore")
            .decode()
        )
        if re.search("usine|opera|usinesportsclub", q):
            continue
        for label, query in {**terms, **niche}.items():
            if not (q == query if label in terms else re.search(query, q)):
                continue
            c = result.setdefault(label, Counter())
            c["impressions"] += row["impressions"]
            c["clicks"] += row["clicks"]
            c["positions"] += row["impressions"] * row["position"]
    for v in result.values():
        v["position"] = round(v.pop("positions") / v["impressions"], 1)
        v["ctr"] = round(v["clicks"] * 100 / v["impressions"], 2)
    return result


def get(s, finish):
    start = finish - timedelta(days=27)
    r = s.post(
        endpoint,
        json=dict(
            startDate=str(start),
            endDate=str(finish),
            dimensions=["query"],
            type="web",
            rowLimit=25000,
            dimensionFilterGroups=[
                dict(filters=[dict(dimension="country", expression="che")])
            ],
        ),
        timeout=35,
    )
    r.raise_for_status()
    rows = r.json().get("rows", [])
    if not rows or len(rows) >= 25000:
        raise ValueError("Période vide ou tronquée")
    return dict(start=str(start), end=str(finish), data=group(rows))


def run():
    os.umask(0o077)
    session = google_session()
    periods = [get(session, end - timedelta(days=d)) for d in (0, 28, 364)]
    lines = [
        "# L’Usine · Recherches Google en Suisse",
        "",
        "Les expressions exactes regroupent les variantes avec et sans accents. Les trois dernières lignes regroupent des formulations proches. Un tiret signifie qu’aucune ligne exploitable ne remonte. Les impressions dépendent aussi du classement du site et ne mesurent pas la demande totale du marché.",
        "",
        " | ".join(
            ["Expression ou thème"] + [p["start"] + " au " + p["end"] for p in periods]
        ),
        "---|---|---|---",
    ]
    for label in [*terms, *niche]:

        def cell(period):
            n = period["data"].get(label)
            return (
                f"{n['clicks']} / {n['impressions']} · {n['ctr']} % · pos. {n['position']}"
                if n
                else "—"
            )

        lines.append(" | ".join([terms.get(label, label)] + [cell(p) for p in periods]))
    lines += [
        "",
        "Chaque case indique les clics, les impressions, le taux de clic et la position moyenne. Comparer les mêmes jours de semaine. La migration date du 24 décembre 2026. Les 28 premiers jours entièrement postérieurs au lancement se terminent le 21 janvier 2027.",
        "",
        "Pour décider d’une réécriture, vérifier la page d’arrivée, l’évolution de sa position et les clics vers une visite ou la réception. Une question sur le calme ne justifie pas d’annoncer des créneaux vides.",
    ]
    (root / "history").mkdir(exist_ok=True)
    (root / "history" / f"intentions-{end}.json").write_text(
        json.dumps(periods, ensure_ascii=False, indent=2)
    )
    (root / "intentions.md").write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    run()

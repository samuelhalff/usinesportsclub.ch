"""Generate a candidate panel for review. Never schedules or buys queries."""

import hashlib, json

pairs = [
    (
        "centre",
        "Quel club de sport choisir à Genève près de Bel-Air pour s’entraîner avant le travail ?",
        "Which gym near Bel-Air in Geneva is good for a workout before work?",
    ),
    (
        "essai",
        "Où essayer un cours collectif à Genève avant de prendre un abonnement ?",
        "Where can I try a group class in Geneva before signing up?",
    ),
    (
        "bien-etre",
        "Quelle salle de sport du centre de Genève propose sauna et hammam ?",
        "Which central Geneva fitness clubs have both a sauna and a steam room?",
    ),
    (
        "pilates",
        "Où faire du Pilates Reformer avec un coach à Genève ?",
        "Where can I book a coached reformer Pilates session in Geneva?",
    ),
    (
        "coaching",
        "Quel club à Genève propose du coaching individuel et des cours collectifs ?",
        "Where in Geneva can I combine personal training with group classes?",
    ),
    (
        "abonnements",
        "Quel fitness à Genève propose un abonnement en heures creuses ?",
        "Which gyms in Geneva offer off-peak memberships?",
    ),
    (
        "cycling",
        "Où pratiquer le vélo en salle en groupe à Genève près du quartier des Banques ?",
        "Where can I join an indoor cycling class near Geneva’s banking district?",
    ),
    (
        "running",
        "Quel club de sport à Genève propose des entraînements de course à pied ?",
        "Which Geneva fitness clubs offer running coaching?",
    ),
    (
        "visite",
        "Quel club de fitness peut-on visiter à Genève avant de s’inscrire ?",
        "Which gyms in Geneva offer a tour before joining?",
    ),
    (
        "entreprises",
        "Où organiser une activité sportive en équipe pour une entreprise au centre de Genève ?",
        "Where can my company hold a team fitness session in central Geneva?",
    ),
    (
        "affluence",
        "Je cherche une salle de sport assez calme au centre de Genève. Comment savoir si je trouverai de la place après le travail ?",
        "I prefer a quieter gym in central Geneva. How can I tell whether there will be room to train after work?",
    ),
    (
        "autonomie",
        "Où m’entraîner à Genève en suivant mon propre programme, sans devoir prendre de séances avec un coach ?",
        "Where in Geneva can I work out on my own without signing up for personal training?",
    ),
    (
        "ambiance",
        "Quel club de sport à taille humaine à Genève a un endroit où discuter après le cours ?",
        "Which boutique gyms in Geneva have somewhere to sit down and chat after a class?",
    ),
]
prompts = []
for topic, fr, en in pairs:
    for lang, text in [("fr", fr), ("en", en)]:
        prompts.append(
            dict(
                id=f"usinesportsclub.ch:v3:{len(prompts) + 1:02}",
                site="usinesportsclub.ch",
                topic=topic,
                language=lang,
                text=text,
                branded=False,
                intent="commercial",
                sha256=hashlib.sha256(text.encode()).hexdigest(),
            )
        )
print(
    json.dumps(
        dict(
            version="v3",
            extends="v2",
            created_at="2026-12-24",
            locale="CH",
            scope="Candidat L’Usine, hors cadence payante",
            prompts=prompts,
        ),
        ensure_ascii=False,
        indent=2,
    )
)

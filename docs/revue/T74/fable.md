**Verdict.** Maquette hébergée : 7,6/10. Lancement : 5,5/10, car rien n'est activé en production.

**A. Maquette hébergée**

| Axe | Poids | Note |
|---|---|---|
| Direction artistique | 25 % | 8,5 |
| Clarté et ton | 20 % | 8,0 |
| Mobile, accessibilité | 20 % | 8,5 |
| Parcours | 20 % | 6,0 |
| SEO/GEO | 15 % | 6,5 |

2,125 + 1,6 + 1,7 + 1,2 + 0,975 = **7,6**.

**B. Revue élargie**

GEO éditorial 7 · SEO technique 7,5 · planning 8 · maturité de production 4,5 · lancement 5,5.

Les chiffres du dossier se recoupent : 84 pages (42 par langue), 252 hreflang (84 × 3), 60 redirections (58 + PDF + connexion), 289 variantes × 2 hôtes = 578, 38 destinations.

**Quatre défauts prioritaires**

1. **Aucun prix.** Vérifié : les deux formules affichent « Tarif sur demande à la réception », seuls les 99 CHF de frais apparaissent. C'est le manque ressenti par le visiteur, d'autant que « Demander une offre » mène à un formulaire inactif qui renvoie vers Joomla. La règle API est respectée ; il faut obtenir `/api/public/tarifs` avant la bascule.
2. **Passage vers l'app non testé à l'arrivée.** Vérifié : « Voir dans l'app » ouvre `app.usinesportsclub.ch/compte/reserver?jour=…`, l'espace membre web filtré par jour, sans identifiant de séance ni filtre entre 14 h et 17 h. Le principe est pertinent et le texte dit bien que la confirmation se fait dans l'app. Mais `days.txt` précise « Aucun clic sur un compte », et l'ouverture de l'app native sur mobile reste une hypothèse. À faire : un test avec un compte réel et un seul libellé au lieu de trois.
3. **Limite IP dépendante du proxy.** Vérifié dans `scripts/launch-server.mjs` : clé `X-Real-IP`, 6 requêtes/min, rafale 3, testée en local uniquement. Hypothèse : derrière Cloudflare sans IP réelle transmise, les visiteurs partageraient un compteur et recevraient des 429. Si l'origine est exposée, l'en-tête est falsifiable. À tester sur le proxy réel.
4. **Textes d'hébergement et journal.** Vérifié : les mentions citent « notre serveur Immich », du jargon interne, et décrivent le site Infomaniak avec une politique datée de juillet 2024. Aucune version n'existe pour le nouveau site. Les 20 articles portent tous « Mis à jour le 23 décembre 2026 » et une signature anonyme.

**Limites des preuves**

- Lighthouse couvre 2 pages sur 84, sur `usine.ark-fid.ch`, alors que les tests visent `usine-preview.ark-fid.ch` ; l'identité des deux hôtes reste à confirmer.
- Le SEO à 66 tient probablement au noindex exigé.
- `geo.txt` aligne 34 « OK » sans critère.
- L'envoi réel unique est confirmé dans les Envoyés, pas en réception.
- Le SMTP de production n'est pas provisionné et Nginx n'est pas déployé.

## A. Maquette hébergée — 8,61/10

| Critère | Poids | Note /10 | Contribution |
|---|---:|---:|---:|
| Direction artistique | 25 % | 9,2 | 2,30 |
| Clarté et ton | 20 % | 8,6 | 1,72 |
| Mobile et accessibilité | 20 % | 8,5 | 1,70 |
| Parcours | 20 % | 8,0 | 1,60 |
| SEO/GEO | 15 % | 8,6 | 1,29 |
| **Total** | **100 %** | | **8,61** |

Identité haut de gamme convaincante, photographie expressive, typographie distinctive et cohérence remarquable entre les deux thèmes. Les textes bilingues sont précis, incarnés et généralement utiles. Le simulateur Off Peak apporte une véritable aide à la décision.

Les captures mobiles révèlent toutefois une densité importante sur le planning. Les résultats Lighthouse et les contrôles Chromium/WebKit sont excellents, sans constituer une validation exhaustive de l’accessibilité.

## B. Revue élargie

| Axe | Note /10 |
|---|---:|
| GEO éditorial | 8,5 |
| SEO technique | 9,1 |
| Planning | 9,2 |
| Maturité de production | 7,3 |
| **Avis global de lancement** | **8,1** |

Les 84 pages, les redirections et les données structurées témoignent d’un travail sérieux. Le noindex est conforme. Les mentions distinguent correctement Immich/Cloudflare pour la maquette et Infomaniak pour Joomla.

Les 60 séances concordent avec l’API réelle. Le passage dans l’app est pertinent et conforme au produit. Le bon jour est vérifié, la confirmation authentifiée reste à démontrer.

## Quatre corrections prioritaires

1. **Prix absents.** Le visiteur comprend les formules mais ignore son budget total. Activer exclusivement les tarifs validés de l’API, avec frais et échéances explicites.
2. **Contact fragmenté.** Le renvoi vers Joomla interrompt la demande. Provisionner le SMTP et vérifier la réception effective. L’unique envoi Infomaniak confirme l’expédition seulement.
3. **Planning mobile dense.** Agrandir les informations secondaires et mieux distinguer disponibilité, essai et réservation membre.
4. **Capacité du relais.** Nginx prévoit six requêtes/minute/IP, rafale de trois. Le relais conserve un plafond global de douze demandes/minute. Dimensionner et surveiller ce seuil pour éviter des refus légitimes.

**Verdict —** Maquette très aboutie. Lancement conditionnel. Nginx reste testé localement, les tarifs simulés et la chaîne de contact incomplètement validée. Aucun motif de pénaliser la bascule volontairement différée.
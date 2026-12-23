# Vérifications finales du 24 décembre 2026

[Préversion française](https://usine.ark-fid.ch/fr/) · [English](https://usine.ark-fid.ch/en/)

Version du site 11bcce5. Le commit a12f8be renforce la répétition du déploiement en local. Il ne change pas le site.

## Preuves

- [HTML public et schémas](served.txt). 84 réponses HTTP 200. Dans le contenu principal, 62 textes identiques à l’export, 16 enrichis par le planning et six modifiés par le masquage des courriels. Tous les graphes de données structurées fixes correspondent. [Blocage de l’indexation](noindex.txt) maintenu.
- [Planning](live.txt). Les 60 séances correspondent à l’app pour les heures et les intitulés. Une lecture amont pour cent lectures simultanées sur un même relais. Le passage vers l’app a été vérifié en [français](final-fr.txt) et [anglais](final-en.txt), jusqu’au lien de réservation. Aucun compte membre utilisé.
- [Lighthouse mobile](lighthouse-t74.txt). Sur les sept pages, performances de 99 à 100, accessibilité et bonnes pratiques à 100. SEO à 66 en préversion avec noindex. Le contrôle [GEO](geo.txt) vérifie des réponses dans le HTML, sans mesure de visibilité dans les moteurs génératifs.
- [Migration](redirects.txt). Anciennes adresses contrôlées sur le site de préversion. [Répétition hors ligne](origin.txt) avec deux instances Nginx. 84 URL canoniques sans les messages de test ni noindex. 578 redirections vérifiées localement. Le proxy frontal utilise la configuration du projet avec une adresse de réseau Docker à la place de la boucle locale. Le certificat et le trafic du futur VPS restent à vérifier.
- [Contact](../T72/contact.txt). Un unique envoi antérieur via Mail Infomaniak figure dans les messages envoyés. La livraison à la réception n’est pas confirmée. Aucune nouvelle sollicitation du club pendant cette revue. Le relais SMTP a été testé avec une boîte locale, y compris refus, nouvelle tentative et limitation par IP.
- [Tarifs](https://github.com/pbm-law/usine-club-app/pull/265). La PR est en brouillon. L’API publique renvoie encore 404. La grille de neuf tarifs a été vérifiée par simulation, sans publication de montants fictifs.

## Revue indépendante

| Critère | Poids | [Codex](codex.md) | [Claude Fable 5.2](fable.md) |
|---|---:|---:|---:|
| Direction artistique | 25 % | 9,2 | 8,5 |
| Clarté et ton | 20 % | 8,6 | 8,0 |
| Mobile et accessibilité | 20 % | 8,5 | 8,5 |
| Parcours | 20 % | 8,0 | 6,0 |
| SEO et GEO | 15 % | 8,6 | 6,5 |
| **Maquette pondérée** | **100 %** | **8,61** | **7,60** |
| **Lancement, évaluation distincte** | | **8,1** | **5,5** |

Les deux relecteurs ont reçu la même grille, sans la cible ni les précédents avis. Le seuil de 8,5 chez chacun reste hors d’atteinte avec les preuves actuelles. Ne pas basculer le domaine.

## Vérifications complémentaires

- [Arrivée dans l’espace membre](arrival.txt). Hors connexion, Chromium et WebKit arrivent sur le formulaire de connexion. L’URL perd la date, la plage et la durée. Le code du compte redirige vers /connexion. Aucun compte utilisé, aucun cours réservé. Tester la reprise sur un compte de recette et sur iOS et Android, puis faire rétablir les paramètres par l’application si nécessaire.
- Le rapport de Claude a été rédigé pendant les mesures. Les sept rapports Lighthouse sont désormais complets. Seul le contrôle d’indexabilité échoue dans le rapport SEO de l’accueil. La comparaison du [deuxième hôte](alias.txt) et de l’[hôte principal](served.txt) donne les mêmes résultats sur les 84 chemins, après tri. Les [critères GEO](geo-checks.txt) sont maintenant affichés pour chaque contrôle.
- La limitation par IP fonctionne avec le proxy local. Vérifier la chaîne réelle sur le futur hébergement et le plafond global du relais avant activation. Confirmer également la notice de confidentialité, l’attribution des articles et la livraison SMTP. Les simulations ne constituent pas une autorisation de publication.

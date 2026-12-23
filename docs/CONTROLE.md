# L’Usine Genève · Réception du 23 décembre 2026

[Revue élargie SEO et GEO](revue/T63/BILAN.md) · [Tarifs et cache](revue/T64/BILAN.md) · [Migration initiale](revue/T62/BILAN.md) · [60 anciennes adresses vérifiées](migration.csv). Les mesures historiques ci-dessous restent datées de leur passe.

[Revue antérieure T46 du site et de l’API, 8,42/10](revue/T46/BILAN.md). Les résultats ci-dessous décrivent les étapes précédentes.


[Préversion publique](https://usine.ark-fid.ch/fr/) · [28 pages FR](revue/T40/PAGES.md) · [28 pages EN](revue/T40en/PAGES.md) · [8 JPG à partager](revue/T40/Usine-maquette-2026-12-23.zip) · [Notes et critiques](revue/BILAN.md) · [Contrôle des 1 097 règles](CONTROLE-IMAGE.csv)

Cette grille suit les demandes successives, y compris les changements de direction. La dernière décision sur le logo prévaut. L’évaluation porte sur une maquette bilingue avec des données limitées. Elle ne vaut pas autorisation de remplacer le site de production.

## 1. Intention, maquettes et avis

| Demande | Constat | Preuve ou suite |
|---|---|---|
| Examiner l’existant et prévoir le remplacement de l’ancien CMS | Fait pour la préparation | Joomla reste actif chez Infomaniak. [39 URL](migration.csv) à compléter avec les données de trafic et les archives |
| Comparer des clubs européens et poser l’arborescence avant le design | Fait | [Plan, décisions et parcours](PLAN.md). La Montgolfière, Third Space et 1Rebel. L’exploration américaine était facultative |
| Faire des propositions visuelles, reprendre A et B, remplacer C | Fait | [Maquettes successives](../maquettes/), jusqu’aux trois [images de la sélection](../maquettes/v6/envoi/). Les liens de revue ouvrent des JPG |
| Réutiliser le vrai logo seul et abandonner le lettrage rond | Fait | [Mot-symbole](../public/nom.svg) et [monogramme](../public/u.svg). Aucun sous-titre dans le logo, aucune référence à l’Opéra dans les 28 pages |
| Montrer des sportifs et les vrais lieux sans visuel IA | Fait pour le site | [Photos et provenance](photos.json). La capture de l’app vient du dépôt mobile. Pas de vidéo, d’import Instagram ou SharePoint dans cette version. Confirmer les droits avant production |
| Ondulations, fondu, angles adoucis, sobriété | Fait | [Guide](../DESIGN.md), [accueil mobile](revue/T40/accueil-390.jpg), [cours](revue/T40/cours1280.jpg). Filets laiton et courbes SVG |
| Demander des avis au groupe de développement | Partiel | Trois JPG transmis lors de la première consultation. Retours pris en compte sur les flèches, le fond rouge, le logo et la place de l’app. Aucun nouveau message lors de cette passe. Le sondage formel reste à faire après sélection |
| Faire intervenir Claude, dont Fable | Fait | [Diagnostic initial de Fable](revue/T19/fable-avant19.txt), puis critiques séparées sur T19, T20, T21, T22, T23, T24, T25, T26, T28, T29, T30, T31, T33, T34, T35, T36, T38, T39 et T40. [Fable 5.2](revue/T40/claude-fable-5-2.txt) et [Opus 5.6](revue/T40/claude-opus-5-6.txt) |
| Viser 8,5 à 8,7 minimum | 8,125 sur 10, objectif ouvert | [Barème historique et moyenne des trois évaluateurs](revue/BILAN.md). Aucun arrondi vers le seuil |

## 2. Design et utilisation

| Demande | Constat | Preuve ou suite |
|---|---|---|
| Couverture avec photo et logo sur tout le premier écran | Vérifié | [Dix formats sur deux moteurs](revue/T40/apparence.txt), [bureau](revue/T40/accueil-1440.jpg) et [paysage](revue/T40/accueil-844.jpg). La suite apparaît au défilement |
| Repasser chaque page, aligner les titres, les cartes et les espacements | Vérifié sur les formats mesurés | [Planches claires](revue/T40/alignements/) et [sombres](revue/T40dark/alignements/). Le test exclut les textes réservés aux lecteurs d’écran de 1 px et les menus fermés |
| Vérifier le défilement complet et les dernières lignes | Vérifié en T40 | [392 contrôles FR](revue/T40/scroll/mesures.json) et [392 EN](revue/T40en/scroll/mesures.json), [menu mobile](revue/T40/scroll/webkit-390-menu.jpg), [pied avec raccourcis](revue/T40/scroll/webkit-390-pied.jpg) et [contre-lecture Fable](revue/T27/fable.txt). Reste le test Safari physique |
| Protéger les visages et éviter les cadrages arbitraires | Vérifié sur les zones définies | [21 zones par largeur, sept largeurs, deux moteurs](revue/T40/cadrages.txt). La coupe sur le cupping détectée en T19 est corrigée. Contrôle géométrique limité au rectangle de l’image |
| Rendre les actions explicites et proches de la question | Fait | [Essai](revue/T40/essai390.jpg) et [appel à l’action](revue/T40/cours-390.png). Six boutons principaux testés. Choix du cours, téléphone et brouillon sans envoi automatique |
| Mode sombre progressif | Fait | Sélecteur dans l’en-tête, automatique par défaut, clair et sombre mémorisés. [Exemple sombre](revue/T40dark/planning390.jpg). Les photos gardent leur ambiance |
| Responsive et accessibilité | Vérifié en laboratoire | [Clair](revue/T40/audit.json), [sombre](revue/T40dark/audit.json), [états clairs](revue/T40/etats.txt), [états sombres](revue/T40/etats-sombre.txt), [clavier](revue/T40/clavier.txt) et [WebKit](revue/T40/webkit.txt). Reste le test physique iOS, Android, zoom et lecteur d’écran |
| Rapidité | Mesurée en laboratoire | [Cinq chargements mobiles simulés](revue/T40/mobile-lent.txt). Pas de mesure de terrain ni de promesse de Core Web Vitals |

## 3. Architecture, application et publication

| Demande | Constat | Preuve ou suite |
|---|---|---|
| Français et anglais | En préversion | [Sélecteur, filtres et séance conservés](revue/T40/langues.txt). Le Journal, les partenaires et les textes juridiques existent dans les deux langues. La réception doit encore relire les informations pratiques |
| React et blocs réutilisables, informations centralisées | Fait pour la maquette | Next.js statique et [planning rendu côté serveur](revue/T40/serveur.txt). [Composants](../src/components/), [registres](../src/lib/), [procédure](../README.md). Consolider encore les surcharges CSS |
| Couvrir les pages d’un club comparable | Partiel | [42 pages par langue](revue/T52/BILAN.md) avec 10 articles, 15 partenaires et les documents juridiques. Les événements et la relecture par le club restent ouverts |
| Édition par Matteo et la direction via MCP | Préparé, accès éditorial non livré | [Flux de validation](PLAN.md). [Lecture, aperçu et brouillon de FAQ](../integration/app/mcp-site-editor.ts) avec [registre simulé](revue/T40/editor.txt). Raccorder au registre réel de la direction, au stockage et à la restauration. Le connecteur de planning sert à lire les horaires |
| Consulter le dépôt de l’app et réutiliser ses données | Connecté | [Changement déployé](https://github.com/pbm-law/usine-club-app/pull/263), [comparaison app et site](revue/T40/app-site.txt), [renouvellement dans le navigateur](revue/T40/actualisation.txt), [version sans JavaScript](revue/T40/sans-js.jpg). Les dates de fermeture des formulaires restent gérées séparément |
| Montrer les cours sans doubler la réservation | Fait en lecture seule | [34 formats](revue/T40/liens.txt), [filtres et horaires](revue/T40/off-peak.txt), [test de présence et d’absence de créneau](revue/T40/reservation.txt). Plages Off Peak indicatives, droits vérifiés par l’app |
| Télécharger l’app et ouvrir le compte membre | Fait côté web | [Boutiques et espace membre](revue/T40/reservation390.jpg). QR sur grand écran. Aucun compte ni transaction sur le site. [47 séances associées à leur journée par langue et moteur](revue/T40/booking-days.txt). [Connexion testée sans compte](revue/T40/connexion.txt). La date disparaît de l’URL de connexion. Reprise après connexion et ouverture native de la séance exacte à valider |
| Préparer la prise de contact | Partiel | Visite, tarifs et Reformer sans saisie du prénom ni de l’adresse. [Brouillon](revue/T40/message390.jpg) et téléphone. [Essai](https://usine.ark-fid.ch/fr/contact/#essai) avec reprise du cours et de la date depuis chaque ligne du planning. [Comparaison des deux formules](revue/T40/tarifs-live.txt). Aucun envoi serveur ni inscription |
| Fournir un lien temporaire et choisir le serveur | Fait | Docker sur immich, tunnel Cloudflare autorisé. Pas de bascule du domaine public, de modification du dépôt de l’app ou du site Infomaniak |
| Empêcher l’indexation | Vérifié sur l’URL hébergée | En-têtes X-Robots-Tag, balises noindex, robots.txt bloquant. [Vérification](../scripts/verify-preview.mjs). L’URL est accessible sans mot de passe. [56 réponses protégées](revue/T40/noindex.txt), [répétition locale des métadonnées](revue/T40/seo.txt). Aucune soumission à Google |
| Réutiliser les acquis Image, SEO, GEO, design et qualité | Partiel | [Transposition SEO et GEO](SEO-GEO.md), [guide visuel](../DESIGN.md) et contrôle détaillé ci-dessous. Les résultats de visibilité ne peuvent pas être mesurés sur cette préversion |

## 4. Lecture du référentiel Image

Référentiel consulté sur immich, dépôt Gistéo (répertoire `justeo`), révision 7b92931, fichier docs/LECONS-CHECKLIST.md. Les 1 097 identifiants distincts sont présents une fois chacun dans le CSV. Le classement initial a été réalisé avec Opus sur les sources, puis ajusté pour les changements et contrôles des tours suivants. Un indice de code ne constitue pas un test de conformité. Le tableau ne permet pas de déduire un pourcentage de qualité ni de garantir la couverture de notes historiques absentes du référentiel.

V signifie qu’un élément concret a été observé. P signale une couverture partielle. A marque un point à vérifier, corriger ou arbitrer. L vise le lancement ou les mesures de terrain. X indique une règle étrangère au périmètre. Les usages du club priment sur les choix graphiques et les règles métier propres à Gistéo. Les actions de la grille sont des pistes à examiner, sans autorisation de changer la production.

| Famille | V | P | A | L | X | Total |
|---|---:|---:|---:|---:|---:|---:|
| DES | 16 | 42 | 26 | 3 | 10 | 97 |
| UX | 11 | 30 | 12 | 9 | 14 | 76 |
| A11Y | 6 | 19 | 2 | 4 | 0 | 31 |
| STY | 17 | 23 | 4 | 7 | 4 | 55 |
| AI | 28 | 19 | 6 | 6 | 2 | 61 |
| SEO | 17 | 20 | 1 | 26 | 6 | 70 |
| I18N | 14 | 16 | 1 | 7 | 7 | 45 |
| SC | 2 | 20 | 3 | 32 | 20 | 77 |
| GEO | 3 | 8 | 4 | 19 | 8 | 42 |
| X | 3 | 1 | 0 | 6 | 12 | 22 |
| LEG | 5 | 20 | 7 | 14 | 19 | 65 |
| FRM | 7 | 9 | 0 | 17 | 11 | 44 |
| AN | 2 | 2 | 0 | 50 | 6 | 60 |
| PERF | 4 | 21 | 9 | 5 | 2 | 41 |
| PIPE | 1 | 9 | 3 | 7 | 42 | 62 |
| SEC | 6 | 14 | 11 | 11 | 2 | 44 |
| DEP | 4 | 9 | 16 | 23 | 6 | 58 |
| CI | 1 | 33 | 20 | 14 | 4 | 72 |
| PRC | 7 | 32 | 31 | 4 | 1 | 75 |
| Total | 154 | 347 | 156 | 264 | 176 | 1097 |

## 5. Priorités de mise en ligne

| Priorité | Condition | Vérification attendue |
|---|---|---|
| Suivi du planning | Le flux de l’app est actif. Vérifier les nouvelles activités et les prénoms lors des changements du programme | [Annulation simulée, panne et reprise](revue/T40/retrait.txt). Vérifier à la prochaine modification réelle décidée par la réception |
| Avant d’annoncer une prestation | Direction et réception confirment inclusions Full Peak et Off Peak, horaires, capacité, essai et modalités des soins | Tracer la date et la source pour chaque fiche, corriger les réponses et les métadonnées ensemble |
| Avant d’ouvrir la gestion | Raccorder les droits de la direction au MCP éditorial | Un compte habilité prépare un changement, voit la différence, valide et restaure la version précédente. Un compte sans droit ne peut pas écrire |
| Avant la migration | Compléter les archives, les contenus légaux, les preuves de droits et les URL de redirection | Test d’un export de production isolé, de liens historiques et d’un retour arrière. Maintenir les protections du tunnel |
| Avant de valider les parcours | Direction, réception et membres testent la visite, le planning et l’ouverture de l’app sur leur téléphone | Vérifier notamment zoom, VoiceOver ou TalkBack, webmail, installation, connexion et sélection du cours. Aucun identifiant membre dans la préversion |
| Avant le choix des photos finales | Prévoir une séance de coaching individuel, un vrai circuit en petit groupe et un cours de danse | Vérifier le cadrage en portrait et paysage, la lisibilité des visages, l’accord des participants et les droits du photographe |

Le fonctionnement actuel de la messagerie est volontairement manuel. La préversion n’annonce aucune confirmation ni aucun délai de réponse. Le club garde le choix entre ce circuit et un traitement côté serveur. Le [test du repli Nginx](revue/T26/repli.txt) contient les erreurs DNS volontairement provoquées dans un conteneur isolé. La réponse HTTP 200 et la comparaison avec le fichier statique confirment le retour à la version de secours.

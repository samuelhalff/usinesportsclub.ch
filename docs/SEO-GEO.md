# Décisions de référencement et critères de mise en ligne

[Revue élargie SEO et GEO](revue/T63/BILAN.md) · [Tarifs et cache](revue/T64/BILAN.md) · [Migration initiale](revue/T62/BILAN.md) · [60 anciennes adresses vérifiées](migration.csv). Les mesures historiques ci-dessous restent datées de leur passe.

Référentiel consulté sur immich, dépôt justeo, révision 7b92931. Les 1 097 entrées de docs/LECONS-CHECKLIST.md rassemblent des projets de secteurs différents. Cette sélection par pertinence ne constitue pas une certification exhaustive. Sources de cadrage complémentaires : docs/lecons/learn-ark.md, learn-ga-houle.md, learn-res-ridger-episto.md, learn-seo-global.md et les conventions de src/lib. Les composants sont écrits pour Usine.

| Famille | Préversion | Condition de publication |
|---|---|---|
| SEO-01/06/12/17/24 | /fr/ et /en/, identifiant stable, réponses 404, blocage robots HTTP et HTML, données globales uniques | Vérifier la propriété GSC, exporter les entrées et liens Joomla, compléter migration.csv, servir les redirections en un saut, ne pas renvoyer tous les articles sur l’accueil |
| SEO-13/14/15/19/21/32 | Titres et descriptions distincts, contrôle des liens et du H1 | Générer sitemap et canonicals depuis les seules pages validées. Retirer les trois blocages d’indexation sur production uniquement. Vérifier directement robots, canoniques et statuts |
| SEO-49/55 et SC | Fiches par pratique, accès au parent, actions et suggestions contextuelles | Vérifier fraîcheur de l’équipe, photos, suppléments, promesses, contenus légaux et texte des cours avec la direction. Aucun prix fictif |
| I18N-12/13/14/32 | 84 pages fr-CH et en-CH, liens croisés et chemins traduits | Clés stables, traductions FR/EN réelles et relues, liens réciproques par page, x-default FR, pas de page anglaise qui répète le français |
| GEO-01/02/09/13/20/22 | Coordonnées, horaires habituels et FAQ en HTML, identifiant HealthClub stable et données JSON-LD | Enrichir la page club avec des faits vérifiés, valider les données structurées et les profils externes. Pas de note ou d’avis inventé. Justeo n’avait pas de point d’accueil, Usine en a un |
| GEO-05/06/08 | Aucune diffusion aux robots sur le tunnel | En production contrôler les règles CDN et l’accès aux sources HTML. Dériver un éventuel llms.txt du registre et tester les liens sans promettre de gain |
| GEO-27/28/32/37 | Panel initial ci-dessous | Versionner les questions dans seo-suivi, suivre mentions, URL citées, erreurs de ville ou de marque et clics qualifiés. Distinguer tests API et assistants grand public |
| PERF-07, A11Y | Rendu statique, police locale, WebP, navigation au clavier, mouvement réduit | Audit VoiceOver, contrastes et Lighthouse sur appareil. Mesurer LCP, INP et CLS au 75e percentile, objectifs internes 2 s, 150 ms et 0,05. Pas de score supposé |
| FRM, AN, SEC | Courriel et téléphone. Pas de formulaire collecteur, de pixels ni de carte tierce intégrée | Définir finalité, consentement, antispam et attribution dans Odoo. Compter demande acceptée, visite effective et adhésion séparément. Jamais de texte libre ou de coordonnées en analytique |

## Panel pilote

- Où faire du Pilates Reformer près de la place du Cirque à Genève ?
- Quel club à Genève combine cycling, musculation et hammam ?
- Où suivre un cours de boxe pour débutants à Genève ?
- Quel est le planning de L’Usine à Genève et où réserver ?
- How do I visit L’Usine in Geneva and book a class?
- Which Geneva gym offers personal coaching in English near Cirque?

## Mesure de départ

Le premier inventaire portait sur 39 URL observées depuis l’accueil et les liens internes le 23.12.2026. À recouper avec les pages de destination sur 16 mois, les liens entrants, les PDF et les variantes de domaines. Vérifier les intentions et le trafic de chaque article avant toute fusion. Aucun changement Joomla, aucune redirection permanente ni soumission de sitemap effectuée.

## Contrôles de la préversion, 23 décembre 2026

Le registre des 1 097 règles de la révision 7b92931 se trouve dans [CONTROLE-IMAGE.csv](CONTROLE-IMAGE.csv). Le statut décrit la preuve disponible pour ce club et le périmètre de la préversion. L’origine de production reste celle du site public dans les aperçus sociaux et les identifiants d’entités. Aucun lien canonique vers le tunnel.

Le test de compilation vérifie un H1 par page, les liens, des titres distincts de 60 caractères au plus, des descriptions distinctes de 130 à 155 caractères, six titres verrouillés, les images de partage et les relations entre page et club. Le contrôle après publication compare le HTML local et distant et vérifie le blocage d’indexation. Il ne prédit ni classement ni citations. Les identités publiques de l’équipe sont limitées aux prénoms. Les prix, durées, accès PMR et lignes de transport non confirmés restent hors des données structurées.

Les indications des fiches proviennent des pages du club sur le [renforcement](https://www.usinesportsclub.ch/cours-co/renforcement-musculaire), le [cardio](https://www.usinesportsclub.ch/cours-co/cardio) et la [boxe](https://www.usinesportsclub.ch/cours-co/boxe). Le planning de l’application fait foi pour les séances. Le catalogue de formats suffit à décrire une activité et ne garantit aucune disponibilité.

Pour la migration, ajouter les preuves de propriété, l’inventaire des liens entrants, les données Search Console et les résultats d’un passage sur les redirections. Les vérifications en conditions réelles, les profils de marque et la mesure des citations restent à effectuer sur la future production.

Depuis T26, l’accueil, le planning hébergé et les sept fiches collectives ajoutent à chaque requête les séances futures en HTML ordinaire lisible sans JavaScript et un graphe SportsEvent, avec un identifiant par séance commun au rendu interactif. [Vérification dans les deux moteurs](revue/T26/serveur.txt). Le fichier statique seul n’incorpore aucune date. Un déploiement ultérieur chez un autre hébergeur devra conserver le rendu serveur pour obtenir le même comportement.

## Vérification bilingue du 23 décembre

Les 28 paires utilisent des chemins localisés. Par exemple, le même identifiant de cours relie /fr/cours/force/ à /en/classes/strength/. Le contrôle préalable vérifie les identifiants, les liens FAQ, les intitulés de cours, les profils et la présence des métadonnées. L’export est ensuite vérifié pour les deux langues, y compris les liens et les ancres. Les tests de préversion comparent les pages sur Cloudflare à l’export local.

En préversion, les réponses restent en noindex et le tunnel n’est jamais déclaré canonique. L’activation de la configuration de production dans un environnement séparé doit générer une canonique propre et des liens réciproques fr-CH et en-CH avec x-default français. Avant toute ouverture, revalider les URL réelles, les droits des médias, les traductions, les fermetures exceptionnelles et les redirections Joomla. Les textes des boutons de l’application et les noms de cours correspondent aux libellés source.

Le club et le spa ont des identifiants stables. Le planning public et les extraits rattachent chaque séance à la fiche correspondante et au club. La présence d’un graphe valide ne préjuge ni des résultats enrichis ni des citations par un assistant. L’ancienneté du relevé reste une limite à corriger avec l’équipe de l’application.

## Répétition locale T39

Le [contrôle hors ligne](../scripts/seo-rehearsal.mjs) active les métadonnées de production dans un répertoire temporaire indépendant. [Résultat](revue/T40/seo.txt) pour les deux langues et x-default. La [vérification publique](revue/T40/noindex.txt) reste distincte. Les données structurées et le planning lisent les mêmes fermetures. Aucun tarif inventé pour compléter les événements. Vérifier les redirections, le sitemap de production et les URL finales avant toute ouverture.

Le test génère aussi le sitemap des 56 routes canoniques, le relit en XML et simule la directive Sitemap du fichier robots de lancement. Ces deux fichiers de travail disparaissent avec la copie temporaire. Les archives à conserver devront être ajoutées à la liste avant la migration.

Depuis T39, le planning et ses données structurées sont issus de la route publique du club. [Retrait simulé d’une séance et rétablissement](revue/T40/retrait.txt).

La production du sitemap et du robots.txt de lancement est intégrée à scripts/catalog.mjs après export. Elle nécessite un ensemble complet de pages indexables avec une canonique correcte. Les dates de dernière modification restent absentes jusqu’à disposer de dates éditoriales fiables.

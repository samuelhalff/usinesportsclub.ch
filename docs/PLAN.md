# L’Usine Genève — plan de refonte
23 décembre 2026 · Version de travail · Le site Joomla reste en production.

## Objectifs et arbitrages

Pour une première visite, faire comprendre ce qui se pratique réellement à Bovy-Lysberg, montrer les lieux puis faciliter un contact avec la réception. Pour un membre, offrir un accès direct au planning et à l’app. Mesurer séparément demandes de visite abouties, clics vers l’app et recherches de cours. Un clic sur un courriel ne vaut pas une visite. FR et EN en préversion. Relecture par le club avant lancement. Pas de grille tarifaire, d’offre d’essai gratuite ou d’horaire inventé.

## Comparaison et choix pour Genève

| Observation du 23.12 | Décision | Limite |
|---|---|---|
| [La Montgolfière](https://lamontgolfiereclub.com/) associe clubs, cours, coachs, événements et avantages membres | Relier les lieux, les personnes et la vie du club depuis chaque activité | Une seule adresse. Événements uniquement avec responsable, date et mise à jour |
| [Third Space](https://www.thirdspace.london/) sépare classes, timetable, recherche de coach et membership | Rendre le planning accessible en une action et présenter le coaching à part | Pas de sélecteur multi-clubs ni de compte parallèle |
| [1Rebel](https://www.1rebel.com/en-gb) met en avant les formats d’entraînement et la première séance | Nom du cours, déroulé, matériel, niveau et prochaine étape avant le discours de marque | Ne pas importer les promotions ou conditions britanniques |
| [L’Usine](https://www.usinesportsclub.ch/) publie des fiches, des portraits et des guides mais le planning évoque encore HeitzFit4 et Spivi | Garder les contenus utiles, vérifier les parcours de réservation avec l’équipe, orienter vers la nouvelle app | Ne jamais recopier des créneaux dans plusieurs pages |

## Plan page par page

Les chemins ci-dessous sont relatifs à /fr/. Les lots sont des priorités de validation. Les sous-pages restent accessibles depuis leur parent et les liens associés. La navigation principale reprend les cinq rubriques des maquettes. Visite et app restent accessibles depuis toutes les pages.

| Page ou famille | Séquence de contenu et action | Source et contrôle |
|---|---|---|
| Accueil | Photo boxe, signature, accès du jour, sélection des cours, lieu, bien-être, visite | Horaires généraux en attente du flux. Ne pas simuler de places |
| le-club | Studio, plateau, accueil, services, accès et horaires | Photos locales, linges, casiers, équipements à vérifier sur place |
| cours | Grille par discipline, filtres par envie, planning, aide au choix | Chaque carte a une URL et une photo, pas de filtre indexable |
| cours/cycling, boxe, danse, cardio, renforcement, yoga, pilates, reformer | Déroulé, repères pour débuter, spécificité de chaque pratique, prochaines séances, offre associée | Valider durée, prérequis, matériel et suppléments par format avant de les chiffrer |
| planning | Consultation par jour et discipline, prénom public et durée. Un accès commun à l’app, aucun parcours de réservation sur le site | En attendant le flux, accès app et réception. Afficher indisponibilité si source périmée |
| coaching | Comparer individuel, petit groupe, préparation course et bilan | Contacter la réception avec le bon motif |
| coaching/individuel, petit-groupe, running, bilan | Premier rendez-vous, objectifs, suivi, équipe associée | Aucun dossier personnel ni donnée InBody sur le site |
| equipe, equipe/[coach] | Portraits, langues, spécialités, cours associés et contact | Validation de chaque profil et autorisation avant diffusion |
| bien-etre | Sauna, hammam, repos, carte des soins | Montrer le vrai spa et les conditions d’accès |
| bien-etre/kobido, cupping | Type de séance, intervenant, demande de créneau | Pas de promesse thérapeutique. Conditions à confirmer |
| visite, contact, faq | Abonnement, première visite, questions fréquentes, carte externe, horaires exceptionnels, appel ou courriel | Validation de l’offre et du délai de réponse. Formulaire futur vers CRM |
| application | Aperçu, App Store, Google Play et espace membre | Tester le passage du navigateur à l’app sur appareils physiques |
| entreprises, location | Objectifs, format d’équipe, privatisation, demande datée | Valider capacité, espaces et conditions |
| journal, journal/[article] | Guides boxe, coaching débutant et Reformer, signature, date, sources et activité | Relecture métier et conservation des requêtes Joomla |
| evenements, evenements/[slug], partenaires | Calendrier, intervenant, réservation, archives | Publier seulement si contenu actuel et droits validés |
| mentions-legales, confidentialite, conditions | Éditeur, traitement des demandes, conditions et consentement | Conserver les documents actuels jusqu’à validation, hors sitemap |
| 404 | Recherche d’une rubrique, contact, retour | Statut HTTP 404 réel |

## Parcours à valider avant le graphisme final

1. Découverte mobile → cours → Reformer → question à la réception en trois actions. Vérifier le pouce, le retour et la lecture sans animation.
2. Membre → planning → app iPhone, app Android ou espace membre web. Le site reste en lecture seule.
3. Visiteur anglophone → même page EN via identifiant stable → visite. N’activer le sélecteur qu’avec une vraie traduction.
4. Direction → assistant existant → modification ciblée → aperçu de la différence → approbation → diffusion et annulation possible.

## Architecture

Next.js et React en export statique. Le registre TypeScript relie contenus, photos, chemins, menus et pages associées par identifiant. Rendu HTML au build. Composants pour en-tête, marque, vague, fiche, grille, contact, horaires, fil et pied. Les interactions locales doivent fonctionner au clavier. Une seule source pour adresse, téléphone, app et horaires. Images du club uniquement, police locale, pas de vidéo automatique. Définir un point focal par format. Seuls les fichiers exportés vont au serveur.

L’app reste maîtresse des réservations via Odoo. Adaptateur en lecture seule limité à libellé, début, fin, discipline et prénom public autorisé. Cache court, fuseau Europe/Zurich, extinction des données périmées et repli app. Aucun accès direct du navigateur à Odoo. Réutiliser l’autorisation de /gestion et son MCP. Opérations proposées lire, préparer, prévisualiser, valider et restaurer une révision. Autoriser les champs éditoriaux par rôle et langue. Aucun HTML libre, secret, tarif, envoi ni publication implicite. Journal auteur, version, diff, date et retour arrière. Le CMS définitif dépend du workflow validé par Matteo.

## Ordre de livraison

1. Préversion FR et EN des parcours principaux, fiches sport, navigation, visites, app, maillage, vraies erreurs 404 et audit des liens.
2. Séparer les retours sur les contenus de ceux sur la direction visuelle. Compléter horaires dynamiques, portraits et pages longues après validation par le club.
3. Migrer les articles et mentions, traduire puis comparer au trafic réel. Intégrer l’assistant et la mesure après validation des droits. 
4. Avant bascule, tester les redirections sur une copie, les formulaires, l’accessibilité, les budgets et la restauration. Le changement du domaine public est une décision séparée.

## Apparence et réception de la préversion

Trois choix dans l’en-tête, Automatique, Clair et Sombre. La préférence explicite est locale au navigateur et appliquée avant l’affichage. Les bandes photographiques restent sombres. Les critères du tour 31 comprennent la hauteur de couverture, les marges communes, les zones sensibles des portraits, l’accès à la réservation depuis les fiches et la vérification des 28 pages dans chaque thème. Voir [le guide visuel](../DESIGN.md) et [la grille de réception](CONTROLE.md).

## Décisions à confirmer au club

Les deux langues réutilisent la même fiche de discipline et les mêmes horaires. Un changement de prestation, de date ou de disponibilité doit être vérifié sur les deux parcours.

| Qui peut confirmer | Question précise | Incidence sur la maquette |
|---|---|---|
| Matteo et réception | Quelles prestations sont incluses dans chaque formule, notamment cours collectifs, spa, serviettes et casier ? | Renseigner le comparatif et la FAQ sans publier de prix non validé |
| Réception | Quels sont les horaires du club et du spa les 24 et 31 décembre et le 1er janvier ? | Compléter le calendrier, les visites et les exceptions du balisage |
| Réception | Quel accès sans marche, quel ascenseur et quelles consignes de spa peut-on indiquer ? | Préciser Accès, Bien-être et FAQ |
| Équipe de l’app | Existe-t-il un lien vérifié qui ouvre une séance précise après connexion ? Le flux public peut-il être activé et quels prénoms peut-il afficher ? | Éviter la double saisie et limiter les données transmises |
| Direction | Qui a le droit de préparer, relire, publier ou restaurer un changement par MCP ? | Définir les rôles et la validation |
| Équipe photo | Quels visuels autorisés montrent un circuit en petit groupe, Daniele en cours, Ruth au Reformer et les volumes de l’ancienne banque ? | Remplacer les répétitions en conservant les photographies du club |

## État du 23 décembre, revue T34

Les inclusions communes se lisent sous les deux formules. Sources de travail utilisées pour la relecture par la réception, [conditions du club](https://www.usinesportsclub.ch/conditions-generales), [accès au spa](https://www.usinesportsclub.ch/infos-news/blog/highlight/sauna-hammam-recuperation), [services](https://www.usinesportsclub.ch/a-propos/les-services-premium) et [parcours membre](https://github.com/pbm-law/usine-club-app/blob/2fba465fb49cfd844dca3abefeba9d8dd419f738/apps/web/src/app/%5Blocale%5D/compte/reserver/page.tsx#L79). Vérifier les exceptions contractuelles, les limites Off Peak et les prestations facturées à part avec la direction.

Les demandes de visite restent des brouillons. Le planning distingue désormais la journée membre de la demande d’essai. [Contrats proposés à l’app](../integration/app/README.md) pour les données publiques et les brouillons de FAQ. Le prochain test réel doit couvrir un membre déjà connecté et une reconnexion.

## Compléments à obtenir du club

Le dossier sportif SharePoint consulté le 23 décembre contient notamment trois tutoriels de machines datés de novembre 2021 et des inventaires de 2021 à 2023. Rien dans les répertoires consultés ne permet de confirmer une liste actuelle d’appareils ou les droits de diffusion d’une série de photos récentes. Les tutoriels ne sont pas diffusés.

Pour une page Musculation et cardio, documenter les zones actuelles, les équipements disponibles, leur usage libre ou accompagné et la façon d’obtenir une initiation. Prévoir une photo de chaque zone et de l’entrée depuis la rue. Pour Petit groupe et Danse, photographier une séance réelle. Demander à la réception les règles d’accès, l’accessibilité des quatre niveaux et le délai qu’elle peut annoncer pour les demandes d’essai. Confirmer les autorisations de diffusion pour les personnes identifiables et la capture de l’application.

## T38 · planning connecté

Le 23 décembre, [la route du planning](https://github.com/pbm-law/usine-club-app/pull/263) a été fusionnée après tests et relectures, puis déployée par le processus de l’app. Pour les cours, la préversion utilise le flux automatique. Le relevé manuel sert à la comparaison locale. La direction doit encore valider les services et le circuit de traitement des visites. La proposition de MCP éditorial reste séparée du planning.

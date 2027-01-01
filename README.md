# L’Usine Genève

[Préversion](https://usine.ark-fid.ch/fr/) · [Plan et ordre des lots](docs/PLAN.md) · [SEO et GEO](docs/SEO-GEO.md) · [Transition Joomla](docs/migration.csv) · [Intégration app](integration/app/README.md)

Node 22. npm ci puis npm run dev. Les deux langues sont disponibles sous /fr/ et /en/. Next.js génère un export React statique. Les photos WebP sont déjà présentes, leurs sources sont dans docs/photos.json. La commande node scripts/photos.mjs les régénère depuis Joomla tant que les ressources y existent. Ne pas déployer les anciennes maquettes.

- src/lib/club.ts regroupe les données de contact, horaires et URL.
- src/lib/pages.ts porte les pages et suggestions. src/lib/seo.ts assemble métadonnées et entité locale.
- src/components contient la présentation commune, les filtres et la lecture du planning. Les images historiques du club remplacent tout portrait généré.
- public/planning.json est une sortie locale temporaire ignorée par Git. À défaut de données fraîches, le site oriente directement vers la réservation et la réception. Les heures sont celles de Genève.
- La préversion relaie le planning de l’app via le serveur de rendu. Le fichier local, issu de `python3 scripts/planning.py` via MCP, sert aux simulations hors ligne. Il est exclu de la copie vers le serveur. `BASE=https://usine.ark-fid.ch node scripts/live-compare.mjs` compare l’app au site, sans BASE la référence est le relevé local.
- npm run typecheck puis npm run build puis npm test. Pour les essais navigateur, installer Chromium via npx playwright install chromium. BASE=https://usine.ark-fid.ch FRESH=1 npm test vérifie aussi les interactions avec un relevé frais. Pour les captures, servir out sur localhost:4781 puis node scripts/captures.mjs.
- sh scripts/deploy.sh publie sur immich, répertoire ~/dev/usinesportsclub-preview. Docker Compose indépendant de Cadence. Tunnel nommé, aucune exposition de port hôte, HTTPS public, aucune authentification visiteur. Pas de secret dans Git. Ne jamais envoyer de données confidentielles vers cette URL. Le certificat de zone sert uniquement à l’administration. Le connecteur ne monte que son propre fichier d’identité. Pour retirer la préversion, docker compose stop dans le répertoire distant. Conserver les documents de rollback avant la migration de production.

## Vérifications de la maquette

Après compilation, servir out sur 127.0.0.1 au port 4781. Lancer node scripts/layouts.mjs puis node scripts/journeys.mjs et node scripts/review.mjs NOM_DU_TOUR. Les tests interactifs ont besoin du relevé frais. Pour la préversion, node scripts/verify-preview.mjs contrôle les réponses HTTP, robots et les métadonnées. Voir docs/revue/BILAN.md.

Après changement du lien de l’app, exécuter node scripts/qr.mjs. Après changement d’images, exécuter node scripts/photos.mjs puis node scripts/share.mjs. Vérifier le cadrage des fichiers de partage. Les URL Open Graph et les entités ciblent le domaine de production futur. Le domaine de préversion n’est pas destiné au partage social indexable.

Pour répéter la revue, compiler, servir le dossier out sur 127.0.0.1:4781 et utiliser `sh scripts/recette.sh NOM_INEDIT` avec un relevé frais. Le script ne déploie rien. Après publication de la même compilation, lancer `node scripts/verify-preview.mjs` puis `node scripts/acceptance.mjs NOM_INEDIT` pour contrôler la préversion distante et relier les captures. Voir [la grille de réception](docs/CONTROLE.md).

Le serveur Nginx délègue /fr/, /fr/planning/ et les sept fiches de disciplines collectives au conteneur planning du réseau interne. Ce dernier lit l’export et le flux public de l’app, et renvoie la semaine ou les trois prochaines séances de la discipline dans le HTML initial et les données structurées. Une erreur de lecture ou un relevé périmé renvoie à la page statique. Nginx a un repli sur le même fichier si le conteneur est absent. Aucun port supplémentaire n’est exposé. L’export seul suffit au navigateur avec JavaScript.

Le test `node scripts/server-planning.mjs` utilise l’export local et simule l’expiration. En définissant BASE sur la préversion, il contrôle le HTML effectivement reçu en ligne. Les tests d’interaction avec des séances nécessitent un relevé frais.

## Travailler en français et en anglais

Comme dans Gistéo sur Image, le layout Next.js `[locale]` fixe la langue à la génération et un contrôle de cohérence précède la compilation. Le registre `src/i18n/routes.json` relie les identifiants français aux chemins anglais. Le sélecteur utilise ces identifiants et conserve les paramètres et l’ancre lors du clic. Ne pas utiliser un titre traduit comme identifiant de fiche ou de filtre.

- Décrire une page dans `src/lib/pages.ts`. Garder les photos, le classement et les liens à cet endroit. Ajouter sa rédaction anglaise dans `src/i18n/pages.en.ts` et ses métadonnées dans `src/i18n/seo.en.ts`. Le guide anglais reprend les identifiants des coachs et des formats du guide français.
- Écrire les deux libellés d’interface ensemble avec `t(fr, en)`. Le compilateur vérifie la signature. Le générateur local `scripts/localize.mjs` rattache les mêmes composants aux imports anglais avant Next. Le dossier `src/generated` est jetable et exclu de Git. Un nouveau composant partagé doit vivre dans `src/components`. Ajouter les modules dépendants de la langue au générateur si nécessaire.
- Les coordonnées, les horaires et fermetures sont définis dans `src/lib/club.ts`. Les règles Off Peak et les semaines de visite sont partagées. La date de Genève est évaluée côté client pour le formulaire. L’option « Cette semaine » commence dès le lendemain. Une demande reste un brouillon à envoyer.
- Le serveur et React utilisent `infra/events.mjs` pour les événements. Après compilation, `scripts/catalog.mjs` extrait les informations publiques de l’export et génère les redirections de préversion. Le serveur relit ce catalogue au démarrage et recharge le fichier des séances à chaque requête. La commande de déploiement redémarre ce service.
- Lancer `npm run typecheck && npm run build && npm test` avec Node 22.23 ou compatible. Les tests de navigateur ont besoin d’un relevé frais. Utiliser `node scripts/languages.mjs` pour les changements de langue. Lancer `scripts/server-planning.mjs`, `scripts/review.mjs` et `scripts/scroll-ends.mjs` avec un dossier de revue distinct par langue et `SITE_LANG=en` pour la seconde passe. En préversion, contrôler les 84 réponses avec `node scripts/verify-preview.mjs`.

## Contrôles complémentaires de la préversion

- Après compilation, `node scripts/seo-rehearsal.mjs` reconstruit dans une copie temporaire, contrôle les 84 canoniques et les 252 correspondances de langue, puis efface la copie. L’export déployable garde son noindex.
- `BASE=https://usine.ark-fid.ch node scripts/booking-days.mjs` contrôle les dates de Genève, les liens d’essai et les dimensions sans ouvrir de compte.
- `npm test` couvre aussi les fermetures, le changement d’heure et le contrat des trois outils éditoriaux proposés. Voir [l’intégration](integration/app/README.md) pour les limites et les données à actualiser.

## Contrôle de la connexion à l’app

- `node scripts/live-browser.mjs` ouvre la préversion avec Chromium, sélectionne un filtre et vérifie un changement d’horodatage sans rechargement.
- `node scripts/live-removal.mjs` intercepte les lectures de la page dans le navigateur du test. Il retire une séance localement, simule une panne puis rétablit la réponse. Aucune séance réelle n’est modifiée.
- `node scripts/anonymous-handoff.mjs` suit le lien du jour depuis un profil anonyme. Aucun compte utilisé. L’app redirige vers la connexion et ne conserve pas le jour dans son URL.
- `BASE=https://usine.ark-fid.ch node scripts/next-day.mjs` teste la visibilité de la réservation et le choix du téléphone pour demain. Utiliser la même variable avec `node scripts/compare-rates.mjs` pour les tarifs.
- Le serveur de rendu est sur deux réseaux Docker. Il peut joindre l’URL fixe du planning public depuis le réseau sortant. Aucun accès direct à Odoo, jeton membre ou clé d’API dans ce service. La préversion n’a pas de tâche Claude récurrente.

### Recette avant mise en ligne

- La préversion garde les champs de démonstration derrière « Tester le futur formulaire ». Le lien principal mène au site actuel. Le build de lancement remplace les deux par la saisie directe.
- Installer les dépendances du relais avec `npm ci --prefix infra/contact --ignore-scripts`. Après le build et l’installation des navigateurs Playwright, lancer `TEST_CONTACT=1 TEST_NGINX=1 node scripts/seo-rehearsal.mjs`. Le test route les requêtes vers un SMTP local. Le test Nginx vérifie la configuration séparément.
- En production uniquement, utiliser le service contact du lot décrit dans infra/production.yml. Configurer SMTP_HOST et SMTP_USER (expéditeur autorisé), monter le secret smtp_password en lecture seule. Tester la remise à la réception avec son accord avant de changer le DNS. Contrôler les 429 et 503 sans journaliser les demandes.
- Lancer `node scripts/live-proof.mjs` pour comparer l’app et la préversion. Une différence pendant la mise à jour demande un second relevé après expiration du cache. Les tests de CI restent indépendants du service réel.
- Construire hors du VPS. Conserver l’image précédente, le routage et les anciennes valeurs DNS A et AAAA pour revenir en arrière. Garder l’app et les services mail inchangés. Surveiller la fraîcheur du planning, les erreurs de contact, la mémoire disponible, le swap et les redémarrages. Le serveur de préversion reste bloqué aux moteurs.

### Clé PostHog du build officiel

- La variable de dépôt GitHub `NEXT_PUBLIC_USINE_POSTHOG_KEY` (publique, pas un secret) est intégrée à la compilation et ouvre la CSP au conditionnement. Utiliser ce nom exact et la même valeur aux deux étapes.
- Hors PR, la CI refuse le build officiel si la clé est absente ou invalide. Les opérations check_access et rollback ne compilent rien et ne sont pas concernées.
- Une PR utilise une clé fictive `phc_testonly…`. Les tests interceptent les requêtes et l’archive n’est pas conservée.
- En local, le build officiel sans clé reste possible : PostHog est alors éteint. `scripts/seo-rehearsal.mjs` est dans ce cas en CI. Pour un dossier destiné à la publication (RELEASE_DIR), définir la variable. Ne jamais publier un build fait avec la clé fictive.
- Contrôles et limites de la mesure : [pilote d’acquisition](docs/PILOTE-ACQUISITION.md).

### Hébergement retenu pour la préparation

VPS Infomaniak dédié à la vitrine, indépendant de l’application. Aucun achat ni changement DNS automatique. Les essais Docker hors réseau et le contexte du VPS existant figurent dans [le dossier hébergement](docs/revue/T68/HEBERGEMENT.md).

1. Construire en CI hors serveur avec Node 22. Exécuter les contrôles du workflow, puis générer un dossier neuf hors dépôt avec `TEST_CONTACT=1 TEST_NGINX=1 RELEASE_DIR=/chemin/absolu/neuf node scripts/seo-rehearsal.mjs`. Ce dossier est indexable. Ne jamais le copier sur la préversion. Le build normal reste bloqué aux moteurs.
2. Construire séparément l’image de messagerie avec le Dockerfile de `infra/contact`. Transférer uniquement le dossier généré et l’image identifiée par son empreinte. Renseigner CONTACT_IMAGE, SMTP_HOST, SMTP_USER et SMTP_PASSWORD_FILE hors du dépôt. Le secret doit être lisible par l’utilisateur node du conteneur. Le catalogue reste désactivé par défaut.
3. Le fichier Compose du dossier utilise Nginx sur la boucle locale du VPS. Placer devant lui le proxy TLS de l’hôte selon `infra/edge.example.conf`. Il doit écraser X-Real-IP, seule source admise pour la limite par visiteur. Refuser les noms d’hôte inconnus. Ne pas rendre le port de l’origine public. Ne pas interposer de proxy supplémentaire sans revoir cette chaîne.
4. Sur la recette isolée, vérifier les deux langues, l’envoi et l’arrivée en boîte, les réponses 429, le bilan du planning, le domaine canonique et les redirections. Vérifier les prix publics avec l’app et la direction avant toute activation. Le repli retire les montants en cas d’ambiguïté ou de catalogue périmé.
5. Conserver la zone DNS initiale et Joomla. Préparer le retour arrière A et AAAA pour www et l’apex. Préserver les autres sites, les MX et l’app. Aucun lancement automatique.

### Formulaires et CRM

La [PR de l’app nº 267](https://github.com/pbm-law/usine-club-app/pull/267) doit être revue et testée avant activation. Le site ne reçoit aucun droit MCP ni identifiant Odoo. Les liens e-mail directs et les candidatures restent hors de ce circuit.

- Configurer la même valeur aléatoire SITE_LEAD_SECRET (32 octets en hexadécimal) dans les environnements serveur de l’app et du site, jamais dans le build public. Vérifier la source CRM dans l’app et les limites derrière le proxy (4 envois/minute par adresse de connexion, potentiellement partagée, 12 au total).
- Dans une copie isolée, construire avec NEXT_PUBLIC_SITE_MODE=official et NEXT_PUBLIC_SITE_LEADS=1. Vérifier avec node scripts/prospects-browser.mjs out et node scripts/prospects-test.mjs. Ces tests simulent les réponses sans envoi. Le paquet Node officiel inclut le relais, désactivé si le formulaire est absent. Garder les deux variables publiques identiques pendant la compilation et les contrôles.
- Sur une base de test, vérifier la réception dans le tableau des prospects, les droits de l’accueil et les reprises. Aucun accusé de réception automatique par courriel. L’identifiant est conservé pendant une nouvelle tentative dans le même formulaire, pas après rechargement. Une demande non confirmée reste dans le navigateur, sans file de renvoi.
- Pour revenir aux liens directs, reconstruire et republier sans NEXT_PUBLIC_SITE_LEADS avant de désactiver la route dans l’app.

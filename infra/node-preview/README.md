# Préversion Node.js chez Infomaniak

Le site Joomla utilise PHP. Un nouveau processus Node.js sert la préversion dans son propre dossier. Aucun changement du site public avant vérification de la sauvegarde.

## Avant tout changement chez l’hébergeur

- Exporter le répertoire complet de Joomla avec les fichiers cachés et la base correspondant à sa configuration. Conserver les archives hors du dépôt et de toute racine Web, avec accès restreint.
- Conserver les paramètres des domaines, alias et redirections. Noter la version de PHP, les tâches planifiées et le chemin du site.
- Vérifier les fichiers et la décompression SQL. Restaurer dans un environnement isolé sans envoi d’e-mails, puis vérifier pages, médias et administration. Une capture HTTP du site ne remplace pas ce test.
- Ne déplacer aucun domaine tant que la restauration et la préversion ne sont pas validées. Conserver le site PHP pour le retour arrière.

## Construction et essais locaux

À la racine du dépôt, construire la version non indexable avec Node.js 22. Le dossier de destination doit être neuf.

```sh
NEXT_PUBLIC_PREVIEW_HOST=infomaniak npm run build
node scripts/package-node.mjs /tmp/usine-node-preview
(cd /tmp/usine-node-preview && npm ci --omit=dev && PORT=4862 npm start)
```

Dans un autre terminal, depuis le dépôt, exécuter les vérifications suivantes.

```sh
export BASE=http://127.0.0.1:4862
node scripts/verify-preview.mjs
node scripts/migration-check.mjs
node scripts/geo-check.mjs
node scripts/booking-days.mjs
FRESH=1 npm test
```

## Site de test indépendant

Utiliser une adresse temporaire et un dossier neuf. Transférer le contenu du dossier de destination sans node_modules. Choisir Node.js 24 LTS, la commande de construction `npm ci --omit=dev` et la commande de démarrage `npm start`. Le serveur utilise PORT ou, à défaut, le port 3000. Ne transférer ni les fichiers Joomla ni le SQL ni les secrets SMTP.

Le serveur réutilise le relais du planning et son cache. Il impose la non-indexation et désactive les prix et les envois. Avant diffusion externe, vérifier les mentions d’hébergement au prestataire réel et vérifier le certificat et les contrôles ci-dessus sur l’adresse temporaire. Le déploiement définitif nécessite encore l’intégration du relais de contact, la validation des prix, le changement de domaine et une configuration indexable distincte.

## Domaine officiel depuis le 24 décembre 2026

Le mode par défaut reste la préversion. Le serveur Node officiel ne dépend pas du changement de mode des formulaires. Le code de contact par SMTP reste désactivé tant que le relais ne dessert pas ce serveur.

```sh
NEXT_PUBLIC_SITE_MODE=official npm run build
node scripts/package-node.mjs /tmp/usine-official --official
npm ci --prefix /tmp/usine-official --omit=dev --ignore-scripts
(cd /tmp/usine-official && PORT=4991 npm start)
```

Dans une autre fenêtre, lancer `node scripts/measure-official.mjs`, puis `BASE=http://127.0.0.1:4991 node scripts/migration-check.mjs`. En option, définir `OFFLINE_GOOGLE_TAG` avec le chemin d'une copie locale du script Google du flux. Le navigateur intercepte alors les requêtes sortantes et vérifie aussi la charge envoyée. Ne jamais copier ce script dans le dépôt.

Le répertoire de service Infomaniak est `~/sites/node.usinesportsclub.ch`. Pour le déploiement automatisé, suivre le [guide de publication](../release/README.md). Consulter la commande de démarrage active dans le `package.json` à la racine. Les HTML ont été actualisés après installation pour définir les valeurs globales Google avant le chargement du tag. Pour chaque publication, utiliser un nouveau dossier, vérifier les dépendances et le domaine, conserver les anciens fichiers statiques hachés pour les onglets ouverts et sauvegarder le précédent point d’entrée. Tester sur un port libre avant redémarrage dans le Manager. Vérifier ensuite le HTTPS, le Host transmis, les redirections, les en-têtes, les deux langues et le planning sur le domaine officiel. Ne pas restaurer la préversion non indexable comme correction SEO.

Les hôtes secondaires restent bloqués par en-tête et robots.txt. Seul le domaine www publie le sitemap. Les tests de migration distinguent le domaine officiel de la préversion.

## Édition MCP

La [PR app 268](https://github.com/pbm-law/usine-club-app/pull/268) gère l’identité et la confirmation. Direction est habilitée. Les administrateurs du site supplémentaires sont des comptes CRM humains vérifiés, désignés côté app dans SITE_ADMIN_PARTNER_IDS. Aucun rôle n’est attribué sur le serveur du site.

Sur un paquet officiel de test, exécuter depuis le dépôt `node scripts/editor-live-test.mjs /chemin/du/paquet`. Les données sont temporaires, le navigateur ne se connecte à aucun serveur externe. Vérifier ensuite en recette le refus de publication depuis les assistants externes et la validation depuis le compte de gestion. Ne pas utiliser de membre réel pour ces tests.

Pour activer, fournir au serveur Node un SITE_EDITOR_DIR absolu, privé et persistant hors dossier public et hors dossier remplacé au déploiement. Vérifier les droits d’écriture et sauvegarder ce dossier. Un seul processus Node doit le gérer. Définir SITE_EDITOR_SECRET sur les deux serveurs, 32 octets aléatoires en hexadécimal, indépendants de la clé prospects. Ne pas stocker les clés dans l’export. Une coupure côté app suspend les changements tout en maintenant les contenus publiés.

Le site conserve la version initiale et les 29 dernières publications et au plus 40 brouillons. Un brouillon est personnel et utilisable 24 heures tant que la version de départ reste actuelle. Une restauration est une nouvelle publication soumise à confirmation. Les introductions disponibles et les réponses de FAQ sont bilingues. Les horaires exceptionnels du club ne modifient ni les règles d’accès des abonnements ni le planning. Les jours fermés proviennent du calendrier de l’app intégré à l’export. Vérifier sa fraîcheur avant activation. Programmer jusqu’à douze annonces non superposées, 31 jours maximum par annonce. Une correction conserve le choix du visiteur. Sa fermeture est mémorisée sur le navigateur pour cette annonce.

Le catalogue propose les textes par page, les fiches d’équipe, les réponses de FAQ et les paragraphes simples du Journal. Ajouter un bloc bilingue avec bloc/page/identifiant. Un événement et une annonce portant le même identifiant sont liés. Préparer jusqu’à six changements par lot. Les pages légales, les cours et les prix ne sont pas éditables. Le serveur officiel lit les tarifs publics de l’app sauf si PUBLIC_MEMBERSHIP_PRICES vaut 0.

Tester la liaison avec `node scripts/editor-bridge-test.mjs /chemin/du/paquet /chemin/app/apps/web`. Le test démarre le paquet en local et appelle le module de l’app avec une identité simulée. Vérifier ensuite sur un compte Direction la lecture et la préparation sans publication.

Sur Infomaniak, les exports officiels avec formulaires incluent `start-configured.mjs`. Le lancer avec Node 24 à la place de `server.mjs` pour vérifier les deux intégrations avant écoute. Dans `~/.usine-private`, réserver au compte Node les fichiers `lead.env` et `editor.env` (600) et les répertoires privés (700). SITE_EDITOR_DIR pointe sur le chemin absolu du sous-dossier editor. Un seul processus sert les publications. Le test du relais avec le seul champ website vide et les en-têtes d’origine et de type attendus doit renvoyer 422 depuis l’app avant tout accès CRM. Il ne valide pas la création effective dans Odoo.

### Agenda partagé

Publier le serveur du site avant d’activer les nouveaux outils dans l’app. Les clés agenda/identifiant portent deux choix explicites, la diffusion et la participation. Les anciennes fiches evenement/ restent publiques sur le site seul. La nouvelle version invalide les brouillons en attente, sans supprimer les publications. Relire et recréer les brouillons avant validation.

- membres réserve la fiche aux abonnés actifs dans l’app. Aucun bloc public, export calendrier, balisage ou annonce liée. Préparer les textes publics séparément.
- site publie sur le site uniquement.
- site_et_app affiche la même fiche dans les deux agendas.
- participation vaut tous ou membres. Une fiche visible publiquement avec participation membres est une invitation publique à un événement réservé. Les informations sont visibles et téléchargeables. Une fiche confidentielle exige diffusion membres.

L’appel serveur signé agenda_app utilise l’acteur technique 0, sans donnée personnelle. Il retourne les seules fiches publiées nécessaires à l’app, en excluant les événements terminés. L’app contrôle ensuite l’abonnement par visiteur et mutualise uniquement la lecture du flux pour 30 secondes. Les changements de programme ne modifient pas les fichiers calendrier déjà téléchargés.

Pour un test croisé, utiliser la branche compatible de l’app avec scripts/editor-bridge-test.mjs. Contrôler sans envoi public la carte de validation et le retrait d’une annonce lors du passage en privé. Ne jamais passer de texte confidentiel dans un bloc public indépendant.

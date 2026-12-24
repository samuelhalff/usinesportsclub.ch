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
npm run build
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

Utiliser une adresse temporaire et un dossier neuf. Transférer le contenu du dossier de destination sans node_modules. Choisir Node.js 22 LTS, la commande de construction `npm ci --omit=dev` et la commande de démarrage `npm start`. Le Manager fournit PORT. Ne transférer ni les fichiers Joomla ni le SQL ni les secrets SMTP.

Le serveur réutilise le relais du planning et son cache. Il impose la non-indexation et désactive les prix et les envois. Avant diffusion externe, adapter les mentions d’hébergement au prestataire réel et vérifier le certificat et les contrôles ci-dessus sur l’adresse temporaire. Le déploiement définitif nécessite encore l’intégration du relais de contact, la validation des prix, le changement de domaine et une configuration indexable distincte.

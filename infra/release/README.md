# Publier L’Usine

## Changements éditoriaux

Les outils MCP lisent et publient les textes, annonces, événements et horaires par l’API du site. Le serveur applique la version publiée à la requête suivante. Recharger la page pour voir le changement. Les tarifs et les cours proviennent des flux de l’app avec cache. Aucune de ces opérations ne demande GitHub, npm ou un redémarrage. Restaurer le contenu par l’assistant de gestion. Restaurer le code ne restaure pas le contenu.

## Changements de code

- Vérifier la branche dans une PR. La CI contrôle les exports, le SEO et le GEO, les redirections, les formulaires simulés et la publication bilingue avec Chromium et WebKit. Les simulations utilisent des identifiants temporaires.
- Dans Actions, ouvrir « Site FR EN » sur master. Choisir verify pour contrôler, check_access pour vérifier la connexion SFTP en lecture seule et comparer la version attendue à celle en ligne, deploy pour publier, rollback pour remettre la version précédente avec l’identifiant exact de la version à retirer. Lire cet identifiant dans l’en-tête X-Usine-Release de /fr/contact/.
- Seul le réglage AUTO_DEPLOY=true active la publication sur chaque push validé de master. Laisser désactivé avant la première publication manuelle réussie. Les PR ne disposent pas des secrets. Restreindre l’environnement production à master et les droits d’écriture au dépôt aux personnes habilitées à publier du code.
- Les publications se succèdent. Éviter de relancer une exécution obsolète. Le superviseur vérifie l’archive et les dépendances avant d’arrêter l’ancien serveur. Il attend la fin des demandes en cours pendant 30 secondes au maximum. Une courte interruption reste possible. Un échec au démarrage ramène la version précédente. Trois échecs de vérification publique déclenchent une restauration puis une nouvelle vérification.
- Si la CI ne reçoit pas d’accusé de réception, comparer le fichier .deploy/result.json sur le serveur avec l’en-tête public avant de relancer. Un incident SFTP ne prouve pas que la bascule a échoué. Les fichiers de publication ne doivent contenir ni secrets ni renseignements sur les prospects.

## Installation initiale sur Infomaniak

1. Conserver le dossier privé, les secrets et le journal éditorial existants. Un seul serveur peut y écrire. Vérifier le site de départ et la sauvegarde. Le lanceur stable et ses dépendances sont gérés séparément des versions du site.
2. Dans un répertoire de préparation privé, réunir bootstrap.mjs, supervise.mjs et le nouveau infra/node-preview/server.mjs. Depuis le répertoire du site, lancer node avec ce bootstrap et le SHA-256 du server.mjs de départ vérifié indépendamment. Il duplique la version connue, sauvegarde package.json et prépare .deploy/package.ready.json. Ne pas répéter ce bootstrap sur une installation existante.
3. Tester le superviseur sur un port temporaire sans écriture, puis arrêter le test. Comparer package.json à .deploy/package.backup.json avant de remplacer le premier par .deploy/package.ready.json. Redémarrer une fois dans le Manager et vérifier la présence de X-Usine-Release sur le domaine public. En secours, restaurer le package.json sauvegardé puis redémarrer dans le Manager.
4. Configurer les secrets IK_HOST, IK_USER, IK_KNOWN_HOSTS et IK_PASSWORD de l’environnement GitHub production. Vérifier la clé d’hôte indépendamment. Le compte SFTP a pouvoir de déployer du code et doit être protégé comme un accès serveur. Ne jamais copier les secrets CRM ou MCP dans GitHub. La CI dépose seulement un paquet et une demande de publication sous sites/node.usinesportsclub.ch/.deploy.
5. Vérifier avec node scripts/verify-production.mjs suivi de l’identifiant attendu. Aucun test de production n’envoie de prospect. Prévoir une intervention dans le Manager en cas de changement du superviseur, de Node ou de dépendances serveur. Ne pas lancer une seconde instance sur le même répertoire d’édition.

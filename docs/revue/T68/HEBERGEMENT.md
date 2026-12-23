# Hébergement du site

## Inventaire du 23 décembre 2026

- Infomaniak confirme par API un produit Cloud nommé usine. La zone DNS et la résolution publique de l’app correspondent au serveur décrit dans le dépôt de l’application. Le domaine principal et www utilisent aujourd’hui un hébergement Web distinct. Il dessert également le site de développement et un autre domaine. Le conserver pendant la transition.
- La documentation de l’application indique Coolify, 2 vCPU, 1,9 Gio de RAM, 4 Gio de swap et 38 Go de disque. La compilation sur place a déjà provoqué un incident. Le dépôt de l’app construit les images dans GitHub Actions. Aucune télémétrie actuelle du VPS obtenue.
- Sur Immich au repos, Nginx, le relais du planning et le tunnel utilisent respectivement environ 20, 23 et 38 Mio. L’export fait 39 Mo. Ces valeurs excluent l’app, le relais SMTP et les compilations.

## Essai local

- [Mesures Docker](docker.txt) sur réseau isolé, export monté en lecture seule, planning rejoué sans appel à l’app. Six clients simultanés, moitié pages dynamiques. Le test lit uniquement le HTML et exclut les images, vidéos, TLS, le SMTP, Coolify et les autres services du VPS.
- Premier essai de 180 pages avec 0,2 CPU et 48 Mio pour Nginx et 0,35 CPU et 128 Mio pour le relais. Aucune erreur mais le relais atteint sa limite mémoire.
- Deuxième essai de 600 pages avec 256 Mio pour le relais. Aucune erreur. Pics mesurés par memory.peak de 22 Mio pour Nginx et 138 Mio pour le relais. Le 95e percentile local est de 76 ms. Ces mesures ne prédisent pas la latence publique.

## Décision proposée

- Envisager un projet Coolify isolé sur le VPS de l’app si la mémoire réellement disponible, mesurée sur sept jours et pendant les déploiements, couvre les conteneurs supplémentaires et une marge pour l’app. Vérifier swap actif, saturation CPU, disque, redémarrages et erreurs mémoire. Sans cette marge, préférer un petit VPS dédié. Le partage du serveur met le site et l’app dans le même domaine de panne.
- Compiler en CI, déployer des images versionnées avec une identité propre. Aucun accès direct à Odoo. Garder un seul relais avec cache et limitation des appels. Monter uniquement les secrets du contact dans le service d’envoi. Configurer les alertes sur les échecs, les données expirées et les limites mémoire.
- Tester sur un hôte de recette non indexable. Vérifier les tarifs de l’app, l’envoi SMTP autorisé, les deux langues, les redirections et le retour à la version précédente. Conserver le DNS de l’app, les entrées mail et les autres sites. Aucune bascule réalisée.

### Reproduire la mesure

Après compilation, déposer un relevé frais du planning public dans out/planning.json, exclu du dépôt et de la préversion. Lancer `sh scripts/capacity.sh` depuis la racine. La [répétition](replay.txt) donne 77 ms au 95e percentile et 600 réponses conformes. La mémoire de pointe varie entre essais. Conserver le maximum observé pour le dimensionnement.

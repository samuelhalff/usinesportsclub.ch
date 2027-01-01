# Pilote d’acquisition janvier 2027

**État : préparation. Aucune campagne n’est lancée.**

## Ordre et budget

1. Google Search : CHF 250 au total sur 7 jours à partir du 5 janvier, ou sept jours glissants dès validation. Objectif janvier : « Retrouvez votre rythme », visite du club, sans remise ni essai gratuit non validés.
2. Tranche Search complémentaire : jusqu’à CHF 150 supplémentaires (solde exact à ajuster si sous-diffusion), conditionnée à la qualité du trafic, au contrôle de la mesure et à la facturation. Cible CHF 400 de dépenses admissibles avant le 2 mars 2027, contrôle au 25 février. Google Ads affiche un avoir conditionnel de CHF 400 pour atteindre CHF 400 de dépenses ; appliquer seulement après crédit effectivement attribué, avec dates et plafond vérifiés. Ne pas dépasser CHF 400 en débours Google pour obtenir cet avoir sans nouvel accord.
3. Meta : CHF 250 au total sur 7 jours, en parallèle dès accès au portefeuille officiel et validation indépendante du compte, des droits visuels et de l’objectif. Un seul ensemble de prospection locale Instagram, 18+, rayon initial 3 km à valider selon portée, sans ciblage supposé de richesse. Deux angles : reprise (photo plateau, `routine`) et sport/récupération (photo studio, `wellness`, sauna secondaire). FR prioritaire, EN uniquement si routage de destination correct. Objectif trafic optimisé pour vues de destination si possible sans pixel ; sinon ne pas lancer en clics simples par défaut.
4. Plafond prévisionnel cash CHF 650 (CHF 400 Google + CHF 250 Meta), avant TVA/frais éventuels. Valeur potentielle CHF 1'050 avec l’avoir. Pas de rechargement après avoir épuisé. Aucun compte secondaire, aucun lancement sans validation explicite.

Compte Google Ads : `543-145-6245`, en CHF, profil de facturation organisation EXIAL SA. Liaison GA4 confirmée le 1er janvier 2027, sans personnalisation, accès d’édition ni import automatique des conversions. Destination Google Ads exacte vérifiée dans le compte : `AW-18669724647` (non installée ; ne pas confondre avec `AW-18669722519`). Le brouillon `322-555-4023` n’est pas utilisé. Ne pas lier l’ancien compte en EUR, ni à ce site ni à GA4. Le lancement demande la facturation active, le contrôle de la mesure décrit plus bas et un accord explicite.

## Réglages Google Search

| Réglage | Valeur |
| --- | --- |
| Budget | CHF 250 au total sur 7 jours ; deuxième tranche conditionnelle, maximum CHF 400 cash cumulés et crédit séparé |
| Clic maximal | CHF 2.15, provisoire, à revoir sur les premiers clics réels |
| Zone | Rayon de 3 km autour du club, option « Présence » seulement (pas « Présence ou intérêt ») |
| Partenaires du Réseau de Recherche | Désactivés |
| Réseau Display | Désactivé |
| AI Max | Désactivé |
| Marquage automatique (gclid) | Désactivé |
| Conversions | Aucune importée depuis GA4, aucune balise Google Ads |

Ne pas passer à une stratégie fondée sur les conversions (Maximiser les conversions, CPA ou ROAS cible). Le site ne demande pas de consentement publicitaire et garde `ad_storage`, `ad_user_data` et `ad_personalization` refusés. Un tel changement demande d’abord un consentement adéquat, une information mise à jour et une nouvelle décision.

## Liens

- Google Search : `utm_source=google&utm_medium=cpc&utm_campaign=usine_search_jan2027&utm_content=club`.
- Meta, si validé : `utm_source=instagram&utm_medium=cpc&utm_campaign=usine_meta_jan2027&utm_content=routine` ou `wellness`. Si Facebook est testé distinctement, source `facebook` (pas de source Instagram sur rediffusion Facebook).
- Utiliser le véritable lien final (www, FR/EN). Les paramètres sont fixes et ne contiennent aucune donnée personnelle. Les valeurs acceptées sont dans `src/lib/paid-campaign.ts`. Une campagne inconnue est ignorée, un contenu inconnu est retiré.
- Aucun pixel Meta, aucune balise Google Ads. Désactiver le marquage automatique (gclid) dans Google Ads. Le site retire aussi les identifiants de clic de l’adresse avant de démarrer la mesure.

## Consentement

- Le choix est en version 3, car le code de campagne est joint à la demande dans Odoo. Un refus v1 ou v2 reste valable. Une acceptation v1 ou v2 est redemandée.
- Un retrait enregistre le refus en v1, v2 et v3, pour qu’un retour à une ancienne version le respecte. Il efface les cookies Google Analytics, la session et la campagne, dans tous les onglets ouverts.
- Un choix fait dans un autre onglet s’applique sans recharger la page : une demande en cours de rédaction est conservée. Après un retrait, la page ouverte ne mesure plus rien, même si le visiteur accepte de nouveau ailleurs. La mesure reprend à la page suivante. Un nouvel envoi après retrait part sans code de campagne.
- Global Privacy Control bloque la mesure et efface ces mêmes données.
- Rien n’est envoyé ni conservé avant l’accord. Une visite sans accord n’est pas observée et sa demande arrive sans code.
- Consent Mode de Google : `ad_storage`, `ad_user_data` et `ad_personalization` toujours refusés. `analytics_storage` est accordé après acceptation seulement.

## Ce qui est mesuré

- PostHog reçoit `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` et un `$session_id` aléatoire par onglet, remplacé après 30 minutes d’inactivité ou 24 heures. `$referring_domain` ne contient qu’un nom de domaine connu. Aucun profil de personne, aucune géolocalisation, aucun navigateur détaillé dans les propriétés.
- GA4 reçoit la source, le support, la campagne et le contenu des listes fermées. L’adresse envoyée ne contient aucun paramètre. Google voit techniquement l’adresse IP du visiteur lors de la requête ; le site ne l’ajoute à aucun événement.
- La campagne expire 24 heures après l’arrivée, même si l’onglet reste ouvert.
- `generate_lead` part une fois par demande, après la réponse 204 du relais. `enquiry_error` porte un motif fermé. `lead_type` est une catégorie fermée. Listes dans `src/lib/enquiry-event.ts`.
- Aucun nom, e-mail, téléphone ou message ne va vers Google ou PostHog.
- Le résumé Odoo reçoit le code `campagne / source / contenu`, dans la limite de 1500 caractères. S’il ne tient pas, la demande part sans code. Ce code est déclaré par le lien. Il ne prouve ni un clic facturé ni un achat.

## Mesure partielle et ROI

**Le ROI se calcule dans Odoo et la comptabilité, pas dans PostHog ou GA4.**

Objectifs indépendants, suivis séparément et jamais additionnés : demandes qualifiées, visites effectuées et abonnements payés dans Odoo ; `generate_lead` dans GA4 ; `generate_lead` dans PostHog. Un écart entre eux est normal. Aucun de ces objectifs ne pilote les enchères Google.

| Source | Ce qu’elle dit | Ce qu’elle ne dit pas |
| --- | --- | --- |
| Google Ads, Meta | Dépense nette et clics facturés | Visites réelles et ventes |
| PostHog, GA4 | Tendances des visites ayant accepté la mesure | Total des visites, ventes, ROI |
| Odoo | Demandes, visites effectuées, abonnements payés | Origine des demandes sans code |

- Ne pas additionner PostHog et GA4. Ne pas diviser la dépense par les seules conversions mesurées : les refus et les appels manquent.
- Réception : demander comment le prospect a connu le club. Distinguer annonce Google, recherche naturelle, Instagram/Facebook, recommandation, autre/inconnu.
- Dans Odoo, dédoublonner les prospects, puis suivre la visite effectuée, l’abonnement payé, les remboursements et les renouvellements. Le ROI requiert la marge contributive et les coûts annexes.
- Le tableau PostHog 422418/1267554 mesure l’audience et les demandes. Les visites classées Automation doivent être vérifiées et ne prouvent pas de fraude. Le site n’envoie aucune classification de trafic.

## Contrôles

- Aucun test réel en production : ni faux prospect, ni événement fictif, ni clic sur ses propres annonces.
- `npm test` contrôle les listes fermées, l’expiration de session et le résumé. `node scripts/paid-campaign-browser.mjs <export officiel>` contrôle le parcours complet FR/EN dans Chromium et WebKit, avec toutes les requêtes interceptées. Définir `NEXT_PUBLIC_USINE_POSTHOG_KEY` avec la valeur de la compilation ; une valeur fictive `phc_` convient en local.
- Avant le lancement, lancer `scripts/measure-official.mjs` avec `OFFLINE_GOOGLE_TAG` (voir `infra/node-preview/README.md`). Ce contrôle lit les requêtes du vrai script Google, sans les laisser sortir : source et support, `gcs=G101`, aucun identifiant de clic, silence après un retrait dans un autre onglet.
- En production, vérifier la réception lors d’une demande légitime. Ne lancer aucune campagne avant.

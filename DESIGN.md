# L’Usine Genève

Une personne qui découvre le club veut voir où elle va s’entraîner, savoir si elle peut suivre le cours et joindre quelqu’un. Un membre veut retrouver sa séance en quelques secondes. La page d’accueil fait entrer dans la salle. Le planning commence par l’action et la date.

## Repères

- Garder le monogramme et le mot-symbole historique seuls. Employer le nom complet dans les métadonnées pour lever l’ambiguïté locale.
- Utiliser Manrope variable hébergée localement pour les titres et le texte. La même police reste lisible sur une ligne de planning et laisse le contraste typographique au logo.
- Les variables de src/app/theme.css associent un rôle à chaque paire clair et sombre. Papier #f6f3ed / #181715, texte #1a1815 / #f6f1e9, texte secondaire #60564e / #c4bbb0, laiton #73521e / #e8c184, surface #efe9df / #262420. Les photos conservent leur voile sombre. Vérifier les contrastes des zones inversées séparément.
- Aligner le premier titre des fiches avec le haut de l’image. Employer --pad pour les bords, --lead avant le contenu, --gutter dans un groupe et --section entre groupes. Sur deux cartes larges, réduire la pente en proportion pour garder le même retrait optique.
- La couverture occupe un écran. Le défilement reste libre. Le filet ondulé rappelle les cartes du club. Garder les découpes arrondies pour les séries, les portraits des coachs droits et le planning calme. Aucune animation nécessaire à la compréhension.
- Conserver des actions explicites et un lien de réservation distinct de la fiche du cours. Les petits libellés sur photo indiquent le lieu ou la discipline. Les numéros des formats restent à réévaluer s’ils suggèrent une progression inexistante.

## Dérogations au modèle Gistéo

Le lieu, les personnes et le matériel sont déterminants pour le choix du club. Les photos originales, la couverture pleine hauteur, les découpes SVG, le mode sombre demandé et les boutons arrondis sont intentionnels. Garder une liste des sources dans docs/photos.json. Vérifier chaque nouveau cadrage sur la photo et ajouter les zones sensibles à scripts/crops.mjs. Une zone dans le rectangle ne garantit pas que la découpe laisse le visage visible.

Tester les deux apparences et le passage entre elles, les petits écrans en paysage, le zoom, le clavier et les formulaires ouverts. Pour les contrôles reproductibles, voir docs/CONTROLE.md.

## Revue T38

Le cours collectif photographié dans le studio remplace la vignette individuelle du renforcement. La police locale est préchargée pour stabiliser la grille. La grille interactive regroupe la réservation par journée et propose un essai distinct par séance. La journée ouvre le compte membre. Le formulaire explique les jours retirés au changement de semaine. Le menu est contrôlé après défilement complet avec des marges de sécurité simulées.

# TinyTorque

**Build. Tune. Race. Repeat.**

Un jeu original de voitures radiocommandées conçu autour d'une idée : **vous réglez les véhicules, les pilotes automatiques les mettent à l'épreuve**.

## Prototype v0.5

- **4 circuits** et voitures en 3D avec Three.js : Backyard (historique), Copper Speedway (longues lignes droites), Alpine Switchback (technique), Docklands GP (freinages/chicane).
- Décors originaux procéduraux, textures asphalte/sol, carrosseries sculptées et minicarte des voitures en direct.
- **4 voitures** dont les paramètres sont modifiables séparément
- **13 réglages + transmission** (traction, propulsion, 4 roues motrices)
- Rapports de boîte, différentiel, pression des pneus, répartition du freinage
- Masse, centre de gravité, suspension, aérodynamique, agressivité du pilote
- **Physique dynamique** : inertie, glissement des pneus, sous-virage / survirage et perte d'adhérence
- Voitures qui quittent la piste, pertes de motricité sur l'herbe, poussière et fumée de pneus
- Remises en piste avec pénalités et abandons au bout de 300 secondes
- Châssis distincts : empattement, répartition des masses, inertie et adhérence intrinsèque
- Pilotes IA qui suivent la piste et adaptent leur vitesse aux virages
- Courses automatiques de **3 tours**, classement, chronos et télémétrie
- Caméras **TV**, **suivi** et **dessus**
- Accélération de la simulation : **1×, 3× ou 8×**
- Sauvegarde locale des réglages et **import/export JSON**
- **Records au tour par voiture** et record absolu du garage, sauvegardés dans le navigateur
- Chronométrage des tours *complets* uniquement (le premier tour sert à lancer le chrono)
- Pseudo facultatif du constructeur, lui aussi gardé localement
- Bouton **Copier mon défi pour X** : partage un lien contenant le chrono, la voiture et le pseudo
- Un visiteur ouvrant le lien voit le défi à battre, sans créer de compte

Les modifications changent réellement le comportement des voitures. Contrairement à la v0.1, l'orientation de la carrosserie et la vitesse sont indépendantes : une voiture peut glisser latéralement. La transmission avant/arriére/4×4 répartit la force sur les essieux, qui disposent chacun d'un budget d'adhérence partagé entre accélérer/freiner et tourner.

Le moteur reste une **approximation arcade du modèle dynamique à deux essieux**, pas une simulation à quatre pneus avec collisions solides, ressorts 3D, usure, boîte multirapport ni reproduction exacte de Re-Volt. Les tours sont validés par passages aux checkpoints, et les essais restent déterministes sauf pour les effets cosmétiques. Les résultats peuvent varier si l'on modifie les réglages pendant une course.

**Validation :** les tests Node vérifient les différences de transmission, la perte de motricité hors piste, l'effet de la transmission et la stabilité numérique. Ils s'exécutent avant chaque publication GitHub Pages.

### Protections de piste (v0.3)

- Deux glissières métalliques continues avec bandes rouges/blanches, de part et d'autre de la piste.
- Les virages trop serrés du tracé sont légèrement adoucis pour éviter que les rails intérieurs se replient sur eux-mêmes et piègent les voitures.
- Bas-côté en herbe entre l'asphalte et les barrières : on peut déraper hors piste, mais plus traverser les jardins pour couper.
- Chocs latéraux : recul sur l'axe normal, ralentissement tangentiel et petite impulsion de rotation.
- Rembourrage de collision du véhicule, vérification complémentaire après les chocs entre voitures, impacts dénombrés en télémétrie.
- Tests géométriques contre les traversées à grande vitesse, les chocs directs, les contacts répétés et les rails inversés dans les épingles.

La collision contre les rails est simulée en 2D. Les protections ne sont pas des objets rigides 3D destructibles.

### Records & défis sociaux (v0.5)

Chaque joueur garde ses réglages dans `localStorage['tinytorque-garage-v1']`, ses records dans `localStorage['tinytorque-lap-records-v1']` et son pseudo dans `localStorage['tinytorque-driver-v1']`.

- Un record est chronométré entre **deux franchissements consécutifs de la ligne**, après validation des checkpoints.
- Le tour partiel depuis la grille ne compte pas pour les records.
- Le tour est invalidé pour les records en cas de **remise en piste** ou **modification des réglages pendant le tour**.
- Les records sont associés à un identifiant de version du circuit, pour ne pas comparer des tracés différents. Les anciens chronos du Backyard restent intacts ; chaque nouvelle piste a son propre tableau, les liens de défi ouvrent le bon circuit et les réglages du garage restent communs.
- En ouvrant un lien contenant un défi, le temps à battre s'affiche, mais **n'est jamais automatiquement enregistré comme record local**.
- Le temps partagé dans l'URL est une **déclaration non vérifiée** : il est modifiable par quiconque.
- GitHub Pages est statique : **il n'existe pas de classement mondial partagé**. Pour cela, il faudra un service côté serveur avec validation des chronos, limitation des abus et une base de données.

Ces données restent uniquement sur le navigateur du joueur (hors action explicite « Copier mon défi »). Elles peuvent disparaître s'il efface les données du site, utilise la navigation privée ou un autre navigateur.

## Jouer

Le site est statique : aucun serveur applicatif, compte ou base de données.

**GitHub Pages** : ouvrez **Settings > Pages**, puis choisissez **GitHub Actions** dans *Build and deployment > Source*. Le workflow `.github/workflows/deploy.yml` vérifie la syntaxe JavaScript et publie le site. GitHub affichera son adresse de publication une fois le déploiement terminé.

**En local** :

```bash
python -m http.server 8000
```

Puis ouvrez http://localhost:8000. Une connexion Internet est nécessaire pour télécharger Three.js depuis le CDN. Si WebGL est indisponible, la vue 2D conserve la simulation et les chronos, avec les mêmes voitures, trajectoires et contrôles.

**Raccourcis** : espace (lancer/pause), R (réinitialiser), touches 1 à 4 (sélectionner une voiture).

## Suite possible

- Obstacles et collisions plus abouties
- Vrais essais en ligne droite / freinage / virages avec mesures comparables
- Championnats avec historique des records
- Optimisation automatique des réglages, génération après génération

## À propos

TinyTorque est un projet original, inspiré par le plaisir de modifier les paramètres de voitures RC et de les laisser courir. Il ne contient **aucun code, circuit, modèle ou ressource du jeu Re-Volt**.

Aucune licence de réutilisation du code n'a encore été choisie.

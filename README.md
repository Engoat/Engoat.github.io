# Enzo Dylan — portfolio

Un cockpit de vaisseau en 3D, vu depuis le siège du pilote. Les projets sont des planètes qu'on voit
depuis le cockpit : elles tournent autour d'un soleil, devant le vaisseau, et sur elles-mêmes. Un gros
bouton, au centre de la planche, fait sortir de l'intérieur une maquette (un planétaire) : la même chose
en petit, avec le soleil au centre et une miniature par projet, à la même place sur son orbite que la
vraie planète. On touche une miniature, ou la planète elle-même dans le hublot : le vaisseau vire, la
planète s'arrête sur son orbite et grandit, et une visite présente l'application. Les planètes se voient
avec une carte légère ; la carte détaillée n'est fabriquée qu'au moment de partir. Le dossier et le
contact sortent de l'imprimante de bord. Le bouton ÉJECTION ouvre un portfolio classique, sans la 3D
(accessible aussi par l'adresse `#classique`).

Pilotage : **A** accélère (tenu plus de deux secondes : turbo), **R** freine puis recule, les **flèches**
tournent. Un clic sur une planète la vise ; **Entrée** (ou un second clic) lance le pilote automatique,
qui y va, ralentit et se met en orbite. A, R ou une flèche rendent la main. Sur écran tactile, des
boutons reprennent ces commandes.

En ligne : https://engoat.github.io/

## Lancer

Node 24 (voir `.nvmrc`).

```
npm install
npm run dev            # développement
npm run build          # vérification des types, puis le site statique dans dist/
npm test               # tests unitaires (Vitest)
npm run check          # types, lint, format, code mort (knip) et tests : ce que lance la CI
```

La CI (`.github/workflows`) lance `npm run check` à chaque envoi ; sur `main`, le site n'est publié sur
GitHub Pages que si la vérification passe.

## Architecture

Le code est rangé en couches. Une couche n'importe que celles du dessous ; ESLint refuse tout import
qui traverse une frontière dans le mauvais sens (`eslint.config.js`, règles `no-restricted-imports`).

```
app        assemblage : App.tsx, le hook useCockpit et l'état du cockpit vu par la page
site       l'interface React, une fonctionnalité par dossier       cockpit   le moteur 3D (Three.js)
shared     utilitaires et marque (logo), sans métier
content    tout le texte : profil, compétences, projets, liens
```

- **`site` et `cockpit` ne se connaissent pas.** L'interface ne voit du moteur que son contrat,
  `cockpit/bridge.ts` : les commandes qu'elle peut envoyer (`Cockpit`, `CockpitCommand`) et ce que le
  moteur lui demande (`UiBridge` : barre du bas, voix pour les lecteurs d'écran, avancement du
  chargement, ouverture du portfolio classique). Le moteur est chargé à la demande (`import()`), avec
  Three.js, dans son propre fichier.
- **Le moteur ne dépend pas de React.** Seule exception à son isolement : le tableau de vol
  (`cockpit/flight/pilot.ts`) ajoute ses propres éléments à la page.
- **Un projet = une entrée de contenu + un dossier.** Le texte est dans `content/profile.ts` ; la
  planète (surface peinte, atmosphère, taille) et la visite sont dans `cockpit/projects/<projet>/`. Le
  registre `cockpit/projects/index.ts` les relie : son type oblige chaque projet du contenu à avoir une
  planète et une visite, sinon la compilation échoue.

```
src/
  app/                 App.tsx, main.tsx, useCockpit.ts, cockpitState.ts (reducer)
  content/profile.ts   tout le contenu, à un seul endroit
  shared/              brand/logo.ts (tracés du logo), lib/required.ts
  site/                caption/ (barre du bas), classic/ (portfolio classique), keyboard/ (commandes
                       au clavier), loading/ (écran de chargement, dessiné dans un worker)
  styles/              un fichier CSS par zone, importés par index.css
  cockpit/
    index.ts           assemble la scène, la boucle de rendu et le chargement par étapes
    bridge.ts          le contrat avec l'interface
    context.ts         le contexte partagé par les modules du moteur (Ctx) et les types des pièces
    space/             orbites (calcul pur), matériaux des planètes (shaders), étoiles, soleil, système
    cabin/             cabine, planche, consoles, détails, lumières, mains, usure, tête du pilote
    flight/            le vol (flight.ts) et le tableau de vol (pilot.ts)
    controls/          les commandes et l'appui des doigts sur les boutons
    orrery/            la maquette des planètes (modèle et commande)
    printer/           le ruban de l'imprimante (dossier, contact)
    tours/             le metteur en scène des visites et l'affichage de la tour sur la vitre
    projects/          un dossier par projet (planet.ts, tour.ts) et le registre
    input/             clics et clavier
    render/            envoi des textures à la carte graphique pendant le chargement
    lib/               animations, textures, géométrie, gardes de type Three.js
build/staticContent.ts la version sans JavaScript et les données structurées, écrites dans index.html
tests/                 mêmes dossiers que src/
tools/                 bake_wear.py (usure, Blender), smooth_hands.py (lissage des mains)
public/assets/         polices, modèles de main, matières usées, captures des projets
docs/                  A_FAIRE.md, CRITIQUE.md
```

## Quelques choix

- **Planètes** : la géographie de chaque planète est l'identité du projet (le cahier et le graphe de
  Nexus, le tableau de Crible). L'éclairage est calculé dans un shader : terminateur adouci,
  atmosphère, et l'encre colorée qui luit sur la face de nuit.
- **Matières usées** : les pièces fixes passent dans Blender (Cycles), qui biseaute les arêtes et cuit
  trois images : la peinture écaillée sur les arêtes vives, la saleté dans les creux, l'ombre ambiante.
  Pour refaire le calcul : ouvrir la page avec `?export`, enregistrer le résultat de
  `window.__exportWear()` dans `scratch/wear-in.glb`, puis
  `blender -b --factory-startup -P tools/bake_wear.py -- 2048 32`.
- **Détails** : vis, rivets, joint de hublot, poignées et câbles (`cockpit/cabin/details.ts`), fusionnés
  par matériau, passent eux aussi par le calcul d'usure.
- **Mains** : modèles WebXR lissés dans Blender, gant en cuir grainé, gantelet évasé et bague de
  poignet pleine sur une manche en toile.
- **Moteur de rendu** : WebGL. Le moteur WebGPU de Three.js a été essayé ; sur une puce Intel UHD 620,
  il était plus lent, même dans son mode WebGL 2.
- **Visites** : elles vont au rythme du visiteur. « Suivant » finit d'écrire la phrase puis passe à la
  suivante, « Passer la visite » va à la fin.

Paramètres d'adresse utiles : `?noboot` (sans la séquence d'allumage), `?nowear` (couleurs unies).

## Licences

Code sous licence MIT (voir `LICENSE`). Polices Barlow Condensed, IBM Plex Mono et Instrument Sans
(SIL OFL, dans `public/assets/fonts`). Modèles de main : WebXR Input Profiles (W3C Software and Document
License, dans `public/assets/hands`). Bruit simplexe 3D : Ian McEwan, Ashima Arts (MIT).

# Portfolio — critique

Écrite le 2026-12-16, après la remise à niveau (branche `nettoyage`, commits `6efac78` à `8ff2e43`).
Rien n'est poussé sur GitHub : le site en ligne est encore l'ancienne version. Les corrections
viendront ensuite, dans l'ordre que tu choisiras.

## En bref

Le portfolio est ambitieux et bien pensé dans le détail : un seul fichier de contenu nourrit le
cockpit, le portfolio classique et la page sans JavaScript ; le moteur est chargé seulement si on veut
la 3D ; tout le coût de la première image est payé pendant l'écran de chargement. Le code est
maintenant rangé en couches que le lint fait respecter, et ajouter ou retirer un projet ne touche plus
que deux endroits.

Le cockpit a été parcouru pour la première fois dans un vrai navigateur après la refonte (domaine 1) :
tout fonctionne, sans aucune erreur. Restent trois problèmes avant tout le reste :

1. ~~**Le texte de Mercato enfreint ta règle « ne plus parler des tests »**~~ : corrigé (domaine 2).
2. **La 3D pèse 9,4 Mo**, dont un modèle de 6,1 Mo qui n'est pas compressé.
3. **Le cockpit tourne à 40 images par seconde** sur ta puce Intel UHD 620, pas 60.

## Ce que la remise à niveau a fait

| Lot              | Commit    | Contenu                                                                                                                                                                          |
| ---------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Eur and K retiré | `6efac78` | fiche, planète, visite, captures                                                                                                                                                 |
| Outillage        | `6803502` | ESLint strict typé, Prettier, knip, Vitest, TypeScript 6.0 (comme les 4 autres projets). JS et CSS compilés identiques après formatage.                                          |
| Lint             | `eb02cbb` | 78 erreurs → 0 : gardes de type Three.js (`lib/three.ts`), `required()` à la place des `!`, état React ajusté au rendu au lieu des effets                                        |
| Rangement        | `58981a6` | `app`, `site`, `cockpit`, `shared`, `content` ; clé `footpoloy` → `mercato`                                                                                                      |
| Architecture     | `91ee924` | un dossier par projet et registre `PROJECT_SCENES` ; `space.ts` découpé ; entrées et envoi des textures sortis de `index.ts` ; contrat `bridge.ts` ; couches imposées par ESLint |
| Interface        | `90d941c` | reducer `cockpitState` et hook `useCockpit`, commandes typées, page classique en composants, CSS en 6 fichiers (CSS compilé identique)                                           |
| Tests, CI        | `bb8a979` | plugin de build sorti de `vite.config.ts` (HTML produit identique), 26 tests, code mort retiré, CI qui vérifie avant de publier                                                  |
| Docs             | `8ff2e43` | README (architecture), `docs/`                                                                                                                                                   |

`npm run check` passe : types, lint sans avertissement, format, knip, 26 tests.

## Ce qui est solide

- **Un seul contenu.** `content/profile.ts` alimente le portfolio classique, les rubans imprimés, la
  page sans JavaScript et les données structurées (`build/staticContent.ts`). Rien n'est recopié.
- **La 3D est facultative.** Arrivé par `#classique`, on ne télécharge pas le moteur ; sans WebGL, le
  portfolio classique prend la main (`app/useCockpit.ts`).
- **Le chargement est honnête.** Les étapes affichées sont les vraies ; les shaders sont compilés et les
  textures envoyées une par une pendant l'écran de chargement (`cockpit/render/warmup.ts`), dont le
  dessin tourne dans un worker et ne se fige pas.
- **Le temps est simulé** (`cockpit/lib/tween.ts`) : `prefers-reduced-motion` raccourcit chaque
  animation, et le cockpit peut être figé ou avancé pas à pas.
- **Les planètes sont dessinées, pas téléchargées** : une carte peinte au canevas et un shader.
  Aucune image de plus pour quatre planètes.
- **Les polices sont servies par le site**, avec leurs licences ; aucune requête vers un service tiers,
  aucun traceur.
- **Le partage est soigné** : titre, description, image Open Graph, adresse canonique, fiche schema.org.

## Problèmes, par domaine

Gravité : **grave** (à régler avant de montrer le site), **moyen**, **faible**.

### 1. Vérification — moyen (grave avant le parcours)

- **Parcours du 2026-12-16, après la refonte**, dans Edge en fenêtre, sur ta machine (ANGLE, Intel UHD
  Graphics 620, Direct3D 11) :

  | Étape                                  | Résultat                                                                                                      |
  | -------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
  | Chargement jusqu'au cockpit prêt       | 6,6 à 8,7 s (serveur de développement)                                                                        |
  | Vol libre, sur 5 s                     | 40 images/s, aucune image au-delà de 50 ms, la pire à 33 ms                                                   |
  | Maquette des planètes                  | sort et rentre                                                                                                |
  | Nexus, Crible, Enzball, Mercato        | mise en orbite en 9 à 11 s par le pilote automatique ; visite de 17 à 19 étapes jusqu'au bout ; retour en vol |
  | Dossier, contact                       | le ruban s'imprime                                                                                            |
  | Éjection                               | ouvre le portfolio classique, l'adresse passe à `#classique`                                                  |
  | Arrivée directe sur `#classique`       | le moteur n'est pas téléchargé ; les mains le sont (domaine 5)                                                |
  | Portfolio classique, 1440 px et 390 px | propre aux deux largeurs                                                                                      |
  | Console                                | **aucune erreur, aucun avertissement**                                                                        |

  C'était la première fois que le cockpit tournait sur une vraie carte graphique sous contrôle :
  avant, `docs/A_FAIRE.md` notait qu'il n'avait été vu qu'en rendu logiciel.

- **40 images par seconde, pas 60.** Ta règle demande des animations « parfaitement fluides ». Il n'y a
  aucun à-coup (aucune image au-delà de 50 ms), mais la cadence reste à 40 sur ta puce. La fluidité
  pendant les visites et l'allumage n'a pas été mesurée à part.
- **Le parcours n'est pas dans le dépôt** : il vit dans un script hors du projet. Les crochets qu'il
  utilise (`__manual`, `__pending`, `__ready`, `__dbg`, dans `cockpit/index.ts`) sont, eux, dans le code.
- **Les tests ne couvrent que 1,6 % du code** (67 lignes sur 4 117 dans `src/`). Les 26 tests portent sur
  les parties pures : orbites, animations, état de la page, contenu, page sans JavaScript, logo. Le
  moteur 3D n'a aucun test.

**À faire :** mettre ce parcours dans le dépôt (`tests/e2e/`, `npm run test:e2e`, avec `playwright-core`
comme Crible), et y ajouter la mesure des images pendant une visite.

### 2. Contenu et règles — grave

- **Mercato parle des tests**, contre ta règle n° 3 (« ne plus parler des tests sur le site ni dans
  les démos ») : la fiche (`content/profile.ts`, « vérifié par 92 tests, dont 200 parties jouées par des
  robots ») et la visite (`cockpit/projects/mercato/tour.ts`, étape « Tests », « 92 tests, tous verts »,
  « Chacune est vérifiée par un test »). Le chiffre est faux en plus : Mercato a 103 tests aujourd'hui.
- **Enzball affirme des faits que je n'ai pas vérifiés** : « plateforme de statistiques depuis
  2020-21 », « chaque prévision est figée et signée avant le premier coup d'envoi ». Enzball (`plbet`) est
  hors du chantier ; ces phrases sont à relire avec son état réel.
- **`regles.md` et le cockpit se contredisent.** La règle n° 6 dit que les boutons inactifs parlent des
  compétences ; le commit `b5c6d89` (2026-11-21) les a retirées du cockpit. Il restait d'ailleurs les
  lignes de compétences du ruban (`SKILL_LINES`), inutilisées depuis : retirées dans `bb8a979`.
- ~~**Le nom du dépôt de Mercato**~~ : corrigé le 2026-12-16, le dépôt GitHub s'appelle `mercato` et le
  portfolio y renvoie (lien et nom du fichier exporté dans la visite).

**Corrigé le 2026-12-16 :** plus aucune mention de tests dans le portfolio (fiche de Mercato réécrite,
étape « Tests » retirée de sa visite, Vitest retiré de sa liste de technologies). Le test
`tests/content/noTestsMention.test.ts` refuse désormais toute mention de tests dans les textes affichés.

### 3. Architecture du moteur — moyen

- **`Ctx` est un objet à tout faire.** 44 champs (`cockpit/context.ts`, lignes 96-157) : rendu, scène,
  planètes, cabine, boutons, mains, caméra, lumières, état d'allumage. Chaque module lit et modifie ce
  qu'il veut. L'objet est créé incomplet et affirmé complet (`} as Ctx;`, `cockpit/index.ts:102`), puis
  rempli par `buildSpace`, `buildCabin`… : lire un champ avant son module plante, et rien ne le signale.
  **À faire :** découper `Ctx` par domaine (`render`, `space`, `cabin`, `hands`, `camera`), chaque
  `build…` renvoyant sa partie au lieu d'écrire dans l'objet commun.
- **Les visites font 461 à 590 lignes** (`projects/*/tour.ts`), au-delà de la limite du standard
  (400). Chacune mêle le texte des étapes, l'animation et le dessin de la carte.
  **À faire :** séparer le script (étapes et texte) du dessin.
- **Les commandes internes sont des chaînes.** `controls/commands.ts:18` reçoit `act(key: string)` et
  aiguille sur des préfixes (`"target_"`, `"engage_"`, `"mini_"`, 11 constructions). Une faute de frappe
  passe la compilation. Le contrat avec React est maintenant typé (`CockpitCommand`) ; l'intérieur ne
  l'est pas.
- **Un état global reste au niveau du module** : `skyMaps` (`space/space.ts:32`) garde les cartes des
  planètes d'un cockpit à l'autre, contre la règle du standard.
- **Le moteur ajoute ses éléments à la page.** Le tableau de vol (`flight/pilot.ts`) crée son propre
  HTML, hors de React. C'est assumé et documenté dans `bridge.ts`, mais c'est la seule fuite de la
  frontière moteur / interface.
- **La libération est partielle.** `dispose()` libère le moteur de rendu, les écouteurs et le tableau
  de vol, mais pas les géométries, matériaux et textures.

### 4. Qualité du code — faible

- **`noUncheckedIndexedAccess` donne 194 erreurs** (accès `tableau[i]` supposés exister),
  `exactOptionalPropertyTypes` 2. Le standard demande les deux.
- **Identifiants en français par endroits** dans le moteur (`nom`, `visite`, `periode`), contre la
  règle « identifiants en anglais, textes en français ».
- **`window.__dbg` expose tout le moteur** en production. Sans danger (le site n'a ni compte ni
  données), mais inutile pour le visiteur.

### 5. Performance et poids — moyen

| Ce qu'on télécharge              | Poids                                |
| -------------------------------- | ------------------------------------ |
| Page, React et CSS               | 6 + 240 + 13 Ko (≈ 83 Ko compressés) |
| Moteur et Three.js, à la demande | 114 + 706 Ko (≈ 221 Ko compressés)   |
| Matières usées (`assets/wear`)   | 8,0 Mo, dont `cockpit.glb` 6,1 Mo    |
| Mains                            | 0,93 Mo                              |
| Polices                          | 0,28 Mo                              |

- **`cockpit.glb` n'est pas compressé.** Une compression de maillage (meshopt ou Draco, avec
  `gltf-transform`) divise habituellement ce poids par 5 à 10. C'est le plus gros gain possible.
- **Les mains sont préchargées même sans 3D.** `index.html` (lignes 33-34) les annonce en `preload` :
  arrivé par `#classique`, on télécharge quand même 0,93 Mo inutile.
- **La carte détaillée d'une planète occupe 32 Mo** en mémoire graphique (4096 × 2048). Elle est libérée
  au retour, mais un appareil modeste peut la refuser.
- **L'image de partage pèse 449 Ko** (`og.png`) ; en JPEG, elle tiendrait sous 120 Ko.
- **Rien n'est mesuré** : ni le nombre d'images par seconde, ni le temps jusqu'à la première image
  (voir le domaine 1).

### 6. Accessibilité — moyen

- **Les boutons tactiles du vol sont cachés aux lecteurs d'écran.** Le tableau de vol porte
  `aria-hidden="true"` (`flight/pilot.ts:44`) et contient les boutons « Virer à gauche », « Pousser »,
  « Pilote automatique »… : des éléments qu'on peut atteindre mais que les lecteurs d'écran ne voient
  pas. C'est une erreur ARIA.
- **Le reste est pensé** : commandes du cockpit au clavier (`site/keyboard`), voix de la tour lue par
  les lecteurs d'écran, barre de progression, focus posé sur le titre du portfolio classique, Échap
  pour revenir, mouvements réduits respectés. Les contrastes n'ont pas été mesurés.

### 7. Sécurité et vie privée — faible

- **Pas de politique de sécurité du contenu (CSP).** GitHub Pages ne permet pas d'en-têtes ; une
  balise `<meta http-equiv="Content-Security-Policy">` est possible. Le risque est faible : aucune
  donnée ne vient de l'extérieur.
- **L'adresse e-mail est en clair** dans la page et la page sans JavaScript : elle sera récoltée par les
  robots. C'est le prix d'un lien `mailto:` simple.
- Dépendances : `npm audit` ne signale rien. Les liens externes de la barre du bas ont `rel="noopener"`.

### 8. Expérience et design — moyen

- **Le tableau de vol déborde sur le dossier.** Quand on lit le ruban imprimé (le regard baissé sur la
  planche), les étiquettes des planètes (« ENZBALL 31 100 km », « NEXUS ») et le bandeau orange « NEXUS
  à portée : Entrée pour se mettre en orbite » restent affichés par-dessus le ruban et le panneau
  d'aide, alors que les planètes sont cachées derrière la planche. Vu sur la capture du parcours ;
  le code du tableau de vol (`flight/pilot.ts`) n'a pas été modifié par la refonte, le défaut lui est
  donc antérieur.
- ~~**Le lien du code de Mercato** sur le ruban~~ : corrigé avec le renommage du dépôt.

- **Le poids sur mobile** : 9,4 Mo sur une connexion mobile avant de voir le cockpit. Le lien « Voir le
  portfolio classique » est présent dès l'écran de chargement, ce qui limite le problème.
- **L'allumage part seul au bout de 6 s** si l'écran de chargement ne l'a pas lancé
  (`cockpit/index.ts:204`).
- **La durée des visites** (ta règle : environ 45 secondes) n'a pas été mesurée.
- Ce qui marche bien à l'écran : la tour de contrôle lisible sur la vitre, avec son compteur d'étapes
  et son bouton « Suivant » ; la carte de chaque projet à côté de la planète ; le portfolio classique
  net, au bleu Klein de la marque, sans débordement sur mobile.

### 9. Outillage, CI et documentation — résolu par la remise à niveau

Avant : ni lint, ni formatage, ni test, une CI qui publiait sans rien vérifier, un README qui décrivait
une autre arborescence et disait que les visites « avancent seules » alors que le code dit l'inverse.
Maintenant : `npm run check` en CI sur chaque branche, publication bloquée si la vérification échoue,
Node 24 partout, README à jour.

## Outils et méthodes

| Outil                                                  | Verdict                                                     |
| ------------------------------------------------------ | ----------------------------------------------------------- |
| Three.js, WebGL                                        | Le bon choix ; WebGPU essayé et écarté sur mesure (README). |
| React 19 pour l'interface, moteur sans React           | La bonne séparation ; maintenant imposée par le lint.       |
| Worker + OffscreenCanvas pour le chargement            | Bien vu : l'écran reste fluide pendant la construction.     |
| Canevas peints pour les planètes                       | Léger et fidèle aux projets.                                |
| Blender pour l'usure (`tools/bake_wear.py`)            | Beau rendu, mais 8 Mo non compressés.                       |
| Vite 8, TypeScript 6.0, ESLint, Prettier, knip, Vitest | En place, alignés sur les 4 autres projets.                 |
| Tests                                                  | Parties pures en unitaire ; parcours navigateur hors dépôt. |

## Fichiers supprimés

Avec ton accord (2026-12-16), hors git : `scratch/wear-old/` (7,8 Mo, ancienne usure),
`scratch/wear-in.glb` (5,6 Mo, se refait avec `?export`) et `tsconfig.tsbuildinfo`. Gardé :
`tools/hands-orig/`, les modèles que `tools/smooth_hands.py` lisse. Dans le code, seul le code mort
signalé par knip a été retiré (`SKILL_LINES`, `SLIP_KEYS`, un type inutilisé).

## Décisions qui te reviennent

1. ~~**Textes de Mercato**~~ : fait.
2. **Compétences dans le cockpit** : mettre à jour `regles.md` (règle n° 6) ou les remettre.
3. **Tableau de vol sur le dossier** (domaine 8) : masquer les étiquettes des planètes quand elles
   sont cachées par la planche.
4. **Compression de `cockpit.glb`** et **mains non préchargées** (domaine 5).
5. **Parcours navigateur dans le dépôt** (domaine 1).
6. **Découpage de `Ctx`** (domaine 3) : le plus gros chantier, utile surtout si le cockpit doit encore
   grandir.
7. **Pousser la branche `nettoyage`** et publier : le parcours est vert, c'est possible dès que tu le
   décides (idéalement après le point 1).

/* Tout le contenu du portfolio, en un seul endroit : le portfolio classique, l'écran de
   chargement, les rubans imprimés du cockpit et la version sans JavaScript le lisent ici.
   Rien n'est dupliqué. */

export const GITHUB = "https://github.com/Engoat";
export const LINKEDIN = "https://www.linkedin.com/in/enzo-lowe";
export const EMAIL = "enzoprog25@gmail.com";

export const PERSON = {
  name: "Enzo Dylan Lowe",
  lead: "Élève ingénieur en management des systèmes d'information, 5e année.",
  place: "Cameroun",
  profile: "Je construis des outils qui montrent un calcul pendant qu'il se fait.",
};

type SkillKey = "claude" | "python" | "sql" | "ml" | "web" | "java";
export interface Skill {
  key: SkillKey;
  title: string;
  text: string;
}

export const SKILLS: Skill[] = [
  {
    key: "claude",
    title: "Claude",
    text: "Claude est mon binôme de développement : Claude Code pour écrire et relire du code, l'API Claude dans mes applications. Ce cockpit a été construit avec lui.",
  },
  {
    key: "python",
    title: "Python",
    text: "Back-end et données : API web avec FastAPI, analyse avec pandas, pipelines de collecte et de nettoyage.",
  },
  {
    key: "sql",
    title: "SQL",
    text: "PostgreSQL pour les applications, DuckDB pour l'analyse : Crible fait tourner DuckDB dans le navigateur. Jointures, agrégations, conception de schémas.",
  },
  {
    key: "ml",
    title: "Machine learning",
    text: "Apprentissage supervisé avec scikit-learn : régression, classification, validation croisée, choix des métriques.",
  },
  {
    key: "web",
    title: "TypeScript · React",
    text: "Interfaces en React et TypeScript, construites avec Vite. Nexus, Crible, Mercato et ce portfolio en sont des exemples.",
  },
  {
    key: "java",
    title: "Java",
    text: "Back-end en Java 21 avec Spring Boot 3 : API REST, extraction de texte depuis des fichiers Word et PDF.",
  },
];

export type ProjectKey = "nexus" | "crible" | "enzball" | "mercato";
export interface Project {
  key: ProjectKey;
  name: string;
  text: string;
  slip: string;
  repo: string;
  /** bibliothèques réellement utilisées (package.json du projet) */
  stack: string[];
  /** couleur signature de la marque du projet */
  color: string;
  /** la marque a-t-elle un logo (public/assets/projects/<clé>-icone.svg) ? */
  icon: boolean;
  /** capture de l'application (public/assets/projects) et sa description */
  shot: { src: string; alt: string };
}

export const PROJECTS: Project[] = [
  {
    key: "nexus",
    name: "Nexus",
    text: "Nexus déroule les algorithmes de graphes étape par étape sur un graphe qu'on dessine soi-même, en montrant l'état de chaque structure à chaque étape. Huit algorithmes sont proposés, dont Dijkstra, Bellman-Ford, Prim et Kruskal. Un second atelier simule une file d'attente devant des guichets et calcule le temps d'attente moyen.",
    slip: "Atelier pour apprendre les algorithmes de graphes (8 algorithmes) et simuler des files d'attente.",
    repo: `${GITHUB}/nexus`,
    stack: ["TypeScript", "React", "Vite"],
    color: "#6b2bd9",
    icon: true,
    shot: {
      src: "nexus",
      alt: "Nexus : l'algorithme de Dijkstra en cours sur un graphe de cinq sommets, étape 7 sur 22, avec les invariants vérifiés à cette étape.",
    },
  },
  {
    key: "crible",
    name: "Crible",
    text: "Crible vérifie un fichier CSV ou Excel à partir de règles qu'on écrit (valeur obligatoire, unicité, plage, format…) et montre chaque ligne qui les enfreint. Le fichier ne quitte pas le navigateur, même avec plusieurs millions de lignes. Le résultat s'exporte en rapport.",
    slip: "Contrôle de la qualité d'un fichier CSV ou Excel : règles, lignes en défaut, rapport.",
    repo: `${GITHUB}/crible`,
    stack: ["TypeScript", "React", "Vite", "DuckDB-WASM", "SheetJS"],
    color: "#e8432a",
    icon: true,
    shot: {
      src: "crible",
      alt: "Crible : tableau de bord sur titanic.csv (891 lignes) ; la règle « Age ≥ 0 et ≤ 60 » échoue sur 22 lignes, listées en dessous.",
    },
  },
  {
    key: "enzball",
    name: "Enzball",
    text: "Enzball prévoit le score de chaque match de Premier League, une journée après l'autre. Depuis la journée 16, un modèle LightGBM en deux étapes prévoit d'abord les xG de chaque équipe (forme, style de jeu, effectif), puis ses buts (finition, gardien adverse) ; Dixon-Coles, utilisé jusqu'à la journée 15, reste comme point de comparaison. Chaque prévision est figée avant le premier coup d'envoi. Autour, une plateforme statistique privée : fiche de chaque match, classement mérité selon les xG, bilan des entraîneurs et des gardiens, évolution d'une équipe sur la saison, explorateur sans code, et la Liga.",
    slip: "Prévision des scores de Premier League (LightGBM en deux étapes) et plateforme statistique privée.",
    repo: `${GITHUB}/enzball`,
    stack: ["Python", "pandas", "Polars", "LightGBM", "DuckDB", "FastAPI", "React", "TypeScript"],
    color: "#37003c",
    icon: false,
    shot: {
      src: "enzball",
      alt: "Enzball : prévisions figées de la journée 15 de Premier League. Pour Fulham – Brentford et Ipswich Town – Newcastle United : score prévu et buts attendus, chances de victoire, de nul et de défaite, chances de marquer 0 à 4 buts et plus, et le score final à côté.",
    },
  },
  {
    key: "mercato",
    name: "Mercato",
    text: "Mercato est un jeu de plateau de football pour 2 à 6 joueurs sur un même écran. On achète des clubs, on y construit des centres d'entraînement puis un stade, et on encaisse les loyers. On peut aussi vendre des parts de ses clubs et prêter de l'argent aux autres joueurs.",
    slip: "Jeu de plateau de football, 2 à 6 joueurs : clubs, stades, parts et prêts entre joueurs.",
    repo: `${GITHUB}/mercato`,
    stack: ["TypeScript", "React", "Vite", "Tailwind CSS"],
    color: "#0b3d2e",
    icon: false,
    shot: {
      src: "mercato",
      alt: "Mercato : partie à trois joueurs, le plateau en album de vignettes, les clubs achetés collés à leur place, les paquets de cartes et les dés au centre.",
    },
  },
];

/* « github.com/Engoat/nexus » : l'adresse sans le protocole, pour l'affichage */
export const bare = (url: string) => url.replace(/^https?:\/\//, "");

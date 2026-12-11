/* Tout le contenu du portfolio, en un seul endroit : le portfolio classique, l'écran de
   chargement, les rubans imprimés du cockpit et la version sans JavaScript le lisent ici.
   Rien n'est dupliqué. */

export const GITHUB = "https://github.com/Engoat";
export const LINKEDIN = "https://www.linkedin.com/in/enzo-lowe-3418a93a5";
export const EMAIL = "enzoprog25@gmail.com";

export const PERSON = {
  name: "Enzo Dylan",
  lead: "Élève ingénieur en informatique, 5e année.",
  place: "Cameroun",
  profile: "Je construis des outils qui montrent un calcul pendant qu'il se fait.",
};

export type SkillKey = "claude" | "python" | "sql" | "ml" | "web" | "java";
export interface Skill { key: SkillKey; title: string; text: string }

export const SKILLS: Skill[] = [
  { key: "claude", title: "Claude", text: "Claude est mon binôme de développement : Claude Code pour écrire et relire du code, l'API Claude dans mes applications. Ce cockpit a été construit avec lui." },
  { key: "python", title: "Python", text: "Back-end et données : API web avec FastAPI, analyse avec pandas, pipelines de collecte et de nettoyage." },
  { key: "sql", title: "SQL", text: "PostgreSQL pour les applications, DuckDB pour l'analyse : Crible fait tourner DuckDB dans le navigateur. Jointures, agrégations, conception de schémas." },
  { key: "ml", title: "Machine learning", text: "Apprentissage supervisé avec scikit-learn : régression, classification, validation croisée, choix des métriques." },
  { key: "web", title: "TypeScript · React", text: "Interfaces en React et TypeScript, construites avec Vite. Nexus, Crible, Mercato, Eur and K et ce portfolio en sont des exemples." },
  { key: "java", title: "Java", text: "Back-end en Java 21 avec Spring Boot 3 : API REST, extraction de texte depuis des fichiers Word et PDF." },
];

/* lignes courtes pour le ruban du dossier */
export const SKILL_LINES = ["TypeScript · React · Vite", "Python · FastAPI · pandas", "Java · Spring Boot", "SQL · PostgreSQL", "Git"];

export type ProjectKey = "nexus" | "crible" | "enzball" | "footpoloy" | "eurandk";
export interface Project {
  key: ProjectKey; name: string; text: string; slip: string; repo: string;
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
    text: "Atelier d'algorithmes de graphes et de files d'attente : on dessine un graphe, on choisit un algorithme parmi huit et on le suit étape par étape. Un second atelier simule une file d'attente et en calcule les mesures.",
    slip: "Atelier pour apprendre les algorithmes de graphes (8 algorithmes) et simuler des files d'attente.",
    repo: `${GITHUB}/nexus`,
    stack: ["TypeScript", "React", "Vite"],
    color: "#6b2bd9",
    icon: true,
    shot: { src: "nexus", alt: "Nexus : l'algorithme de Dijkstra en cours sur un graphe de cinq sommets, étape 7 sur 22, avec les invariants vérifiés à cette étape." },
  },
  {
    key: "crible",
    name: "Crible",
    text: "Contrôle de la qualité d'un fichier CSV ou Excel, dans le navigateur : on écrit des règles (douze types), on remonte aux lignes en défaut et on exporte un rapport. Des contrôles pour le machine learning (fuite de cible, écart entre entraînement et test) complètent l'outil.",
    slip: "Contrôle de la qualité d'un fichier CSV ou Excel : règles, lignes en défaut, rapport.",
    repo: `${GITHUB}/crible`,
    stack: ["TypeScript", "React", "Vite", "DuckDB-WASM", "SheetJS"],
    color: "#e8432a",
    icon: true,
    shot: { src: "crible", alt: "Crible : tableau de bord sur titanic.csv (891 lignes) ; la règle « Age ≥ 0 et ≤ 60 » échoue sur 22 lignes, listées en dessous." },
  },
  {
    key: "enzball",
    name: "Enzball",
    text: "Prévision du score de chaque match de Premier League, et plateforme de statistiques depuis 2020-21. Un modèle de Dixon-Coles, réglé sur les seuls matchs déjà joués, donne la probabilité de chaque score. Chaque prévision est figée et signée avant le premier coup d'envoi de la journée. Les données collectées restent privées : seul le code est public.",
    slip: "Prévision des scores de Premier League (Dixon-Coles), figée avant chaque journée.",
    repo: `${GITHUB}/enzball`,
    stack: ["Python", "pandas", "Polars", "DuckDB", "FastAPI", "React", "TypeScript"],
    color: "#0c33ff",
    icon: false,
    shot: { src: "enzball", alt: "Enzball : prévisions de la journée 15 de Premier League, avec pour chaque match les buts attendus, les probabilités de victoire, de nul et de défaite, et les scores les plus probables." },
  },
  {
    key: "footpoloy",
    name: "Mercato",
    text: "Jeu de plateau de football pour 2 à 6 joueurs sur le même écran. On achète des clubs, on y construit des centres d'entraînement puis un stade, on vend jusqu'à 49 % d'un club en parts, on prête de l'argent aux autres joueurs. Le moteur des règles est séparé de l'interface et vérifié par 92 tests, dont 200 parties jouées par des robots.",
    slip: "Jeu de plateau de football, 2 à 6 joueurs : clubs, stades, parts et prêts entre joueurs.",
    repo: `${GITHUB}/footpoloy`,
    stack: ["TypeScript", "React", "Vite", "Tailwind CSS", "Vitest"],
    color: "#0b3d2e",
    icon: false,
    shot: { src: "footpoloy", alt: "Mercato : partie à trois joueurs, le plateau en album de vignettes, les clubs achetés collés à leur place, les paquets de cartes et les dés au centre." },
  },
  {
    key: "eurandk",
    name: "Eur and K",
    text: "Boutique en ligne de maillots de foot rétro et actuels. Le catalogue se filtre par époque, équipe, pays et taille ; chaque fiche montre le maillot devant et dos. Le serveur recalcule les prix et le stock de chaque panier. L'administration gère le catalogue, les photos et les réglages de la boutique. Paiement indisponible.",
    slip: "Boutique de maillots de foot : catalogue, panier vérifié par le serveur, administration.",
    repo: `${GITHUB}/eur-and-k`,
    stack: ["TypeScript", "React", "Vite", "Tailwind CSS", "Hono", "SQLite"],
    color: "#0a326f",
    icon: true,
    shot: { src: "eurandk", alt: "Eur and K : l’accueil, les maillots suspendus à une tringle au-dessus du nom de la boutique en très grandes lettres." },
  },
];

/* « github.com/Engoat/nexus » : l'adresse sans le protocole, pour l'affichage */
export const bare = (url: string) => url.replace(/^https?:\/\//, "");

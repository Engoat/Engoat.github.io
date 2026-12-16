import { ease, span, type Demo } from "./types";

/* Nexus : Dijkstra sur un graphe de six sommets, à l'encre sur le papier quadrillé de l'appli. Le
   parcours est calculé (dijkstraTrace), jamais écrit à la main : chaque étape affichée est exacte. */

const INK = {
  paper: "#fdfdfb",
  grid: "#d7e3f1",
  ink: "#1b3a6b",
  red: "#c62b22",
  violet: "#6b2bd9",
  soft: "#6b7a90",
};

const NODES = ["A", "B", "C", "D", "E", "F"] as const;
type Node = (typeof NODES)[number];
const POS: Record<Node, [number, number]> = {
  A: [80, 220],
  B: [250, 90],
  C: [250, 350],
  D: [440, 140],
  E: [470, 340],
  F: [620, 230],
};
const EDGES: readonly [Node, Node, number][] = [
  ["A", "B", 4],
  ["A", "C", 2],
  ["B", "C", 1],
  ["B", "D", 5],
  ["C", "D", 8],
  ["C", "E", 10],
  ["D", "E", 2],
  ["D", "F", 6],
  ["E", "F", 3],
];

export interface DijkstraStep {
  /** sommet retiré de la file à cette étape (null : état de départ) */
  current: Node | null;
  done: Node[];
  dist: Record<Node, number>;
  prev: Partial<Record<Node, Node>>;
  /** voisins dont la distance a baissé à cette étape */
  improved: Node[];
}

/** le déroulé complet de Dijkstra depuis A : l'état de départ, puis une étape par sommet retiré */
export function dijkstraTrace(): DijkstraStep[] {
  const dist = Object.fromEntries(NODES.map((n) => [n, n === "A" ? 0 : Infinity])) as Record<Node, number>;
  const prev: Partial<Record<Node, Node>> = {};
  const done: Node[] = [];
  const steps: DijkstraStep[] = [{ current: null, done: [], dist: { ...dist }, prev: {}, improved: [] }];
  while (done.length < NODES.length) {
    const u = NODES.filter((n) => !done.includes(n)).reduce((a, b) => (dist[b] < dist[a] ? b : a));
    done.push(u);
    const improved: Node[] = [];
    for (const [a, b, w] of EDGES) {
      const v = a === u ? b : b === u ? a : null;
      if (!v || done.includes(v)) continue;
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        prev[v] = u;
        improved.push(v);
      }
    }
    steps.push({ current: u, done: [...done], dist: { ...dist }, prev: { ...prev }, improved });
  }
  return steps;
}

const TRACE = dijkstraTrace();
const d = (x: number) => (x === Infinity ? "∞" : String(x));

function caption(s: DijkstraStep, i: number) {
  if (!s.current) return "Départ en A : sa distance vaut 0, toutes les autres ∞.";
  const head = `Étape ${i} : ${s.current} est le sommet non visité le plus proche (distance ${s.dist[s.current]}).`;
  if (!s.improved.length) return `${head} Aucun voisin ne gagne de chemin plus court.`;
  return `${head} ${s.improved.map((v) => `${v} passe à ${s.dist[v]}`).join(", ")}.`;
}

export const nexusDemo: Demo = {
  width: 1040,
  height: 440,
  duration: 1.1,
  label: "L'algorithme de Dijkstra sur un graphe de six sommets, A à F, avec le tableau des distances.",
  steps: TRACE.map(caption),
  draw(g, step, k) {
    const s = TRACE[step] ?? TRACE[0];
    const before = TRACE[step - 1] ?? s;
    g.fillStyle = INK.paper;
    g.fillRect(0, 0, 1040, 440);
    g.strokeStyle = INK.grid;
    g.lineWidth = 1;
    for (let x = 0; x <= 1040; x += 24) {
      g.beginPath();
      g.moveTo(x + 0.5, 0);
      g.lineTo(x + 0.5, 440);
      g.stroke();
    }
    for (let y = 0; y <= 440; y += 24) {
      g.beginPath();
      g.moveTo(0, y + 0.5);
      g.lineTo(1040, y + 0.5);
      g.stroke();
    }

    // arêtes : celles de l'arbre des plus courts chemins en violet, la nouvelle se trace pendant l'étape
    for (const [a, b, w] of EDGES) {
      const [x1, y1] = POS[a],
        [x2, y2] = POS[b];
      const inTree = s.prev[b] === a || s.prev[a] === b;
      const isNew = inTree && !(before.prev[b] === a || before.prev[a] === b);
      g.strokeStyle = INK.ink;
      g.lineWidth = 2;
      g.globalAlpha = 0.35;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
      g.globalAlpha = 1;
      if (inTree) {
        const t = isNew ? ease(span(k, 0.2, 0.8)) : 1;
        const [fx, fy] = s.prev[b] === a ? [x1, y1] : [x2, y2];
        const [tx, ty] = s.prev[b] === a ? [x2, y2] : [x1, y1];
        g.strokeStyle = INK.violet;
        g.lineWidth = 6;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(fx, fy);
        g.lineTo(fx + (tx - fx) * t, fy + (ty - fy) * t);
        g.stroke();
      }
      const mx = (x1 + x2) / 2,
        my = (y1 + y2) / 2;
      g.fillStyle = INK.paper;
      g.beginPath();
      g.arc(mx, my, 14, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = INK.ink;
      g.font = '600 15px "IBM Plex Mono"';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(w), mx, my + 1);
    }

    // sommets : visités pleins, le courant cerclé de rouge, sa distance dessous
    for (const n of NODES) {
      const [x, y] = POS[n];
      const visited = s.done.includes(n);
      const current = s.current === n;
      g.fillStyle = visited ? INK.ink : INK.paper;
      g.strokeStyle = INK.ink;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, 24, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (current) {
        g.strokeStyle = INK.red;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(x, y, 24 + 10 * ease(span(k, 0, 0.4)), 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = visited ? INK.paper : INK.ink;
      g.font = '700 22px "Barlow Condensed"';
      g.fillText(n, x, y + 1);
      const changed = s.improved.includes(n);
      g.globalAlpha = changed ? span(k, 0.4, 0.9) : 1;
      g.font = '600 14px "IBM Plex Mono"';
      const label = d(s.dist[n]),
        lw = g.measureText(label).width + 12;
      g.fillStyle = INK.paper;
      g.strokeStyle = changed ? INK.red : INK.grid;
      g.lineWidth = 1.5;
      g.beginPath();
      g.roundRect(x - lw / 2, y + 32, lw, 21, 10);
      g.fill();
      g.stroke();
      g.fillStyle = changed ? INK.red : INK.soft;
      g.fillText(label, x, y + 43);
      g.globalAlpha = 1;
    }

    // le tableau des distances, comme le panneau de l'appli
    const tx = 730,
      ty = 46;
    g.fillStyle = "#fff";
    g.strokeStyle = INK.grid;
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(tx, ty, 270, 350, 8);
    g.fill();
    g.stroke();
    g.textAlign = "left";
    g.fillStyle = INK.violet;
    g.font = '600 13px "IBM Plex Mono"';
    g.fillText("DIJKSTRA DEPUIS A", tx + 20, ty + 28);
    g.fillStyle = INK.soft;
    g.font = '500 13px "IBM Plex Mono"';
    g.fillText("sommet   distance   via", tx + 20, ty + 62);
    NODES.forEach((n, i) => {
      const y = ty + 96 + i * 40;
      const changed = s.improved.includes(n);
      if (s.current === n) {
        g.fillStyle = "#fbe9e7";
        g.fillRect(tx + 8, y - 16, 254, 32);
      }
      g.fillStyle = s.done.includes(n) ? INK.ink : INK.soft;
      g.font = '700 17px "IBM Plex Mono"';
      g.fillText(n, tx + 26, y);
      g.fillStyle = changed ? INK.red : INK.ink;
      g.fillText(d(s.dist[n]), tx + 112, y);
      g.fillStyle = INK.soft;
      g.font = '500 16px "IBM Plex Mono"';
      g.fillText(s.prev[n] ?? "–", tx + 214, y);
    });
  },
};

/* Le plateau de Mercato, dessiné au canevas : partagé par la visite du cockpit et la démo du
   portfolio classique. Les chiffres viennent du jeu (src/engine/data.ts de Mercato) : Real Madrid à
   400 M€, loyer de 50 M€ nu à 2 000 M€ avec un stade. */

export const MERCATO = {
  gazon: "#14213d",
  gazon2: "#1c2c4f",
  craie: "#f8fafb",
  or: "#ff5a6e",
  encre: "#121a26",
  doux: "#aab6c8",
  liga: "#1d3557",
};

/** la couleur du championnat de chaque case, dans l'ordre du plateau (null : case spéciale) */
const BOARD: readonly (string | null)[] = [
  null,
  "#8B5A2B",
  null,
  "#8B5A2B",
  null,
  null,
  "#7EC8E3",
  null,
  "#7EC8E3",
  "#7EC8E3",
  null,
  "#E75480",
  null,
  "#E75480",
  "#E75480",
  null,
  "#F28C28",
  null,
  "#F28C28",
  "#F28C28",
  null,
  "#D62828",
  null,
  "#D62828",
  "#D62828",
  null,
  "#F5C518",
  "#F5C518",
  null,
  "#F5C518",
  null,
  "#2E8B57",
  "#2E8B57",
  null,
  "#2E8B57",
  null,
  null,
  "#1D3557",
  null,
  "#1D3557",
];

/** le loyer du Real Madrid selon ce qui y est construit */
export const RENTS: readonly [string, number][] = [
  ["Loyer nu", 50],
  ["1 centre", 200],
  ["2 centres", 600],
  ["3 centres", 1400],
  ["4 centres", 1700],
  ["Stade", 2000],
];

/** la case du Real Madrid, et la case de départ du pion dans les démonstrations (6 + 5 plus tôt) */
export const REAL_MADRID = 39;
export const PAWN_START = 28;

type G = CanvasRenderingContext2D;

/** position de la case i sur un plateau carré de côté s (11 cases par côté, coins compris) */
function cellAt(i: number, x: number, y: number, s: number): [number, number] {
  const u = s / 11,
    side = Math.floor(i / 10),
    k = i % 10;
  if (side === 0) return [x + s - u - k * u, y + s - u];
  if (side === 1) return [x, y + s - u - k * u];
  if (side === 2) return [x + k * u, y];
  return [x + s - u, y + k * u];
}

const SPOTS: Partial<Record<number, [number, number][]>> = {
  1: [[0.5, 0.5]],
  2: [
    [0.28, 0.28],
    [0.72, 0.72],
  ],
  3: [
    [0.25, 0.25],
    [0.5, 0.5],
    [0.75, 0.75],
  ],
  4: [
    [0.28, 0.28],
    [0.72, 0.28],
    [0.28, 0.72],
    [0.72, 0.72],
  ],
  5: [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.5, 0.5],
    [0.25, 0.75],
    [0.75, 0.75],
  ],
  6: [
    [0.28, 0.22],
    [0.72, 0.22],
    [0.28, 0.5],
    [0.72, 0.5],
    [0.28, 0.78],
    [0.72, 0.78],
  ],
};

/** un dé de côté s, face n */
export function pips(g: G, x: number, y: number, s: number, n: number) {
  g.fillStyle = MERCATO.craie;
  g.beginPath();
  g.roundRect(x, y, s, s, 8);
  g.fill();
  g.fillStyle = MERCATO.encre;
  for (const [px, py] of SPOTS[n] ?? []) {
    g.beginPath();
    g.arc(x + px * s, y + py * s, s * 0.09, 0, Math.PI * 2);
    g.fill();
  }
}

/** le plateau : `shown` cases tracées (0 à 40), la case du Real Madrid éclairée si `lit` */
export function drawBoard(g: G, x: number, y: number, s: number, shown: number, lit: boolean) {
  const u = s / 11;
  for (let i = 0; i < Math.min(40, shown); i++) {
    const [cx, cy] = cellAt(i, x, y, s);
    g.fillStyle = i === REAL_MADRID && lit ? "#fff" : MERCATO.craie;
    g.fillRect(cx + 1.5, cy + 1.5, u - 3, u - 3);
    const hex = BOARD[i];
    if (hex) {
      g.fillStyle = hex;
      g.fillRect(cx + 1.5, cy + 1.5, u - 3, u * 0.3);
    } else if (i % 10 === 0) {
      g.fillStyle = MERCATO.or;
      g.fillRect(cx + 1.5, cy + 1.5, u - 3, u - 3);
    }
  }
}

/** le pion sur la case i */
export function drawPawn(g: G, i: number, x: number, y: number, s: number) {
  const u = s / 11;
  const [cx, cy] = cellAt(i, x, y, s);
  g.fillStyle = "#e63946";
  g.strokeStyle = "#fff";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx + u / 2, cy + u * 0.62, u * 0.26, 0, Math.PI * 2);
  g.fill();
  g.stroke();
}

import type { Ctx } from "../../context";
import type { Hud } from "../../tours/hud";
import type { TourScript } from "../types";

/* La fiche de Mercato reprend le jeu : le bleu nuit de l'album, le rouge du tampon, le plateau de
   40 cases et les vrais chiffres de src/engine/data.ts (Real Madrid : 400 M€, loyer de 50 M€
   nu à 2 000 M€ avec un stade). */
const FP = {
  gazon: "#14213d",
  gazon2: "#1c2c4f",
  craie: "#f8fafb",
  or: "#ff5a6e",
  encre: "#121a26",
  doux: "#aab6c8",
  liga: "#1d3557",
};
const font = (w: number, px: number) => `${w} ${Math.round(px * 1.22)}px "Instrument Sans"`;
const titre = (px: number) => `700 ${Math.round(px * 1.22)}px "Barlow Condensed"`;
/* la couleur du championnat de chaque case, dans l'ordre du plateau (null : case spéciale) */
const BOARD: (string | null)[] = [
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
const RENTS: [string, number][] = [
  ["Loyer nu", 50],
  ["1 centre", 200],
  ["2 centres", 600],
  ["3 centres", 1400],
  ["4 centres", 1700],
  ["Stade", 2000],
];
const BRIEF = [
  {
    nom: "Cartes",
    text: "32 cartes Mercato et FIFA : primes, amendes, déplacements, mises aux normes des stades, Relégation. Chacune est vérifiée par un test.",
  },
  {
    nom: "Moteur",
    text: "Les règles vivent dans un moteur à part, sans interface. Avec les mêmes dés, une partie se rejoue à l'identique.",
  },
  {
    nom: "Tests",
    text: "92 tests, dont 200 parties jouées par des robots. Après chaque action, on vérifie qu'aucun argent n'apparaît ni ne disparaît en dehors de la banque.",
  },
  {
    nom: "Sauvegarde",
    text: "La partie se sauvegarde toute seule dans le navigateur, et s'exporte en fichier pour la reprendre ailleurs.",
  },
];

type G = CanvasRenderingContext2D;
/** position de la case i sur un plateau carré de côté s (11 cases par côté, coins compris) */
function cellAt(i: number, x: number, y: number, s: number) {
  const u = s / 11,
    side = Math.floor(i / 10),
    k = i % 10;
  if (side === 0) return [x + s - u - k * u, y + s - u];
  if (side === 1) return [x, y + s - u - k * u];
  if (side === 2) return [x + k * u, y];
  return [x + s - u, y + k * u];
}

function pips(g: G, x: number, y: number, s: number, n: number) {
  g.fillStyle = FP.craie;
  g.beginPath();
  g.roundRect(x, y, s, s, 8);
  g.fill();
  const spots: Record<number, [number, number][]> = {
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
  g.fillStyle = FP.encre;
  for (const [px, py] of spots[n]) {
    g.beginPath();
    g.arc(x + px * s, y + py * s, s * 0.09, 0, Math.PI * 2);
    g.fill();
  }
}

export function createMercatoTour(ctx: Ctx, hud: Hud): TourScript {
  const fresh = () => ({
    on: false,
    board: 0,
    dice: [0, 0] as [number, number],
    pawn: 0,
    card: 0,
    build: 0,
    shares: 0,
    loan: 0,
    brief: -1,
  });
  let c = fresh();
  const anim = (dur: number, fn: (k: number) => void) =>
    ctx.anim.tween(dur, (k) => {
      fn(k);
      hud.state.dirty = true;
    });

  async function run(ok: () => boolean) {
    c.on = true;
    let a = anim(1.6, (k) => {
      c.board = k;
    });
    await hud.say(
      "Bienvenue sur Mercato, un jeu de plateau de football pour 2 à 6 joueurs autour du même écran.",
    );
    if (!ok()) return false;
    await a;
    // les dés roulent, puis le pion avance de 6 + 5 cases jusqu'à… la case 39, le Real Madrid
    a = anim(2.2, (k) => {
      c.dice = k < 0.5 ? [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)] : [6, 5];
      c.pawn = k < 0.5 ? 0 : (k - 0.5) / 0.5;
    });
    await hud.say(
      "On lance les dés et on avance sur 40 cases : 22 clubs répartis en huit championnats, quatre stades et deux équipementiers.",
    );
    if (!ok()) return false;
    await a;
    a = anim(0.8, (k) => {
      c.card = k;
    });
    await hud.say(
      "Un club libre s'achète, ou part aux enchères entre les joueurs. Le Real Madrid coûte 400 M€.",
    );
    if (!ok()) return false;
    await a;
    a = anim(2.0, (k) => {
      c.build = k * RENTS.length;
    });
    await hud.say(
      "Avec tout un championnat, on construit des centres d'entraînement puis un stade : le loyer du Real Madrid passe de 50 à 2 000 M€.",
    );
    if (!ok()) return false;
    await a;
    a = anim(1.4, (k) => {
      c.shares = k;
    });
    await hud.say(
      "On peut vendre jusqu'à 49 % d'un club en parts. Chaque actionnaire touche sa part de chaque loyer.",
    );
    if (!ok()) return false;
    await a;
    a = anim(1.4, (k) => {
      c.loan = k;
    });
    await hud.say(
      "Les joueurs se prêtent de l'argent, au taux et pour la durée qu'ils négocient. Qui ne peut plus payer passe en mode dette, et peut finir en faillite.",
    );
    if (!ok()) return false;
    await a;
    hud.state.title = "MERCATO · EN BREF";
    for (let i = 0; i < BRIEF.length; i++) {
      c.brief = i;
      hud.state.dirty = true;
      await hud.say(BRIEF[i].text);
      if (!ok()) return false;
    }
    return true;
  }

  function drawBoard(g: G, x: number, y: number, s: number) {
    const u = s / 11,
      shown = Math.round(c.board * 40);
    for (let i = 0; i < shown; i++) {
      const [cx, cy] = cellAt(i, x, y, s);
      g.fillStyle = i === 39 && c.card > 0 ? "#fff" : FP.craie;
      g.fillRect(cx + 1.5, cy + 1.5, u - 3, u - 3);
      const hex = BOARD[i];
      if (hex) {
        g.fillStyle = hex;
        g.fillRect(cx + 1.5, cy + 1.5, u - 3, u * 0.3);
      } else if (i % 10 === 0) {
        g.fillStyle = FP.or;
        g.fillRect(cx + 1.5, cy + 1.5, u - 3, u - 3);
      }
    }
    // le pion : de la case 28 à la case 39 (6 + 5)
    if (c.pawn > 0 || c.card > 0) {
      const i = 28 + Math.round(Math.min(1, c.pawn) * 11);
      const [cx, cy] = cellAt(i, x, y, s);
      g.fillStyle = "#e63946";
      g.strokeStyle = "#fff";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(cx + u / 2, cy + u * 0.62, u * 0.26, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    // les dés au centre du plateau
    if (c.dice[0]) {
      const d = u * 1.5;
      pips(g, x + s / 2 - d - 8, y + s / 2 - d / 2, d, c.dice[0]);
      pips(g, x + s / 2 + 8, y + s / 2 - d / 2, d, c.dice[1]);
    }
  }

  function drawBrief(g: G, cx: number, cy: number, cw: number) {
    BRIEF.forEach((b, i) => {
      const y = cy + 104 + i * 52,
        done = i < c.brief || c.brief >= BRIEF.length,
        on = i === c.brief;
      g.fillStyle = on ? FP.or : done ? "#f8fafb" : FP.doux;
      g.font = font(on ? 700 : 600, 19);
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.fillText(`${done ? "✓" : on ? "▸" : "·"} ${b.nom}`, cx + 24, y);
    });
    if (c.brief >= BRIEF.length) return;
    const ox = cx + 210,
      oy = cy + 84,
      w = cw - 230,
      h = 396;
    g.fillStyle = "rgba(0,0,0,.25)";
    g.beginPath();
    g.roundRect(ox, oy, w, h, 10);
    g.fill();
    g.strokeStyle = "rgba(242,193,78,.5)";
    g.lineWidth = 2;
    g.stroke();
    g.textBaseline = "middle";
    g.textAlign = "left";
    if (c.brief === 0) {
      (
        [
          ["MERCATO", "#ff5a6e", "Vente d'un jeune talent au prix fort : reçois 150."],
          [
            "FIFA",
            "#7ec8e3",
            "Audit FIFA des infrastructures : paie 40 par Centre d'entraînement et 115 par Stade.",
          ],
        ] as const
      ).forEach(([deck, col, t], i) => {
        const y = oy + 20 + i * 168;
        g.fillStyle = FP.craie;
        g.beginPath();
        g.roundRect(ox + 20, y, w - 40, 152, 10);
        g.fill();
        g.fillStyle = col;
        g.fillRect(ox + 20, y, w - 40, 36);
        g.fillStyle = FP.encre;
        g.font = titre(22);
        g.fillText(deck, ox + 34, y + 19);
        g.font = font(500, 16);
        const words = t.split(" ");
        let line = "",
          ly = y + 66;
        for (const wd of words) {
          const tt = line ? line + " " + wd : wd;
          if (g.measureText(tt).width > w - 80) {
            g.fillText(line, ox + 34, ly);
            ly += 24;
            line = wd;
          } else line = tt;
        }
        g.fillText(line, ox + 34, ly);
      });
      g.fillStyle = FP.doux;
      g.font = font(400, 14);
      g.fillText("deux des 32 cartes", ox + 20, oy + h - 18);
    } else if (c.brief === 1) {
      g.fillStyle = FP.craie;
      g.font = '500 17px "IBM Plex Mono"';
      [
        "apply(partie, action, rng)",
        "  → nouvelle partie",
        "",
        "même graine du hasard",
        "  → même partie, coup pour coup",
      ].forEach((l, i) => g.fillText(l, ox + 20, oy + 40 + i * 34));
      g.fillStyle = FP.or;
      g.font = font(600, 17);
      g.fillText("Moteur : TypeScript, sans interface", ox + 20, oy + 260);
      g.fillStyle = FP.doux;
      g.fillText("Interface : React, à part", ox + 20, oy + 292);
    } else if (c.brief === 2) {
      g.fillStyle = FP.or;
      g.font = titre(72);
      g.fillText("92", ox + 20, oy + 70);
      g.fillStyle = FP.craie;
      g.font = font(600, 20);
      g.fillText("tests, tous verts", ox + 110, oy + 74);
      g.fillStyle = FP.or;
      g.font = titre(72);
      g.fillText("200", ox + 20, oy + 170);
      g.fillStyle = FP.craie;
      g.font = font(600, 20);
      g.fillText("parties de robots", ox + 162, oy + 174);
      g.fillStyle = FP.doux;
      g.font = font(400, 17);
      g.fillText("aucun argent créé hors de la banque", ox + 20, oy + 250);
      g.fillText("stock de constructions respecté", ox + 20, oy + 280);
      g.fillText("parts jamais au-delà de 49 %", ox + 20, oy + 310);
    } else {
      g.fillStyle = FP.craie;
      g.beginPath();
      g.roundRect(ox + 20, oy + 30, w - 40, 84, 8);
      g.fill();
      g.fillStyle = FP.encre;
      g.font = font(700, 19);
      g.fillText("Reprendre la partie", ox + 36, oy + 58);
      g.fillStyle = "#4a5667";
      g.font = font(400, 16);
      g.fillText("sauvegarde automatique", ox + 36, oy + 88);
      g.fillStyle = FP.craie;
      g.font = '500 18px "IBM Plex Mono"';
      g.fillText("footpoloy-tour-41.json", ox + 20, oy + 170);
      g.fillStyle = FP.doux;
      g.font = font(400, 16);
      g.fillText("export et import d'une partie", ox + 20, oy + 200);
    }
  }

  function drawCard(g: G, W: number) {
    if (!c.on) return;
    const cw = 650,
      ch = 500,
      cx = W - cw - 60,
      cy = 100;
    g.beginPath();
    g.roundRect(cx, cy, cw, ch, 12);
    g.clip();
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? FP.gazon2 : FP.gazon;
      g.fillRect(cx + (i * cw) / 9, cy, cw / 9 + 1, ch);
    }
    g.fillStyle = "rgba(0,0,0,.3)";
    g.fillRect(cx, cy, cw, 64);
    g.fillStyle = FP.or;
    g.font = titre(34);
    g.textBaseline = "middle";
    g.textAlign = "left";
    g.fillText("MERCATO", cx + 24, cy + 34);
    g.fillStyle = FP.doux;
    g.font = font(600, 16);
    g.textAlign = "right";
    g.fillText("2 à 6 joueurs · même écran", cx + cw - 22, cy + 34);
    g.textAlign = "left";
    if (c.brief >= 0) {
      drawBrief(g, cx, cy, cw);
      return;
    }

    drawBoard(g, cx + 24, cy + 86, 300);

    const rx = cx + 350,
      rw = cw - 374;
    if (c.card > 0) {
      g.globalAlpha = Math.min(1, c.card);
      const ry = cy + 86;
      g.fillStyle = FP.craie;
      g.beginPath();
      g.roundRect(rx, ry, rw, 260, 10);
      g.fill();
      g.fillStyle = FP.liga;
      g.fillRect(rx, ry, rw, 64);
      g.fillStyle = "#fff";
      g.font = titre(26);
      g.textAlign = "center";
      g.fillText("REAL MADRID", rx + rw / 2, ry + 24);
      g.font = font(500, 13);
      g.fillText("La Liga · 400 M€", rx + rw / 2, ry + 49);
      g.textAlign = "left";
      RENTS.forEach(([n, v], i) => {
        const y = ry + 86 + i * 28,
          built = c.build >= i + 0.5 && i > 0;
        if (built) {
          g.fillStyle = "rgba(242,193,78,.35)";
          g.fillRect(rx + 8, y - 13, rw - 16, 26);
        }
        g.fillStyle = FP.encre;
        g.font = font(i === 5 ? 700 : 500, 15);
        g.fillText(n, rx + 16, y);
        g.textAlign = "right";
        g.fillText(`${String(v).replace(/\B(?=(\d{3})+$)/, " ")} M€`, rx + rw - 16, y);
        g.textAlign = "left";
      });
      g.globalAlpha = 1;
    }
    // les parts : 49 % au plus, vendues à un autre joueur
    if (c.shares > 0) {
      const sy = cy + 360,
        k = Math.min(1, c.shares);
      g.fillStyle = FP.craie;
      g.font = font(600, 15);
      g.fillText("Parts du Real Madrid", rx, sy);
      g.fillStyle = "#e63946";
      g.fillRect(rx, sy + 14, rw * (1 - 0.3 * k), 24);
      g.fillStyle = "#4dabf7";
      g.fillRect(rx + rw * (1 - 0.3 * k), sy + 14, rw * 0.3 * k, 24);
      g.fillStyle = "#fff";
      g.font = font(700, 14);
      g.fillText(`${Math.round(100 - 30 * k)} %`, rx + 8, sy + 26);
      if (k > 0.6) g.fillText("30 %", rx + rw * 0.7 + 8, sy + 26);
    }
    // un prêt entre joueurs
    if (c.loan > 0) {
      const ly = cy + 420;
      g.globalAlpha = Math.min(1, c.loan * 1.5);
      g.fillStyle = "rgba(0,0,0,.3)";
      g.beginPath();
      g.roundRect(rx, ly, rw, 60, 8);
      g.fill();
      g.fillStyle = FP.or;
      g.font = font(700, 16);
      g.fillText("Prêt : 300 M€ à 10 %", rx + 12, ly + 20);
      g.fillStyle = FP.craie;
      g.font = font(500, 14);
      g.fillText("à rembourser : 330 M€", rx + 12, ly + 42);
      g.globalAlpha = 1;
    }
  }

  return {
    key: "mercato",
    steps: 6 + BRIEF.length,
    reset() {
      c = fresh();
    },
    run,
    finish() {
      c = { ...fresh(), on: true, brief: BRIEF.length };
    },
    stop() {
      c = fresh();
    },
    update() {
      // nothing moves on its own in this tour
    },
    drawCard,
  };
}

import { ease, fr, span, type Demo } from "./types";

/* Enzball : la vraie prévision de Manchester City – Chelsea (journée 15 de 2026-27, figée le
   9 décembre 2026), la même que la visite du cockpit : 2,251 buts attendus contre 1,274, et la
   correction de Dixon-Coles avec le rho du modèle (-0,085). */

// les couleurs de l'application depuis sa refonte : violet de la Premier League (« bleu » = la marque), cyan en accent
const PL = {
  bleu: "#37003c",
  nuit: "#20002b",
  encre: "#1b0820",
  doux: "#5a4b60",
  trait: "#e7e2eb",
  fond: "#f3f1f5",
  vert: "#0fa968",
  cyan: "#00d6e8",
};
const LH = 2.251,
  LA = 1.2743,
  RHO = -0.085;

const poisson = (l: number, k: number) => {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return (Math.exp(-l) * l ** k) / f;
};
const tau = (h: number, a: number) =>
  h === 0 && a === 0
    ? 1 - LH * LA * RHO
    : h === 0 && a === 1
      ? 1 + LH * RHO
      : h === 1 && a === 0
        ? 1 + LA * RHO
        : h === 1 && a === 1
          ? 1 - RHO
          : 1;
/** probabilité du score h-a selon le modèle */
export const scoreProb = (h: number, a: number) => poisson(LH, h) * poisson(LA, a) * tau(h, a);

/** victoire à domicile, nul, victoire à l'extérieur (scores jusqu'à 10 buts) */
export function outcome() {
  let home = 0,
    draw = 0,
    away = 0;
  for (let h = 0; h <= 10; h++)
    for (let a = 0; a <= 10; a++) {
      const p = scoreProb(h, a);
      if (h > a) home += p;
      else if (h === a) draw += p;
      else away += p;
    }
  return { home, draw, away };
}

/** les scores de 0-0 à 5-5, du plus probable au moins probable */
export function rankedScores() {
  const all: { h: number; a: number; p: number }[] = [];
  for (let h = 0; h <= 5; h++) for (let a = 0; a <= 5; a++) all.push({ h, a, p: scoreProb(h, a) });
  return all.sort((x, y) => y.p - x.p);
}

const TOP = rankedScores();
const BEST = TOP[0] ?? { h: 0, a: 0, p: 0 };
const MAXP = BEST.p;
const OUT = outcome();
const pct = (p: number) => `${fr(p * 100)} %`;

export const enzballDemo: Demo = {
  width: 1040,
  height: 440,
  duration: 1.4,
  label:
    "La grille des scores de Manchester City – Chelsea, de 0-0 à 5-5, et les chances de victoire, nul et défaite.",
  steps: [
    `Manchester City – Chelsea, journée 15, la dernière prévue par Dixon-Coles avant LightGBM : le modèle attend ${fr(LH, 2)} buts de City et ${fr(LA, 2)} de Chelsea.`,
    "Il en tire la probabilité de chaque score, de 0-0 à 5-5 : plus la case est foncée, plus le score est probable.",
    `Le score le plus probable est ${BEST.h}-${BEST.a}, à ${pct(BEST.p)}, devant ${TOP.slice(1, 3)
      .map((s) => `${s.h}-${s.a} (${pct(s.p)})`)
      .join(" et ")}.`,
    `En additionnant les cases : victoire de City à ${Math.round(OUT.home * 100)} %, nul à ${Math.round(OUT.draw * 100)} %, Chelsea à ${Math.round(OUT.away * 100)} %.`,
  ],
  draw(g, step, k) {
    g.fillStyle = PL.fond;
    g.fillRect(0, 0, 1040, 440);
    g.textBaseline = "middle";
    // en-tête du match et buts attendus
    g.fillStyle = PL.encre;
    g.font = '700 28px "Barlow Condensed"';
    g.textAlign = "left";
    g.fillText("MANCHESTER CITY – CHELSEA", 40, 42);
    g.fillStyle = PL.doux;
    g.font = '500 14px "IBM Plex Mono"';
    g.fillText("Premier League · journée 15 · prévision figée le 9 déc. 2026", 40, 72);
    const xg = step === 0 ? ease(span(k, 0, 0.8)) : 1;
    [
      ["City", LH],
      ["Chelsea", LA],
    ].forEach(([n, v], i) => {
      const y = 140 + i * 92;
      g.fillStyle = PL.doux;
      g.font = '500 14px "IBM Plex Mono"';
      g.fillText(`buts attendus · ${String(n)}`, 40, y - 22);
      g.fillStyle = PL.bleu;
      g.font = '700 56px "Barlow Condensed"';
      g.fillText(fr(Number(v) * xg, 2), 40, y + 18);
    });

    // la grille des scores
    if (step >= 1) {
      const gx = 330,
        gy = 134,
        cell = 46;
      g.fillStyle = PL.doux;
      g.font = '500 13px "IBM Plex Mono"';
      g.textAlign = "center";
      g.fillText("buts de Chelsea →", gx + cell * 3, gy - 26);
      for (let i = 0; i <= 5; i++) {
        g.fillText(String(i), gx + cell * i + cell / 2, gy - 8);
        g.fillText(String(i), gx - 14, gy + cell * i + cell / 2);
      }
      const fill = step === 1 ? span(k, 0, 0.9) * 36 : 36;
      for (let h = 0; h <= 5; h++)
        for (let a = 0; a <= 5; a++) {
          if (h * 6 + a >= fill) continue;
          const p = scoreProb(h, a),
            t = p / MAXP;
          g.fillStyle = `rgba(55, 0, 60, ${(0.06 + 0.94 * t).toFixed(3)})`;
          g.fillRect(gx + cell * a + 1, gy + cell * h + 1, cell - 2, cell - 2);
          g.fillStyle = t > 0.45 ? "#fff" : PL.encre;
          g.font = '600 12px "IBM Plex Mono"';
          g.fillText(fr(p * 100), gx + cell * a + cell / 2, gy + cell * h + cell / 2);
        }
      g.save();
      g.translate(gx - 36, gy + cell * 3);
      g.rotate(-Math.PI / 2);
      g.fillStyle = PL.doux;
      g.font = '500 13px "IBM Plex Mono"';
      g.fillText("buts de City →", 0, 0);
      g.restore();
      // le score le plus probable, cerclé
      if (step >= 2) {
        const t = step === 2 ? ease(span(k, 0, 0.6)) : 1;
        g.strokeStyle = PL.cyan;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(
          gx + cell * BEST.a + cell / 2,
          gy + cell * BEST.h + cell / 2,
          cell * 0.62,
          -Math.PI / 2,
          -Math.PI / 2 + t * Math.PI * 2,
        );
        g.stroke();
      }
    }

    // victoire, nul, défaite
    if (step >= 3) {
      const bx = 680,
        by = 140,
        t = ease(span(k, 0, 0.8));
      g.textAlign = "left";
      (
        [
          ["Victoire de City", OUT.home, PL.bleu],
          ["Nul", OUT.draw, PL.doux],
          ["Victoire de Chelsea", OUT.away, PL.nuit],
        ] as const
      ).forEach(([n, p, col], i) => {
        const y = by + i * 84;
        g.fillStyle = PL.encre;
        g.font = '600 16px "Instrument Sans"';
        g.fillText(n, bx, y);
        g.fillStyle = PL.trait;
        g.fillRect(bx, y + 18, 300, 22);
        g.fillStyle = col;
        g.fillRect(bx, y + 18, 300 * p * t, 22);
        g.fillStyle = PL.encre;
        g.font = '700 16px "IBM Plex Mono"';
        g.textAlign = "right";
        g.fillText(`${Math.round(p * 100 * t)} %`, bx + 340, y + 30);
        g.textAlign = "left";
      });
    }
  },
};

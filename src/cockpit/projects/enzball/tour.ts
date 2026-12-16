import type { Ctx } from "../../context";
import type { Hud } from "../../tours/hud";
import type { TourScript } from "../types";

/* La fiche d'Enzball reprend la vraie prévision de la journée 15 de 2026-27, figée le
   9 décembre 2026, la dernière faite par Dixon-Coles : Manchester City – Chelsea, 2,25 buts
   attendus contre 1,27, et la grille des scores qui en découle. Depuis la journée 16, un modèle
   LightGBM en deux étapes prévoit les scores. Les mesures sont celles de docs/prevision.md
   (test 2023-24 → 2025-26, 1 140 matchs ; la référence naïve est la moyenne de ses trois saisons). */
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
  ciel: "#f1e6f4",
};
const font = (w: number, px: number) => `${w} ${Math.round(px * 1.22)}px "Instrument Sans"`;
const LH = 2.251,
  LA = 1.2743;
const MATCHES = [
  ["Fulham", "Brentford"],
  ["Ipswich Town", "Newcastle"],
  ["Liverpool", "Leeds United"],
  ["Manchester City", "Chelsea"],
  ["Arsenal", "Bournemouth"],
  ["Brighton", "Everton"],
];
const poisson = (l: number, k: number) => {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return (Math.exp(-l) * l ** k) / f;
};
/* la correction de Dixon-Coles sur les petits scores, avec le rho du modèle figé (-0,085) :
   elle redonne exactement les probabilités publiées (2-1 : 9,51 %, 1-1 : 9,16 %) */
const RHO = -0.085;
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
const score = (h: number, a: number) => poisson(LH, h) * poisson(LA, a) * tau(h, a);
const pct = (p: number) => (p * 100).toFixed(1).replace(".", ",");
const BRIEF = [
  {
    nom: "Modèle",
    text: "Depuis la journée 16, un modèle LightGBM en deux étapes prend le relais. Il prévoit d'abord les xG de chaque équipe à partir de sa forme, de son style de jeu et de son effectif, puis ses buts, avec sa finition et le gardien adverse. Le score annoncé : les buts attendus, arrondis.",
  },
  {
    nom: "Mesure",
    text: "Évalué journée par journée sur 2023-24 à 2025-26, avec les seuls matchs d'avant : log-loss du score de 2,971, au niveau de Dixon-Coles (2,970) et devant une référence naïve (3,089). Entre les deux modèles, l'écart reste dans la marge du hasard.",
  },
  {
    nom: "Matchs",
    text: "Chaque match a sa fiche : compositions, statistiques des deux équipes, buts, cartons et changements minute par minute, arbitres.",
  },
  {
    nom: "Analyses",
    text: "Des analyses en plus : le classement mérité selon les xG, le bilan des entraîneurs et des gardiens, l'évolution d'une équipe match après match. La Liga y est aussi.",
  },
  {
    nom: "Explorateur",
    text: "Un explorateur répond aux questions sans écrire de code : conditions ET, OU, SAUF, et statistiques calculées à partir des autres.",
  },
  {
    nom: "Privé",
    text: "La plateforme tourne en local et les données collectées restent privées. Seul le code est public.",
  },
];

type G = CanvasRenderingContext2D;
function panel(g: G, x: number, y: number, w: number, h: number) {
  g.fillStyle = "#fff";
  g.beginPath();
  g.roundRect(x, y, w, h, 10);
  g.fill();
  g.strokeStyle = PL.trait;
  g.lineWidth = 2;
  g.stroke();
}
const chip = (g: G, x: number, y: number, t: string) => {
  const tw = g.measureText(t).width + 22;
  g.fillStyle = PL.ciel;
  g.beginPath();
  g.roundRect(x, y - 15, tw, 30, 15);
  g.fill();
  g.fillStyle = PL.nuit;
  g.fillText(t, x + 11, y);
  return tw;
};

export function createEnzballTour(ctx: Ctx, hud: Hud): TourScript {
  const fresh = () => ({
    on: false,
    list: 0,
    sources: 0,
    model: 0,
    grid: 0,
    best: false,
    seal: 0,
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
      c.list = Math.round(k * MATCHES.length);
    });
    await hud.say(
      "Bienvenue sur Enzball. Il prévoit le score de chaque match de Premier League, une journée après l'autre.",
    );
    if (!ok()) return false;
    await a;
    a = anim(1.6, (k) => {
      c.sources = k * 3;
    });
    await hud.say(
      "Les données viennent de sources publiques et gratuites : le site officiel de la Premier League, ESPN et Fantasy Premier League. Understat, en panne depuis le 9 décembre 2026, a fourni l'historique des tirs. Chaque réponse est archivée avant d'être lue.",
    );
    if (!ok()) return false;
    await a;
    a = anim(1.0, (k) => {
      c.model = k;
    }).then(() =>
      anim(2.2, (k) => {
        c.grid = k;
      }),
    );
    await hud.say(
      "Exemple : la journée 15, la dernière prévue par Dixon-Coles. Pour Manchester City – Chelsea, 2,25 buts attendus contre 1,27. Victoire de City à 59 %, nul à 21 %, Chelsea à 20 %.",
    );
    if (!ok()) return false;
    await a;
    c.best = true;
    hud.state.dirty = true;
    await hud.say("Le score le plus probable est 2-1, à 9,5 %, devant 1-1 (9,2 %) et 2-0 (7,5 %).");
    if (!ok()) return false;
    a = anim(1.4, (k) => {
      c.seal = k;
    });
    await hud.say(
      "La prévision est figée avant le premier coup d'envoi : horodatée, signée par son empreinte SHA-256, puis jamais modifiée.",
    );
    if (!ok()) return false;
    await a;
    hud.state.title = "ENZBALL · EN BREF";
    for (let i = 0; i < BRIEF.length; i++) {
      c.brief = i;
      hud.state.dirty = true;
      await hud.say(BRIEF[i].text);
      if (!ok()) return false;
    }
    return true;
  }

  function drawGrid(g: G, x: number, y: number, cell: number) {
    g.fillStyle = PL.doux;
    g.font = font(600, 13);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("Buts de Chelsea →", x + cell * 3, y - 18);
    g.save();
    g.translate(x - 22, y + cell * 3);
    g.rotate(-Math.PI / 2);
    g.fillText("Buts de City →", 0, 0);
    g.restore();
    let best = [0, 0];
    let bp = 0;
    for (let h = 0; h < 6; h++)
      for (let a = 0; a < 6; a++) {
        const p = score(h, a);
        if (p > bp) {
          bp = p;
          best = [h, a];
        }
        const shown = c.grid >= (h * 6 + a + 1) / 36;
        g.fillStyle = shown ? `rgba(55,0,60,${Math.min(1, 0.05 + p * 9)})` : PL.fond;
        g.fillRect(x + a * cell + 2, y + h * cell + 2, cell - 4, cell - 4);
        if (shown && p >= 0.03) {
          g.fillStyle = p > 0.06 ? "#fff" : PL.nuit;
          g.font = font(600, 10);
          g.fillText(pct(p), x + a * cell + cell / 2, y + h * cell + cell / 2);
        }
      }
    if (c.best) {
      g.strokeStyle = PL.cyan;
      g.lineWidth = 5;
      g.strokeRect(x + best[1] * cell, y + best[0] * cell, cell, cell);
    }
  }

  function drawBrief(g: G, cx: number, cy: number, cw: number) {
    BRIEF.forEach((b, i) => {
      const y = cy + 104 + i * 52,
        done = i < c.brief || c.brief >= BRIEF.length,
        on = i === c.brief;
      g.fillStyle = on ? PL.encre : done ? "#0fa968" : "#8a7e90";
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
    panel(g, ox, oy, w, h);
    g.textBaseline = "middle";
    g.textAlign = "left";
    if (c.brief === 0) {
      const box = (y: number, title: string, lines: string[]) => {
        g.fillStyle = PL.ciel;
        g.beginPath();
        g.roundRect(ox + 18, y, w - 36, 118, 8);
        g.fill();
        g.fillStyle = PL.bleu;
        g.font = font(700, 18);
        g.fillText(title, ox + 32, y + 24);
        g.fillStyle = PL.encre;
        g.font = font(500, 15);
        lines.forEach((t, i) => g.fillText(t, ox + 32, y + 56 + i * 24));
      };
      box(oy + 18, "1 · les xG de chaque équipe", [
        "forme récente : xG et buts",
        "style de jeu : statistiques Opta",
        "effectif : valeur FPL du onze",
      ]);
      g.fillStyle = PL.doux;
      g.font = font(700, 20);
      g.textAlign = "center";
      g.fillText("↓", ox + w / 2, oy + 152);
      g.textAlign = "left";
      box(oy + 168, "2 · les buts", [
        "xG prévus à l'étape 1",
        "finition : xGOT ÷ xG",
        "gardien adverse : buts évités",
      ]);
      g.fillStyle = PL.encre;
      g.font = font(700, 17);
      g.fillText("Score annoncé : les buts attendus, arrondis", ox + 18, oy + 330);
      g.fillStyle = PL.doux;
      g.font = font(400, 15);
      g.fillText("et les chances de marquer 0, 1, 2, 3 ou 4+ buts", ox + 18, oy + 358);
    } else if (c.brief === 1) {
      g.fillStyle = PL.doux;
      g.font = font(600, 15);
      g.fillText("Log-loss du score : plus bas, c'est mieux", ox + 18, oy + 30);
      (
        [
          ["LightGBM", 2.971, PL.bleu],
          ["Dixon-Coles", 2.97, "#00d6e8"],
          ["Référence", 3.089, "#a69cae"],
        ] as const
      ).forEach(([n, v, col], i) => {
        const y = oy + 60 + i * 50,
          bw = ((v - 2.8) / 0.35) * (w - 250);
        g.fillStyle = PL.encre;
        g.font = font(600, 16);
        g.fillText(n, ox + 18, y + 16);
        g.fillStyle = col;
        g.fillRect(ox + 140, y, bw, 32);
        g.fillStyle = PL.encre;
        g.font = font(600, 16);
        g.fillText(v.toFixed(3).replace(".", ","), ox + 148 + bw, y + 16);
      });
      g.fillStyle = PL.encre;
      g.font = font(700, 40);
      g.fillText("1 140 matchs", ox + 18, oy + 258);
      g.fillStyle = PL.doux;
      g.font = font(400, 16);
      g.fillText("de 2023-24 à 2025-26, chacun prévu", ox + 18, oy + 300);
      g.fillText("avec les seuls matchs joués avant lui", ox + 18, oy + 326);
    } else if (c.brief === 2) {
      g.fillStyle = PL.encre;
      g.font = font(700, 22);
      g.fillText("Fiche de match", ox + 18, oy + 34);
      g.strokeStyle = PL.trait;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(ox + 30, oy + 96);
      g.lineTo(ox + w - 30, oy + 96);
      g.stroke();
      g.fillStyle = PL.doux;
      g.font = font(600, 13);
      g.fillText("1'", ox + 24, oy + 120);
      g.textAlign = "right";
      g.fillText("90'", ox + w - 24, oy + 120);
      g.textAlign = "left";
      (
        [
          [0.18, PL.bleu],
          [0.42, "#f2c400"],
          [0.63, PL.bleu],
          [0.77, PL.doux],
          [0.88, "#c8102e"],
        ] as const
      ).forEach(([t, col]) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(ox + 30 + t * (w - 60), oy + 96, 9, 0, Math.PI * 2);
        g.fill();
      });
      ["Compositions", "Statistiques des deux équipes", "Minute par minute", "Arbitres"].forEach((t, i) => {
        g.fillStyle = PL.vert;
        g.font = font(700, 18);
        g.fillText("✓", ox + 18, oy + 170 + i * 46);
        g.fillStyle = PL.encre;
        g.font = font(500, 18);
        g.fillText(t, ox + 44, oy + 170 + i * 46);
      });
    } else if (c.brief === 3) {
      g.fillStyle = PL.encre;
      g.font = font(700, 22);
      g.fillText("Analyses", ox + 18, oy + 34);
      [
        "Classement mérité selon les xG",
        "Bilan des entraîneurs",
        "Bilan des gardiens",
        "Évolution d'une équipe",
      ].forEach((t, i) => {
        g.fillStyle = PL.vert;
        g.font = font(700, 18);
        g.fillText("✓", ox + 18, oy + 94 + i * 46);
        g.fillStyle = PL.encre;
        g.font = font(500, 18);
        g.fillText(t, ox + 44, oy + 94 + i * 46);
      });
      g.fillStyle = PL.doux;
      g.font = font(400, 16);
      g.fillText("La Liga aussi, à partir des données d'ESPN.", ox + 18, oy + 300);
    } else if (c.brief === 4) {
      g.font = font(600, 16);
      let y = oy + 36;
      g.fillStyle = PL.doux;
      g.fillText("Les matchs…", ox + 18, y);
      y += 46;
      const x = ox + 18 + chip(g, ox + 18, y, "joués à domicile") + 12;
      g.fillStyle = PL.bleu;
      g.font = font(700, 15);
      g.fillText("ET", x, y);
      g.font = font(600, 16);
      chip(g, x + 34, y, "avec 15 tirs ou plus");
      y += 46;
      g.fillStyle = PL.bleu;
      g.font = font(700, 15);
      g.fillText("SAUF", ox + 18, y);
      g.font = font(600, 16);
      chip(g, ox + 74, y, "en 2020-21");
      y += 76;
      g.fillStyle = PL.doux;
      g.fillText("Une statistique à soi", ox + 18, y);
      y += 42;
      g.fillStyle = PL.fond;
      g.beginPath();
      g.roundRect(ox + 18, y - 20, w - 36, 40, 6);
      g.fill();
      g.fillStyle = PL.encre;
      g.font = '500 17px "IBM Plex Mono"';
      g.fillText("Efficacité = buts / tirs", ox + 30, y);
    } else {
      g.fillStyle = PL.encre;
      g.font = font(700, 22);
      g.fillText("Public", ox + 18, oy + 40);
      g.fillStyle = PL.doux;
      g.font = font(400, 18);
      g.fillText("le code : collecte, modèle, interface", ox + 18, oy + 72);
      g.fillStyle = PL.encre;
      g.font = font(700, 22);
      g.fillText("Privé", ox + 18, oy + 140);
      g.fillStyle = PL.doux;
      g.font = font(400, 18);
      g.fillText("les données collectées, sur le disque local", ox + 18, oy + 172);
      g.fillStyle = PL.bleu;
      g.font = '500 18px "IBM Plex Mono"';
      g.fillText("github.com/Engoat/enzball", ox + 18, oy + 250);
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
    g.fillStyle = PL.fond;
    g.fillRect(cx, cy, cw, ch);
    g.fillStyle = PL.bleu;
    g.fillRect(cx, cy, cw, 64);
    g.fillStyle = "#fff";
    g.font = font(700, 26);
    g.textBaseline = "middle";
    g.textAlign = "left";
    g.fillText("Enzball", cx + 24, cy + 33);
    g.font = font(600, 16);
    g.textAlign = "right";
    g.fillText("Premier League 2026-27 · journée 15", cx + cw - 22, cy + 33);
    g.textAlign = "left";
    if (c.brief >= 0) {
      drawBrief(g, cx, cy, cw);
      return;
    }

    // gauche : la journée, ses matchs, et les sources quand elles arrivent
    const lx = cx + 20,
      ly = cy + 84,
      lw = 290;
    panel(g, lx, ly, lw, 230);
    g.fillStyle = PL.doux;
    g.font = font(600, 13);
    g.fillText("JOURNÉE 15", lx + 14, ly + 20);
    MATCHES.forEach(([h, a], i) => {
      if (i >= c.list) return;
      const y = ly + 50 + i * 30,
        sel = i === 3 && c.grid > 0;
      if (sel) {
        g.fillStyle = PL.ciel;
        g.fillRect(lx + 2, y - 14, lw - 4, 28);
      }
      g.fillStyle = PL.encre;
      g.font = font(sel ? 700 : 500, 16);
      g.fillText(`${h} – ${a}`, lx + 14, y);
    });
    if (c.sources > 0) {
      panel(g, lx, ly + 240, lw, 110);
      ["Site officiel de la PL", "ESPN", "Fantasy Premier League"].forEach((s, i) => {
        if (c.sources < i + 0.3) return;
        const y = ly + 268 + i * 32;
        g.fillStyle = PL.vert;
        g.font = font(700, 18);
        g.fillText("✓", lx + 14, y);
        g.fillStyle = PL.encre;
        g.font = font(500, 17);
        g.fillText(s, lx + 40, y);
      });
    }

    // droite : le modèle, puis la grille des scores
    const rx = cx + 326,
      ry = ly,
      rw = cw - 346;
    if (c.model > 0) {
      panel(g, rx, ry, rw, 346);
      g.fillStyle = PL.encre;
      g.font = font(700, 20);
      g.fillText("Man City – Chelsea", rx + 16, ry + 26);
      const k = Math.min(1, c.model);
      g.fillStyle = PL.bleu;
      g.font = font(700, 24);
      const xg = `${(LH * k).toFixed(2).replace(".", ",")} – ${(LA * k).toFixed(2).replace(".", ",")}`;
      g.fillText(xg, rx + 16, ry + 58);
      const xgW = g.measureText(xg).width;
      g.fillStyle = PL.doux;
      g.font = font(400, 14);
      g.fillText("buts attendus", rx + 26 + xgW, ry + 60);
      if (c.grid > 0) {
        drawGrid(g, rx + 50, ry + 104, 32);
        // 1 / N / 2
        const bars: [string, number][] = [
          ["City", 0.5871],
          ["Nul", 0.212],
          ["Chelsea", 0.2008],
        ];
        let bx = rx + 16;
        const total = rw - 32;
        bars.forEach(([n, p], i) => {
          const bw = total * p * Math.min(1, c.grid * 1.4);
          g.fillStyle = i === 0 ? PL.bleu : i === 1 ? "#a69cae" : "#00d6e8";
          g.fillRect(bx, ry + 304, Math.max(0, bw - 3), 10);
          if (c.grid >= 1) {
            g.fillStyle = i === 1 ? PL.doux : PL.encre;
            g.font = font(600, 13);
            g.textAlign = i === 0 ? "left" : i === 1 ? "center" : "right";
            const tx = i === 0 ? rx + 16 : i === 1 ? rx + rw / 2 + 4 : rx + rw - 16;
            g.fillText(`${n} ${Math.round(p * 100)} %`, tx, ry + 328);
            g.textAlign = "left";
          }
          bx += total * p;
        });
      }
    }

    // le sceau de la prévision figée
    if (c.seal > 0) {
      g.globalAlpha = Math.min(1, c.seal * 1.5);
      const sx = cx + 20,
        sy = cy + ch - 58;
      g.fillStyle = PL.nuit;
      g.beginPath();
      g.roundRect(sx, sy, cw - 40, 48, 8);
      g.fill();
      g.fillStyle = "#fff";
      g.font = font(700, 16);
      g.fillText("Figée le 9 déc. 2026, 20 h 31 UTC", sx + 16, sy + 24);
      g.fillStyle = "#d9b8ff";
      g.font = '500 17px "IBM Plex Mono"';
      g.textAlign = "right";
      g.fillText("sha256 7e4b631ffe679121…", sx + cw - 56, sy + 24);
      g.textAlign = "left";
      g.globalAlpha = 1;
    }
  }

  return {
    key: "enzball",
    steps: 5 + BRIEF.length,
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

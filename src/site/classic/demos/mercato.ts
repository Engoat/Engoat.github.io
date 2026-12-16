import {
  MERCATO as M,
  PAWN_START,
  REAL_MADRID,
  RENTS,
  drawBoard,
  drawPawn,
  pips,
} from "../../../shared/drawings/mercatoBoard";
import { ease, span, type Demo } from "./types";

/* Mercato : le plateau du jeu, les dés, le Real Madrid et son loyer, puis les parts et les prêts. */

const rent = (v: number) => `${String(v).replace(/\B(?=(\d{3})+$)/, " ")} M€`;

export const mercatoDemo: Demo = {
  width: 1040,
  height: 440,
  duration: 1.8,
  label:
    "Le plateau de Mercato, deux dés, la fiche du Real Madrid avec ses loyers, et une partie de ses parts vendue.",
  steps: [
    "Le plateau : 40 cases, 22 clubs répartis en huit championnats, quatre stades et deux équipementiers.",
    "Les dés font 6 et 5 : le pion avance de onze cases, jusqu'au Real Madrid.",
    "Le Real Madrid coûte 400 M€. Avec des centres d'entraînement puis un stade, son loyer passe de 50 à 2 000 M€.",
    "On peut vendre jusqu'à 49 % d'un club en parts, et prêter de l'argent aux autres joueurs.",
  ],
  draw(g, step, k) {
    for (let i = 0; i < 13; i++) {
      g.fillStyle = i % 2 ? M.gazon2 : M.gazon;
      g.fillRect((i * 1040) / 13, 0, 1040 / 13 + 1, 440);
    }
    const bx = 40,
      by = 30,
      s = 380;
    drawBoard(g, bx, by, s, step === 0 ? Math.round(40 * span(k, 0, 0.9)) : 40, step >= 2);
    if (step === 1) {
      const rolling = k < 0.45;
      const d = (s / 11) * 1.5;
      const face = (n: number) => (rolling ? 1 + ((Math.floor(k * 40) * n) % 6) : n === 1 ? 6 : 5);
      pips(g, bx + s / 2 - d - 8, by + s / 2 - d / 2, d, face(1));
      pips(g, bx + s / 2 + 8, by + s / 2 - d / 2, d, face(2));
      drawPawn(g, PAWN_START + Math.round(11 * ease(span(k, 0.5, 1))), bx, by, s);
    } else if (step >= 2) {
      drawPawn(g, REAL_MADRID, bx, by, s);
    }
    g.textBaseline = "middle";
    g.textAlign = "left";
    // la fiche du Real Madrid et ses loyers
    if (step >= 2) {
      const rx = 470,
        ry = 30,
        rw = 250,
        t = step === 2 ? ease(span(k, 0, 0.3)) : 1;
      g.globalAlpha = t;
      g.fillStyle = M.craie;
      g.beginPath();
      g.roundRect(rx, ry, rw, 300, 10);
      g.fill();
      g.fillStyle = M.liga;
      g.fillRect(rx, ry, rw, 70);
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.font = '700 30px "Barlow Condensed"';
      g.fillText("REAL MADRID", rx + rw / 2, ry + 28);
      g.font = '500 15px "Instrument Sans"';
      g.fillText("La Liga · 400 M€", rx + rw / 2, ry + 54);
      g.textAlign = "left";
      const built = step === 2 ? span(k, 0.3, 1) * RENTS.length : RENTS.length;
      RENTS.forEach(([n, v], i) => {
        const y = ry + 96 + i * 34;
        if (i > 0 && built >= i + 0.5) {
          g.fillStyle = "rgba(255,90,110,.22)";
          g.fillRect(rx + 8, y - 15, rw - 16, 30);
        }
        g.fillStyle = M.encre;
        g.font = `${i === 5 ? 700 : 500} 16px "Instrument Sans"`;
        g.fillText(n, rx + 18, y);
        g.textAlign = "right";
        g.fillText(rent(v), rx + rw - 18, y);
        g.textAlign = "left";
      });
      g.globalAlpha = 1;
    }
    // les parts et le prêt
    if (step >= 3) {
      const px = 750,
        t = ease(span(k, 0, 0.7));
      g.fillStyle = M.craie;
      g.font = '600 16px "Instrument Sans"';
      g.fillText("Parts du Real Madrid", px, 60);
      g.fillStyle = "#e63946";
      g.fillRect(px, 78, 250 * (1 - 0.3 * t), 30);
      g.fillStyle = "#4dabf7";
      g.fillRect(px + 250 * (1 - 0.3 * t), 78, 250 * 0.3 * t, 30);
      g.fillStyle = "#fff";
      g.font = '700 15px "IBM Plex Mono"';
      g.fillText(`${Math.round(100 - 30 * t)} %`, px + 10, 94);
      if (t > 0.6) g.fillText("30 %", px + 185, 94);
      g.fillStyle = M.doux;
      g.font = '500 13px "IBM Plex Mono"';
      g.fillText("49 % au plus", px, 128);

      const ly = 180,
        lt = ease(span(k, 0.4, 1));
      g.globalAlpha = lt;
      g.fillStyle = "rgba(0,0,0,.3)";
      g.beginPath();
      g.roundRect(px, ly, 250, 84, 8);
      g.fill();
      g.fillStyle = M.or;
      g.font = '700 18px "Instrument Sans"';
      g.fillText("Prêt : 300 M€ à 10 %", px + 16, ly + 30);
      g.fillStyle = M.craie;
      g.font = '500 15px "Instrument Sans"';
      g.fillText("à rembourser : 330 M€", px + 16, ly + 58);
      g.globalAlpha = 1;
    }
  },
};

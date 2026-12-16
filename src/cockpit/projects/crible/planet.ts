import type { PlanetSpec } from "../types";
import { seeded } from "../../lib/textures";

/* Crible : un tableau de données enroulé autour de la planète. Des colonnes de
   largeurs inégales, des lignes régulières, quelques valeurs ; et, çà et là, une
   cellule vermillon : ce que l'outil retrouve. */
function paintCrible(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#f6f1ec";
  g.fillRect(0, 0, W, H);
  const rnd = seeded(23);
  const cols: [number, number][] = [];
  for (let x = 0; x < W;) {
    const w = 300 + Math.floor(rnd() * 300);
    cols.push([x, Math.min(w, W - x)]);
    x += w;
  }
  const y0 = 260,
    rowH = 128,
    rows = Math.floor((H - 2 * y0) / rowH);
  g.textBaseline = "middle";
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * rowH;
    cols.forEach(([x, w], ci) => {
      if (r === 0) {
        g.fillStyle = "#1c1412";
        g.fillRect(x, y, w, rowH);
        g.fillStyle = "#f6f1ec";
        g.font = '600 52px "IBM Plex Mono"';
        g.fillText(`col_${String(ci + 1).padStart(2, "0")}`, x + 26, y + rowH / 2);
        return;
      }
      const roll = rnd();
      if (roll < 0.1) {
        g.fillStyle = "#e8432a";
        g.fillRect(x, y, w, rowH);
        g.fillStyle = "#fff";
        g.font = '600 54px "IBM Plex Mono"';
        g.fillText(rnd() < 0.5 ? "n/a" : String(-Math.floor(rnd() * 90)), x + 26, y + rowH / 2);
      } else if (roll < 0.22) {
        g.fillStyle = "#c9e2c4";
        g.fillRect(x, y, w, rowH);
      } else if (roll < 0.66) {
        g.fillStyle = "rgba(28,20,18,.8)";
        g.font = '400 54px "IBM Plex Mono"';
        g.fillText((rnd() * (rnd() < 0.5 ? 100 : 9999)).toFixed(rnd() < 0.5 ? 0 : 2), x + 26, y + rowH / 2);
      }
    });
  }
  g.strokeStyle = "rgba(28,20,18,.7)";
  g.lineWidth = 5;
  for (let r = 0; r <= rows; r++) {
    g.beginPath();
    g.moveTo(0, y0 + r * rowH);
    g.lineTo(W, y0 + r * rowH);
    g.stroke();
  }
  cols.forEach(([x]) => {
    g.beginPath();
    g.moveTo(x, y0);
    g.lineTo(x, y0 + rows * rowH);
    g.stroke();
  });
}

// atmosphère : une poussière chaude tirée du vermillon (#E8432A), comme le ciel de Mars ; lumières de nuit : sodium (l'encre colorée)
export const criblePlanet: PlanetSpec = {
  name: "CRIBLE",
  look: { atmo: 0xe9a07e, lights: 0xffa35a, seed: 7.3 },
  radius: 50,
  tilt: [0.2, 0.7, -0.1],
  paint: paintCrible,
};

import type { PlanetSpec } from "../types";
import { seeded } from "../../lib/textures";

/* Enzball : le violet de la Premier League (celui de l'application), tondu en bandes, avec des terrains tracés à la
   craie et, entre eux, des grilles de scores : la probabilité de chaque score, du 0-0 au
   5-5, plus claire quand le score est plus probable. La case la plus probable est cerclée. */
const poisson = (l: number, k: number) => {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return (Math.exp(-l) * l ** k) / f;
};

function pitch(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  g.strokeStyle = "rgba(255,255,255,.92)";
  g.lineWidth = 10;
  g.strokeRect(cx - w / 2, cy - h / 2, w, h);
  g.beginPath();
  g.moveTo(cx, cy - h / 2);
  g.lineTo(cx, cy + h / 2);
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, h * 0.16, 0, Math.PI * 2);
  g.stroke();
  for (const s of [-1, 1]) {
    const x = cx + (s * w) / 2;
    g.strokeRect(Math.min(x, x - s * w * 0.16), cy - h * 0.3, w * 0.16, h * 0.6);
    g.strokeRect(Math.min(x, x - s * w * 0.06), cy - h * 0.13, w * 0.06, h * 0.26);
    g.beginPath();
    g.arc(x - s * w * 0.11, cy, 9, 0, Math.PI * 2);
    g.fillStyle = "#fff";
    g.fill();
  }
  g.beginPath();
  g.arc(cx, cy, 9, 0, Math.PI * 2);
  g.fill();
}

function scoreGrid(g: CanvasRenderingContext2D, x: number, y: number, cell: number, lh: number, la: number) {
  let best = [0, 0, 0];
  for (let h = 0; h < 6; h++)
    for (let a = 0; a < 6; a++) {
      const p = poisson(lh, h) * poisson(la, a);
      if (p > best[2]) best = [h, a, p];
      g.fillStyle = `rgba(255,255,255,${Math.min(0.95, 0.06 + p * 8)})`;
      g.fillRect(x + a * cell + 3, y + h * cell + 3, cell - 6, cell - 6);
    }
  g.strokeStyle = "#00d6e8";
  g.lineWidth = 8;
  g.strokeRect(x + best[1] * cell - 2, y + best[0] * cell - 2, cell + 4, cell + 4);
}

function paintEnzball(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#4a0a52";
  g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 256) {
    g.fillStyle = "rgba(255,255,255,.055)";
    g.fillRect(x, 0, 128, H);
  }
  const rnd = seeded(37);
  for (let i = 0; i < 4; i++) pitch(g, (W * (i + 0.5)) / 4, H / 2 + (i % 2 ? -70 : 70), 860, 540);
  // les grilles de scores, au-dessus et au-dessous des terrains
  for (let i = 0; i < 8; i++) {
    const lh = 0.8 + rnd() * 1.8,
      la = 0.6 + rnd() * 1.4;
    scoreGrid(g, (W * (i + 0.25)) / 8 - 120, i % 2 ? H * 0.17 : H * 0.7, 60, lh, la);
  }
}

// atmosphère : le cyan de l'application, adouci ; lumières de nuit : projecteurs de stade
export const enzballPlanet: PlanetSpec = {
  name: "ENZBALL",
  look: { atmo: 0x8fe3ec, lights: 0xdfe8ff, seed: 3.1 },
  radius: 56,
  tilt: [0.28, 1.4, 0.12],
  paint: paintEnzball,
};

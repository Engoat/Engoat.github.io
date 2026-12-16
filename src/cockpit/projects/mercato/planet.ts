import type { PlanetSpec } from "../types";

/* Mercato : une page d'album de vignettes. Papier gris clair quadrillé, et l'anneau des 40 cases
   du plateau autour de l'équateur : un club acheté est une vignette collée de travers, à la couleur
   de son championnat ; les autres cases restent des emplacements en pointillés. */
const FP_BOARD: (string | null)[] = [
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
/** les cases dont la vignette est collée, sur cette planète (les autres attendent leur acheteur) */
const FP_STUCK = new Set([1, 6, 8, 11, 14, 16, 21, 23, 26, 29, 31, 34, 37, 39]);

function paintMercato(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#dde3e8";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(18,26,38,.07)";
  g.lineWidth = 3;
  for (let x = 0; x < W; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y < H; y += 64) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  // deux bandes bleu nuit, comme la couverture de l'album, aux tropiques
  g.fillStyle = "#14213d";
  g.fillRect(0, H * 0.18, W, 70);
  g.fillRect(0, H * 0.82 - 70, W, 70);
  g.fillStyle = "#d7263d";
  g.fillRect(0, H * 0.18 + 70, W, 14);
  g.fillRect(0, H * 0.82 - 84, W, 14);
  const n = FP_BOARD.length,
    w = W / n,
    top = H / 2 - 190,
    h = 380;
  FP_BOARD.forEach((hex, i) => {
    const x = i * w + 10,
      cw = w - 20;
    if (hex && FP_STUCK.has(i)) {
      g.save();
      g.translate(x + cw / 2, top + h / 2);
      g.rotate(((((i * 37) % 7) - 3) * 1.6 * Math.PI) / 180);
      g.fillStyle = "rgba(18,26,38,.3)";
      g.fillRect(-cw / 2 + 8, -h / 2 + 12, cw, h);
      g.fillStyle = "#fff";
      g.fillRect(-cw / 2, -h / 2, cw, h);
      g.fillStyle = hex;
      g.fillRect(-cw / 2 + 10, -h / 2 + 10, cw - 20, h - 20);
      g.fillStyle = "rgba(255,255,255,.25)";
      g.beginPath();
      g.moveTo(-cw / 2 + 10, -h / 2 + 10);
      g.lineTo(cw / 2 - 10, -h / 2 + 10);
      g.lineTo(-cw / 2 + 10, 0);
      g.fill();
      g.restore();
    } else {
      g.fillStyle = hex ? "rgba(255,255,255,.55)" : "#f8fafb";
      g.fillRect(x, top, cw, h);
      g.setLineDash(hex ? [18, 12] : []);
      g.strokeStyle = hex ?? "rgba(18,26,38,.12)";
      g.lineWidth = hex ? 6 : 2;
      g.strokeRect(x + 3, top + 3, cw - 6, h - 6);
      g.setLineDash([]);
      if (!hex) {
        g.fillStyle = i % 10 === 0 ? "#14213d" : "#d7263d";
        g.beginPath();
        g.arc(x + cw / 2, top + h / 2, 22, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

// atmosphère : le gris bleuté du papier de l'album ; lumières de nuit : rouge du tampon
export const mercatoPlanet: PlanetSpec = {
  name: "MERCATO",
  look: { atmo: 0xc9d6ea, lights: 0xff5a6e, seed: 5.6 },
  radius: 52,
  tilt: [0.22, 3.6, -0.06],
  paint: paintMercato,
};

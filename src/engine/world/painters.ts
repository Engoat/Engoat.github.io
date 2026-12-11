import { seeded } from "../util/textures";

/* Les surfaces des planètes : l'interface réelle de chaque projet, peinte sur une carte
   équirectangulaire de 4096 × 2048. Une planète de plus = un peintre de plus ici. */

/* Nexus : une sphère de papier à grands carreaux, sur laquelle un graphe est tracé
   à l'encre — la page de l'application, enroulée en planète. */
const INK = { paper: "#fdfdfb", ink: "#1b3a6b", red: "#c62b22", blue: "#2a51a3", green: "#19683d" };

function nexusGraph(W: number, H: number) {
  const rnd = seeded(11);
  const nodes: { x: number; y: number }[] = [];
  while (nodes.length < 34) {
    const n = { x: 120 + rnd() * (W - 240), y: H * 0.22 + rnd() * H * 0.56 };
    if (nodes.every((m) => Math.hypot(m.x - n.x, m.y - n.y) > 230)) nodes.push(n);
  }
  // chaque sommet est relié à ses deux plus proches voisins
  const edges: [number, number][] = [], seen = new Set<string>();
  nodes.forEach((a, i) => {
    nodes.map((b, j) => [j, Math.hypot(b.x - a.x, b.y - a.y)] as const).filter(([j]) => j !== i)
      .sort((p, q) => p[1] - q[1]).slice(0, 2).forEach(([j]) => {
        const key = Math.min(i, j) + "-" + Math.max(i, j);
        if (!seen.has(key)) { seen.add(key); edges.push([i, j]); }
      });
  });
  return { nodes, edges };
}

export function paintNexus(g: CanvasRenderingContext2D, W: number, H: number) {
  const { nodes, edges } = nexusGraph(W, H);
  g.fillStyle = "#f1ede2"; g.fillRect(0, 0, W, H);
  const fine = 18;
  for (let y = 0; y <= H; y += fine) {
    const b = Math.round(y / fine) % 4 === 0;
    g.fillStyle = b ? "rgba(128,152,216,.85)" : "rgba(186,201,236,.7)";
    g.fillRect(0, y, W, b ? 3 : 1.5);
  }
  for (let x = 0; x <= W; x += fine * 4) { g.fillStyle = "rgba(186,201,236,.75)"; g.fillRect(x, 0, 1.5, H); }
  g.fillStyle = "rgba(198,43,34,.6)"; g.fillRect(W * 0.62, 0, 5, H);    // le filet de marge
  g.lineCap = "round";
  for (const [i, j] of edges) {
    g.strokeStyle = "rgba(27,58,107,.9)"; g.lineWidth = 9;
    g.beginPath(); g.moveTo(nodes[i].x, nodes[i].y); g.lineTo(nodes[j].x, nodes[j].y); g.stroke();
  }
  const inks = [INK.red, INK.blue, INK.green, INK.paper, INK.blue, INK.green];
  nodes.forEach((n, i) => {
    const fill = inks[i % inks.length];
    g.fillStyle = fill; g.strokeStyle = INK.ink; g.lineWidth = 8;
    g.beginPath(); g.arc(n.x, n.y, 34, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = fill === INK.paper ? INK.ink : INK.paper;
    g.font = '600 40px "IBM Plex Mono"'; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String.fromCharCode(65 + (i % 26)), n.x, n.y + 2);
  });
}

/* Crible : un tableau de données enroulé autour de la planète. Des colonnes de
   largeurs inégales, des lignes régulières, quelques valeurs ; et, çà et là, une
   cellule vermillon : ce que l'outil retrouve. */
export function paintCrible(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#f6f1ec"; g.fillRect(0, 0, W, H);
  const rnd = seeded(23);
  const cols: [number, number][] = [];
  for (let x = 0; x < W;) { const w = 300 + Math.floor(rnd() * 300); cols.push([x, Math.min(w, W - x)]); x += w; }
  const y0 = 260, rowH = 128, rows = Math.floor((H - 2 * y0) / rowH);
  g.textBaseline = "middle";
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * rowH;
    cols.forEach(([x, w], ci) => {
      if (r === 0) {
        g.fillStyle = "#1c1412"; g.fillRect(x, y, w, rowH);
        g.fillStyle = "#f6f1ec"; g.font = '600 52px "IBM Plex Mono"';
        g.fillText(`col_${String(ci + 1).padStart(2, "0")}`, x + 26, y + rowH / 2);
        return;
      }
      const roll = rnd();
      if (roll < 0.1) {
        g.fillStyle = "#e8432a"; g.fillRect(x, y, w, rowH);
        g.fillStyle = "#fff"; g.font = '600 54px "IBM Plex Mono"';
        g.fillText(rnd() < 0.5 ? "n/a" : String(-Math.floor(rnd() * 90)), x + 26, y + rowH / 2);
      } else if (roll < 0.22) {
        g.fillStyle = "#c9e2c4"; g.fillRect(x, y, w, rowH);
      } else if (roll < 0.66) {
        g.fillStyle = "rgba(28,20,18,.8)"; g.font = '400 54px "IBM Plex Mono"';
        g.fillText((rnd() * (rnd() < 0.5 ? 100 : 9999)).toFixed(rnd() < 0.5 ? 0 : 2), x + 26, y + rowH / 2);
      }
    });
  }
  g.strokeStyle = "rgba(28,20,18,.7)"; g.lineWidth = 5;
  for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, y0 + r * rowH); g.lineTo(W, y0 + r * rowH); g.stroke(); }
  cols.forEach(([x]) => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + rows * rowH); g.stroke(); });
}

/* Enzball : le bleu de la Premier League, tondu en bandes, avec des terrains tracés à la
   craie et, entre eux, des grilles de scores : la probabilité de chaque score, du 0-0 au
   5-5, plus claire quand le score est plus probable. La case la plus probable est cerclée. */
const poisson = (l: number, k: number) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return Math.exp(-l) * l ** k / f; };

function pitch(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  g.strokeStyle = "rgba(255,255,255,.92)"; g.lineWidth = 10;
  g.strokeRect(cx - w / 2, cy - h / 2, w, h);
  g.beginPath(); g.moveTo(cx, cy - h / 2); g.lineTo(cx, cy + h / 2); g.stroke();
  g.beginPath(); g.arc(cx, cy, h * 0.16, 0, Math.PI * 2); g.stroke();
  for (const s of [-1, 1]) {
    const x = cx + s * w / 2;
    g.strokeRect(Math.min(x, x - s * w * 0.16), cy - h * 0.3, w * 0.16, h * 0.6);
    g.strokeRect(Math.min(x, x - s * w * 0.06), cy - h * 0.13, w * 0.06, h * 0.26);
    g.beginPath(); g.arc(x - s * w * 0.11, cy, 9, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
  }
  g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
}

function scoreGrid(g: CanvasRenderingContext2D, x: number, y: number, cell: number, lh: number, la: number) {
  let best = [0, 0, 0];
  for (let h = 0; h < 6; h++) for (let a = 0; a < 6; a++) {
    const p = poisson(lh, h) * poisson(la, a);
    if (p > best[2]) best = [h, a, p];
    g.fillStyle = `rgba(255,255,255,${Math.min(0.95, 0.06 + p * 8)})`;
    g.fillRect(x + a * cell + 3, y + h * cell + 3, cell - 6, cell - 6);
  }
  g.strokeStyle = "#00ff85"; g.lineWidth = 8;
  g.strokeRect(x + best[1] * cell - 2, y + best[0] * cell - 2, cell + 4, cell + 4);
}

export function paintEnzball(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#0a2bcc"; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 256) { g.fillStyle = "rgba(255,255,255,.055)"; g.fillRect(x, 0, 128, H); }
  const rnd = seeded(37);
  for (let i = 0; i < 4; i++) pitch(g, W * (i + 0.5) / 4, H / 2 + (i % 2 ? -70 : 70), 860, 540);
  // les grilles de scores, au-dessus et au-dessous des terrains
  for (let i = 0; i < 8; i++) {
    const lh = 0.8 + rnd() * 1.8, la = 0.6 + rnd() * 1.4;
    scoreGrid(g, W * (i + 0.25) / 8 - 120, i % 2 ? H * 0.17 : H * 0.7, 60, lh, la);
  }
}

/* Mercato : une page d'album de vignettes. Papier gris clair quadrillé, et l'anneau des 40 cases
   du plateau autour de l'équateur : un club acheté est une vignette collée de travers, à la couleur
   de son championnat ; les autres cases restent des emplacements en pointillés. */
const FP_BOARD: (string | null)[] = [
  null, "#8B5A2B", null, "#8B5A2B", null, null, "#7EC8E3", null, "#7EC8E3", "#7EC8E3",
  null, "#E75480", null, "#E75480", "#E75480", null, "#F28C28", null, "#F28C28", "#F28C28",
  null, "#D62828", null, "#D62828", "#D62828", null, "#F5C518", "#F5C518", null, "#F5C518",
  null, "#2E8B57", "#2E8B57", null, "#2E8B57", null, null, "#1D3557", null, "#1D3557",
];
/** les cases dont la vignette est collée, sur cette planète (les autres attendent leur acheteur) */
const FP_STUCK = new Set([1, 6, 8, 11, 14, 16, 21, 23, 26, 29, 31, 34, 37, 39]);

export function paintFootpoloy(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = "#dde3e8"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(18,26,38,.07)"; g.lineWidth = 3;
  for (let x = 0; x < W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y < H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // deux bandes bleu nuit, comme la couverture de l'album, aux tropiques
  g.fillStyle = "#14213d";
  g.fillRect(0, H * 0.18, W, 70); g.fillRect(0, H * 0.82 - 70, W, 70);
  g.fillStyle = "#d7263d";
  g.fillRect(0, H * 0.18 + 70, W, 14); g.fillRect(0, H * 0.82 - 84, W, 14);
  const n = FP_BOARD.length, w = W / n, top = H / 2 - 190, h = 380;
  FP_BOARD.forEach((hex, i) => {
    const x = i * w + 10, cw = w - 20;
    if (hex && FP_STUCK.has(i)) {
      g.save();
      g.translate(x + cw / 2, top + h / 2);
      g.rotate(((((i * 37) % 7) - 3) * 1.6 * Math.PI) / 180);
      g.fillStyle = "rgba(18,26,38,.3)"; g.fillRect(-cw / 2 + 8, -h / 2 + 12, cw, h);
      g.fillStyle = "#fff"; g.fillRect(-cw / 2, -h / 2, cw, h);
      g.fillStyle = hex; g.fillRect(-cw / 2 + 10, -h / 2 + 10, cw - 20, h - 20);
      g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath();
      g.moveTo(-cw / 2 + 10, -h / 2 + 10); g.lineTo(cw / 2 - 10, -h / 2 + 10); g.lineTo(-cw / 2 + 10, 0); g.fill();
      g.restore();
    } else {
      g.fillStyle = hex ? "rgba(255,255,255,.55)" : "#f8fafb";
      g.fillRect(x, top, cw, h);
      g.setLineDash(hex ? [18, 12] : []);
      g.strokeStyle = hex ?? "rgba(18,26,38,.12)"; g.lineWidth = hex ? 6 : 2;
      g.strokeRect(x + 3, top + 3, cw - 6, h - 6);
      g.setLineDash([]);
      if (!hex) { g.fillStyle = i % 10 === 0 ? "#14213d" : "#d7263d"; g.beginPath(); g.arc(x + cw / 2, top + h / 2, 22, 0, Math.PI * 2); g.fill(); }
    }
  });
}

/* Eur and K : des tissus de maillots cousus bout à bout (rayures, cerceaux, aplats), et,
   posées dessus, les étiquettes de taille tissées de la boutique. */
export function paintEurandk(g: CanvasRenderingContext2D, W: number, H: number) {
  const stripes = (a: string, b: string, step: number) => (x: number, y: number, w: number, h: number) => {
    g.fillStyle = a; g.fillRect(x, y, w, h);
    g.fillStyle = b; for (let sx = x; sx < x + w; sx += step * 2) g.fillRect(sx, y, step, h);
  };
  const hoops = (a: string, b: string, step: number) => (x: number, y: number, w: number, h: number) => {
    g.fillStyle = a; g.fillRect(x, y, w, h);
    g.fillStyle = b; for (let sy = y; sy < y + h; sy += step * 2) g.fillRect(x, sy, w, step);
  };
  const plain = (a: string) => (x: number, y: number, w: number, h: number) => { g.fillStyle = a; g.fillRect(x, y, w, h); };
  const fabrics = [
    plain("#0a326f"), stripes("#ffffff", "#8ec5ec", 70), plain("#1262c4"), hoops("#ffffff", "#0b7a3e", 60),
    plain("#c1121f"), stripes("#111111", "#c8102e", 80), plain("#f4d225"), hoops("#f26a1b", "#e85e12", 50),
  ];
  // des pièces de tissu en quinconce sur deux rangées de part et d'autre de l'équateur
  const rows = [[0, H * 0.18], [H * 0.18, H * 0.5], [H * 0.5, H * 0.82], [H * 0.82, H]];
  rows.forEach(([y0, y1], r) => {
    let x = r % 2 ? -300 : 0, k = r * 3;
    while (x < W) { const w = 620 + ((k * 137) % 300); fabrics[k % fabrics.length](x, y0, w, y1 - y0); x += w; k++; }
  });
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 4; g.setLineDash([18, 14]);
  for (const [, y] of rows) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.setLineDash([]);
  // les étiquettes de taille
  const rnd = seeded(53), sizes = ["XS", "S", "M", "L", "XL", "XXL"];
  for (let i = 0; i < 26; i++) {
    const w = 210, h = 130, x = rnd() * (W - w), y = H * 0.24 + rnd() * H * 0.52;
    g.fillStyle = "#0a326f"; g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill();
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 4; g.setLineDash([14, 10]);
    g.beginPath(); g.roundRect(x + 12, y + 12, w - 24, h - 24, 6); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#fff"; g.font = '700 78px "Barlow Condensed"'; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(sizes[i % sizes.length], x + w / 2, y + h / 2 + 4);
  }
}

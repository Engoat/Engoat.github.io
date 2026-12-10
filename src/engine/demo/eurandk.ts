import type { Ctx } from "../types";
import type { Hud } from "./hud";
import type { DemoScript } from "./director";

/* La fiche d'Eur and K reprend la boutique : bleu marine du logo, bleu ciel, étiquettes de
   taille tissées, et le vrai panier de la démonstration (maillot du Brésil 1994 en L,
   79 € + 5,90 € de livraison). */
const EK = { marine: "#0a326f", action: "#1262c4", ciel: "#dceeff", cielDoux: "#eef6ff", encre: "#0e1a2b", gris: "#5b6678", trait: "#c9d6e6", brique: "#b8321a", pelouse: "#1d7a46" };
const font = (w: number, px: number) => `${w} ${Math.round(px * 1.22)}px "Instrument Sans"`;
const titre = (px: number) => `700 ${Math.round(px * 1.22)}px "Barlow Condensed"`;
const KITS: [string, string, string][] = [["France", "1998", "#1b3a8c"], ["Brésil", "1994", "#f4d225"], ["Marseille", "1992-93", "#ffffff"], ["Italie", "1990", "#1f5fc4"]];
const BRIEF = [
  { nom: "Administration", text: "Une administration protégée par mot de passe : ajout des maillots, tailles et stock, photos devant et dos, mise en ligne, réglages de la boutique." },
  { nom: "Photos", text: "Chaque photo est reconnue par son contenu, pas par son nom : seuls JPEG, PNG et WebP passent, 8 Mo au plus." },
  { nom: "Sécurité", text: "Mot de passe haché avec scrypt, cookie de session HttpOnly et SameSite=Strict, et quinze minutes d'attente après cinq essais ratés." },
  { nom: "Tests", text: "21 tests couvrent le panier, les prix, les photos et l'accès à l'administration." },
];

type G = CanvasRenderingContext2D;
function panel(g: G, x: number, y: number, w: number, h: number) {
  g.fillStyle = "#fff"; g.beginPath(); g.roundRect(x, y, w, h, 8); g.fill();
  g.strokeStyle = EK.trait; g.lineWidth = 2; g.stroke();
}
/** une étiquette de taille tissée : bord marine, couture pointillée ; barrée si épuisée */
function tag(g: G, x: number, y: number, s: string, state: "libre" | "choisie" | "epuisee", sz = 44) {
  const on = state === "choisie", out = state === "epuisee";
  g.fillStyle = on ? EK.marine : "#fff"; g.beginPath(); g.roundRect(x, y, sz + (s.length > 1 ? 10 : 0), sz, 4); g.fill();
  g.strokeStyle = out ? "#d5dde8" : EK.marine; g.lineWidth = 2.5; g.stroke();
  const w = sz + (s.length > 1 ? 10 : 0);
  if (!out) { g.setLineDash([4, 3]); g.strokeStyle = on ? "rgba(255,255,255,.6)" : "rgba(10,50,111,.35)"; g.lineWidth = 1.2; g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, sz - 8, 2); g.stroke(); g.setLineDash([]); }
  g.fillStyle = on ? "#fff" : out ? "#9aa6b8" : EK.marine; g.font = font(700, 15); g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(s, x + w / 2, y + sz / 2 + 1);
  if (out) { g.strokeStyle = "#9aa6b8"; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 10, y + sz / 2); g.lineTo(x + w - 10, y + sz / 2); g.stroke(); }
  g.textAlign = "left";
  return w;
}
/** un maillot dessiné à plat, comme les exemples de la boutique */
function jersey(g: G, x: number, y: number, s: number, body: string) {
  g.fillStyle = EK.cielDoux; g.fillRect(x, y, s, s * 1.25);
  const u = s / 10;
  g.fillStyle = body; g.strokeStyle = "rgba(10,50,111,.25)"; g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(x + 3.6 * u, y + 2 * u); g.quadraticCurveTo(x + 5 * u, y + 2.8 * u, x + 6.4 * u, y + 2 * u);
  g.lineTo(x + 8.2 * u, y + 2.7 * u); g.lineTo(x + 9.6 * u, y + 4.6 * u); g.lineTo(x + 8.4 * u, y + 5.4 * u); g.lineTo(x + 7.8 * u, y + 4.8 * u);
  g.lineTo(x + 7.8 * u, y + 10.6 * u); g.lineTo(x + 2.2 * u, y + 10.6 * u); g.lineTo(x + 2.2 * u, y + 4.8 * u);
  g.lineTo(x + 1.6 * u, y + 5.4 * u); g.lineTo(x + 0.4 * u, y + 4.6 * u); g.lineTo(x + 1.8 * u, y + 2.7 * u); g.closePath();
  g.fill(); g.stroke();
}

export function createEurandkDemo(ctx: Ctx, hud: Hud): DemoScript {
  const fresh = () => ({ on: false, grid: 0, filters: 0, tags: 0, pick: false, cart: 0, pay: 0, brief: -1 });
  let c = fresh();
  const anim = (dur: number, fn: (k: number) => void) => ctx.anim.tween(dur, (k) => { fn(k); hud.state.dirty = true; });

  async function run(ok: () => boolean) {
    c.on = true;
    let a = anim(1.4, (k) => { c.grid = Math.round(k * KITS.length); });
    await hud.say("Bienvenue chez Eur and K, une boutique en ligne de maillots de foot rétro et actuels.");
    if (!ok()) return false;
    await a;
    a = anim(1.2, (k) => { c.filters = k; });
    await hud.say("Le catalogue se filtre par époque, par club ou sélection, par pays et par taille. La recherche trouve un club, un pays ou une saison.");
    if (!ok()) return false;
    await a;
    a = anim(1.2, (k) => { c.tags = k * 4; });
    await hud.say("Les tailles sont dessinées comme des étiquettes de col tissées. Une taille épuisée reste à sa place, barrée.");
    if (!ok()) return false;
    await a;
    c.pick = true;
    a = anim(1.4, (k) => { c.cart = k; });
    await hud.say("Le navigateur n'envoie que des tailles et des quantités. Le serveur relit chaque prix et chaque stock dans la base, et plafonne la quantité au stock réel.");
    if (!ok()) return false;
    await a;
    a = anim(1.0, (k) => { c.pay = k; });
    await hud.say("Le paiement en ligne n'est pas encore ouvert : la page Commande le dit, avec un message que la boutique règle elle-même.");
    if (!ok()) return false;
    await a;
    hud.state.title = "EUR AND K · EN BREF";
    for (let i = 0; i < BRIEF.length; i++) {
      c.brief = i; hud.state.dirty = true;
      await hud.say(BRIEF[i].text);
      if (!ok()) return false;
    }
    return true;
  }

  function drawBrief(g: G, cx: number, cy: number, cw: number) {
    BRIEF.forEach((b, i) => {
      const y = cy + 92 + i * 64, done = i < c.brief || c.brief >= BRIEF.length, on = i === c.brief;
      g.fillStyle = on ? EK.marine : done ? EK.pelouse : "#8a95a8";
      g.font = font(on ? 700 : 600, 22); g.textAlign = "left"; g.textBaseline = "middle";
      g.fillText(`${done ? "✓" : on ? "▸" : "·"} ${b.nom}`, cx + 26, y);
    });
    if (c.brief >= BRIEF.length) return;
    const ox = cx + 290, oy = cy + 86, w = cw - 314, h = 380;
    panel(g, ox, oy, w, h);
    g.textBaseline = "middle"; g.textAlign = "left";
    if (c.brief === 0) {
      g.fillStyle = EK.marine; g.font = titre(30); g.fillText("Maillots", ox + 18, oy + 34);
      g.fillStyle = EK.gris; g.font = font(500, 15); g.fillText("10 en ligne", ox + 130, oy + 36);
      KITS.forEach(([t, sea, col], i) => {
        const y = oy + 80 + i * 66;
        jersey(g, ox + 18, y - 22, 36, col);
        g.fillStyle = EK.encre; g.font = font(700, 16); g.fillText(t.length > 18 ? t.slice(0, 17) + "…" : t, ox + 66, y - 6);
        g.fillStyle = EK.gris; g.font = font(400, 14); g.fillText(sea, ox + 66, y + 16);
        g.fillStyle = EK.action; g.fillRect(ox + w - 44, y - 10, 20, 20);
        g.fillStyle = "#fff"; g.font = font(700, 13); g.textAlign = "center"; g.fillText("✓", ox + w - 34, y + 1); g.textAlign = "left";
      });
    } else if (c.brief === 1) {
      ([["maillot.jpg", "JPEG", true], ["dos.webp", "WebP", true], ["maillot.png", "en réalité du SVG", false]] as const).forEach(([f, real, okFile], i) => {
        const y = oy + 50 + i * 90;
        g.fillStyle = okFile ? "#e6f4ec" : "#fbe4de"; g.beginPath(); g.roundRect(ox + 18, y - 28, w - 36, 64, 6); g.fill();
        g.fillStyle = EK.encre; g.font = '500 17px "IBM Plex Mono"'; g.fillText(f, ox + 32, y - 6);
        g.fillStyle = okFile ? EK.pelouse : EK.brique; g.font = font(600, 15); g.fillText(okFile ? `accepté (${real})` : `refusé : ${real}`, ox + 32, y + 18);
      });
    } else if (c.brief === 2) {
      g.fillStyle = EK.encre; g.font = '500 16px "IBM Plex Mono"';
      ["scrypt$…$…", "", "Set-Cookie: ek_admin=…", "  HttpOnly; SameSite=Strict", "", "5 essais ratés", "  → 15 min d'attente"].forEach((l, i) => g.fillText(l, ox + 18, oy + 36 + i * 34));
    } else {
      g.fillStyle = EK.marine; g.font = titre(80); g.fillText("21", ox + 18, oy + 80);
      g.fillStyle = EK.encre; g.font = font(600, 20); g.fillText("tests, tous verts", ox + 110, oy + 86);
      g.fillStyle = EK.gris; g.font = font(400, 16);
      ["panier recalculé par le serveur", "stock plafonné", "photo piégée refusée", "session fermée au changement", "de mot de passe"].forEach((l, i) => g.fillText(l, ox + 18, oy + 160 + i * 30));
    }
  }

  function drawCard(g: G, W: number) {
    if (!c.on) return;
    const cw = 650, ch = 500, cx = W - cw - 60, cy = 100;
    g.beginPath(); g.roundRect(cx, cy, cw, ch, 12); g.clip();
    g.fillStyle = "#fff"; g.fillRect(cx, cy, cw, ch);
    // l'en-tête : l'étiquette du logo
    g.fillStyle = "#fff"; g.fillRect(cx, cy, cw, 64);
    g.strokeStyle = EK.marine; g.lineWidth = 3; g.beginPath(); g.roundRect(cx + 20, cy + 12, 190, 40, 6); g.stroke();
    g.fillStyle = EK.marine; g.font = `italic 700 ${Math.round(26 * 1.22)}px "Barlow Condensed"`; g.textBaseline = "middle"; g.textAlign = "left";
    g.fillText("Eur and K", cx + 58, cy + 33);
    jersey(g, cx + 26, cy + 17, 26, EK.marine);
    g.fillStyle = EK.trait; g.fillRect(cx, cy + 64, cw, 2);
    if (c.cart > 0 || c.pay > 0) {
      g.fillStyle = EK.marine; g.beginPath(); g.roundRect(cx + cw - 132, cy + 14, 112, 36, 6); g.fill();
      g.fillStyle = "#fff"; g.font = font(700, 15); g.fillText("Panier  1", cx + cw - 116, cy + 32);
    }
    if (c.brief >= 0) { drawBrief(g, cx, cy, cw); return; }

    // la grille du catalogue
    const gx = cx + 20, gy = cy + 86;
    if (c.filters > 0) {
      g.globalAlpha = Math.min(1, c.filters * 1.5);
      g.fillStyle = EK.cielDoux; g.beginPath(); g.roundRect(gx, gy, 250, 36, 6); g.fill();
      ["Tout", "Rétro", "Actuels"].forEach((t, i) => {
        if (i === 1) { g.fillStyle = EK.marine; g.beginPath(); g.roundRect(gx + 4 + i * 82, gy + 4, 78, 28, 4); g.fill(); }
        g.fillStyle = i === 1 ? "#fff" : EK.marine; g.font = font(600, 14); g.textAlign = "center"; g.fillText(t, gx + 43 + i * 82, gy + 19);
      });
      g.textAlign = "left";
      g.globalAlpha = 1;
    }
    const top = gy + (c.filters > 0 ? 50 : 0);
    KITS.slice(0, c.grid).forEach(([t, sea, col], i) => {
      const x = gx + (i % 2) * 124, y = top + Math.floor(i / 2) * 166;
      jersey(g, x, y, 104, col);
      g.fillStyle = EK.encre; g.font = font(700, 14); g.fillText(t, x, y + 142);
      g.fillStyle = EK.gris; g.font = font(400, 12); g.fillText(sea, x, y + 160);
    });

    // la fiche : étiquettes de taille, puis le panier
    const rx = cx + 300, rw = cw - 320;
    if (c.tags > 0) {
      panel(g, rx, gy, rw, 150);
      g.fillStyle = EK.marine; g.font = titre(28); g.fillText("Brésil", rx + 16, gy + 30);
      g.fillStyle = EK.encre; g.font = font(700, 18); g.fillText("79 €", rx + rw - 70, gy + 30);
      let x = rx + 16;
      (["S", "M", "L", "XL"] as const).forEach((s, i) => {
        if (c.tags < i + 0.5) return;
        x += tag(g, x, gy + 74, s, i === 0 ? "epuisee" : i === 2 && c.pick ? "choisie" : "libre") + 8;
      });
    }
    if (c.cart > 0) {
      const y = gy + 166;
      g.globalAlpha = Math.min(1, c.cart * 1.5);
      panel(g, rx, y, rw, 128);
      const rows: [string, string][] = [["Sous-total", "79 €"], ["Livraison", "5,90 €"], ["Total", "84,90 €"]];
      rows.forEach(([n, v], i) => {
        g.fillStyle = EK.encre; g.font = font(i === 2 ? 700 : 400, 16); g.fillText(n, rx + 16, y + 26 + i * 36);
        g.textAlign = "right"; g.fillText(v, rx + rw - 16, y + 26 + i * 36); g.textAlign = "left";
      });
      g.globalAlpha = 1;
    }
    if (c.pay > 0) {
      const y = gy + 310;
      g.globalAlpha = Math.min(1, c.pay * 1.5);
      g.fillStyle = "#fff"; g.beginPath(); g.roundRect(rx, y, rw, 96, 8); g.fill();
      g.strokeStyle = EK.marine; g.lineWidth = 3; g.stroke();
      g.fillStyle = EK.marine; g.font = `italic 700 ${Math.round(22 * 1.22)}px "Barlow Condensed"`; g.fillText("Paiement indisponible", rx + 16, y + 28);
      g.fillStyle = "#9cbbe6"; g.beginPath(); g.roundRect(rx + 16, y + 52, rw - 32, 32, 6); g.fill();
      g.fillStyle = "#fff"; g.font = font(700, 14); g.textAlign = "center"; g.fillText("Payer 84,90 €", rx + rw / 2, y + 68); g.textAlign = "left";
      g.globalAlpha = 1;
    }
  }

  return {
    key: "eurandk",
    steps: 5 + BRIEF.length,
    reset() { c = fresh(); },
    run,
    finish() { c = { ...fresh(), on: true, brief: BRIEF.length }; },
    stop() { c = fresh(); },
    update() {},
    drawCard,
  };
}

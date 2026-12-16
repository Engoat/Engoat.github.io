import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Ctx, PushButton, SwitchButton } from "../types";
import { mat } from "../util/textures";
import { shadowy, twoGroups } from "../util/geometry";

export const PANEL_TILT = -0.62;

const stripes = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#d8ad18";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#121212";
  for (let i = -W; i < W * 2; i += 48) {
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i + 24, 0);
    c.lineTo(i + 24 - H, H);
    c.lineTo(i - H, H);
    c.fill();
  }
};

/* la planche, inclinée vers le pilote, et ses deux ailes */
export function buildPanel(ctx: Ctx) {
  const { M, tex } = ctx;
  const panel = new THREE.Group();
  panel.position.set(0, -0.31, -0.8);
  panel.rotation.x = PANEL_TILT;
  ctx.cockpit.add(panel);
  ctx.panel = panel;
  ctx.buttons = {};
  ctx.needles = [];
  ctx.gaugeFaces = [];
  ctx.switchGlow = { labels: [], leds: [] };
  ctx.attract = false;
  ctx.attractLeds = [];

  panel.add(shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.46, 0.06, 4, 0.014), M.paint)));
  const wings: Record<-1 | 1, THREE.Group> = { [-1]: new THREE.Group(), 1: new THREE.Group() };
  for (const side of [-1, 1] as const) {
    const wing = wings[side];
    wing.position.set(side * 0.45, 0, 0);
    wing.rotation.y = -side * 0.5;
    panel.add(wing);
    const w = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.46, 0.06, 4, 0.014), M.paint));
    w.position.x = side * 0.22;
    wing.add(w);
  }
  // tablier sous la planche, qui descend jusqu'au plancher
  const kick = shadowy(new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.5, 0.06, 3, 0.012), M.paintDark));
  kick.position.set(0, -0.68, -0.93);
  kick.rotation.x = 0.12;
  ctx.cockpit.add(kick);
  // filets de séparation peints, comme sur les vraies planches
  for (const y of [0.16, -0.07]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.004), mat(0x2c3b39, 0.8));
    l.position.set(0, y, 0.0305);
    panel.add(l);
  }

  /* cadrans analogiques */
  function gauge(
    parent: THREE.Object3D,
    x: number,
    y: number,
    label: string,
    { r = 0.048, max = 10, unit = "" } = {},
  ) {
    const g = new THREE.Group();
    g.position.set(x, y, 0.03);
    parent.add(g);
    const bez = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.009, r + 0.012, 0.02, 56), M.bezel));
    bez.rotation.x = Math.PI / 2;
    g.add(bez);
    const face = tex.canvas(512, 512, (c, W) => {
      c.fillStyle = "#121212";
      c.fillRect(0, 0, W, W);
      c.translate(W / 2, W / 2);
      c.strokeStyle = "#ebe6d6";
      c.fillStyle = "#ebe6d6";
      const a0 = -Math.PI * 1.25,
        span = Math.PI * 1.5;
      for (let i = 0; i <= 40; i++) {
        const a = a0 + (i / 40) * span,
          big = i % 8 === 0,
          mid = i % 4 === 0;
        c.lineWidth = big ? 7 : mid ? 4 : 2.5;
        const r0 = big ? 168 : mid ? 182 : 192;
        c.beginPath();
        c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        c.lineTo(Math.cos(a) * 222, Math.sin(a) * 222);
        c.stroke();
        if (big) {
          c.font = '600 54px "Barlow Condensed"';
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(String(Math.round((i / 40) * max)), Math.cos(a) * 128, Math.sin(a) * 128);
        }
      }
      c.fillStyle = "#b5341f"; // zone rouge en bout d'échelle
      c.beginPath();
      c.arc(0, 0, 222, a0 + span * 0.86, a0 + span, false);
      c.arc(0, 0, 204, a0 + span, a0 + span * 0.86, true);
      c.fill();
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = '700 44px "Barlow Condensed"';
      c.fillStyle = "#d8b25a";
      c.letterSpacing = "3px";
      c.fillText(label, 0, 112);
      if (unit) {
        c.font = '500 30px "Barlow Condensed"';
        c.fillStyle = "#9b978a";
        c.letterSpacing = "0px";
        c.fillText(unit, 0, 66);
      }
    });
    const faceMat = mat(0xffffff, 0.5, 0, {
      map: face,
      emissive: 0xffd9a0,
      emissiveMap: face,
      emissiveIntensity: 0,
    });
    const f = new THREE.Mesh(new THREE.CircleGeometry(r, 56), faceMat);
    ctx.gaugeFaces.push(faceMat);
    f.position.z = 0.0105;
    g.add(f);
    const nd = new THREE.Mesh(
      new THREE.BoxGeometry(r * 0.07, r * 0.86, 0.0015),
      mat(0xf4efe2, 0.35, 0, { emissive: 0x302a20 }),
    );
    nd.geometry.translate(0, r * 0.33, 0);
    nd.position.z = 0.0118;
    g.add(nd);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.13, r * 0.13, 0.004, 20), M.black);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.013;
    g.add(cap);
    const glass = new THREE.Mesh(
      new THREE.CircleGeometry(r + 0.002, 56),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.02,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
      }),
    );
    glass.position.z = 0.0145;
    g.add(glass);
    ctx.needles.push({
      nd,
      base: -2.0 + Math.random() * 2.6,
      phase: Math.random() * 10,
      speed: 0.4 + Math.random() * 0.5,
    });
  }
  gauge(panel, -0.34, 0.06, "PRESS", { unit: "kPa ×10" });
  gauge(panel, 0.34, 0.06, "O₂", { max: 100, unit: "%" });
  gauge(panel, -0.34, -0.15, "BAT", { max: 30, unit: "V" });
  gauge(panel, 0.34, -0.15, "TEMP", { max: 40, unit: "°C" });
  gauge(wings[-1], -0.2, 0.06, "CAP", { r: 0.068, max: 360, unit: "°" });
  gauge(wings[1], 0.2, 0.06, "VITESSE", { r: 0.068, max: 20, unit: "km/s" });

  /* boutons-poussoirs lumineux à la manière des Korry d'aviation : légende gravée,
     éteinte au repos, allumée quand la fonction est active */
  function korry(
    parent: THREE.Object3D,
    key: string,
    x: number,
    y: number,
    lines: string[],
    { w = 0.09, h = 0.062, lit = "#ffb143", striped = false, attract = false } = {},
  ): PushButton {
    const g = new THREE.Group();
    g.position.set(x, y, 0.03);
    parent.add(g);
    if (striped) {
      // le bouton qui doit attirer l'œil a un cadre rayé plus large
      const ex = attract ? 0.062 : 0.034;
      const s = new THREE.Mesh(
        new THREE.PlaneGeometry(w + ex, h + ex * 0.85),
        mat(0xffffff, 0.6, 0, { map: tex.canvas(256, 256, stripes) }),
      );
      s.position.z = 0.0008;
      g.add(s);
    }
    if (attract) {
      // des lampes ambre tout autour, qui courent l'une après l'autre quand il faut attirer l'œil
      const hw = (w + 0.062) / 2 + 0.002,
        hh = (h + 0.053) / 2 + 0.002,
        n = 18,
        per = 2 * (2 * hw + 2 * hh);
      for (let i = 0; i < n; i++) {
        let d = (i / n) * per,
          x = 0,
          y = 0;
        if (d < 2 * hw) {
          x = -hw + d;
          y = hh;
        } else if ((d -= 2 * hw) < 2 * hh) {
          x = hw;
          y = hh - d;
        } else if ((d -= 2 * hh) < 2 * hw) {
          x = hw - d;
          y = -hh;
        } else {
          d -= 2 * hw;
          x = -hw;
          y = -hh + d;
        }
        const m = mat(0x2a1500, 0.4, 0, { emissive: 0xffa53a, emissiveIntensity: 0 });
        const led = new THREE.Mesh(new THREE.CircleGeometry(0.0032, 14), m);
        led.position.set(x, y, 0.0014);
        g.add(led);
        ctx.attractLeds.push(m);
      }
    }
    const housing = shadowy(
      new THREE.Mesh(new RoundedBoxGeometry(w + 0.012, h + 0.012, 0.018, 3, 0.004), M.bezel),
    );
    housing.position.z = 0.009;
    g.add(housing);
    const legend = tex.canvas(512, Math.round((512 * h) / w), (c, W, H) => {
      c.fillStyle = "#151515";
      c.fillRect(0, 0, W, H);
      c.fillStyle = "#e6e0cf";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `700 ${lines.length > 1 ? 104 : 124}px "Barlow Condensed"`;
      c.letterSpacing = "8px";
      lines.forEach((l, i) => c.fillText(l, W / 2 + 4, H / 2 + 8 + (i - (lines.length - 1) / 2) * 112));
    });
    const capMat = mat(0xffffff, 0.32, 0, {
      map: legend,
      emissive: new THREE.Color(lit),
      emissiveMap: legend,
      emissiveIntensity: 0,
    });
    const cap = shadowy(
      new THREE.Mesh(twoGroups(new RoundedBoxGeometry(w, h, 0.022, 3, 0.005), 4), [M.black, capMat]),
    );
    cap.position.z = 0.024;
    g.add(cap);
    const b: PushButton = { key, group: g, cap, capMat, depth: 0, on: false };
    cap.userData.button = b;
    ctx.buttons[key] = b;
    return b;
  }
  /* PLANÈTES fait sortir la maquette des planètes (voir world/orrery.ts) : une carte, pour choisir où
     aller ; le centre de la planche est à l'éjection */
  korry(wings[1], "planetes", 0.358, -0.135, ["PLANÈTES"], { w: 0.095, h: 0.062 });
  // le dossier à gauche, le contact à droite : chacun imprime son ruban
  korry(wings[-1], "dossier", -0.2, -0.135, ["DOSSIER"], { w: 0.09, h: 0.062 });
  korry(wings[1], "contact", 0.105, -0.135, ["CONTACT"], { w: 0.09, h: 0.062 });

  /** la plaque gravée s'éclaire d'elle-même quand la cabine est dans le noir (voir updatePanel) */
  function glowLabel(pl: THREE.Mesh) {
    const m = pl.material as THREE.MeshStandardMaterial;
    m.emissive = new THREE.Color(0xffe2b0);
    m.emissiveMap = m.map;
    m.emissiveIntensity = 0;
    ctx.switchGlow.labels.push(m);
  }

  // zone de clic invisible, plus large que la commande, pour les petites pièces
  function hitbox(
    parent: THREE.Object3D,
    key: string,
    w: number,
    h: number,
    d: number,
    kind: SwitchButton["kind"],
    lever: THREE.Mesh,
    hinge?: THREE.Group,
  ): SwitchButton {
    const m = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, d, 1, 0.002),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    parent.add(m);
    const b: SwitchButton = { key, cap: m, kind, lever, hinge };
    m.userData.button = b;
    ctx.buttons[key] = b;
    return b;
  }
  {
    // FEUX CABINE : un vrai inverseur, levier en haut = cabine allumée
    const g = new THREE.Group();
    g.position.set(0.25, -0.13, 0.03);
    wings[1].add(g);
    const plate = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.006, 24), M.chrome));
    plate.rotation.x = Math.PI / 2;
    g.add(plate);
    const lever = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.005, 0.034, 14), M.chrome));
    lever.geometry.translate(0, 0.017, 0);
    lever.rotation.x = ctx.boot ? 0.55 : -0.55; // en bas tant que le cockpit n'est pas allumé
    lever.userData.moving = true;
    g.add(lever);
    const pl = tex.placard("FEUX CABINE", 0.08, 0.017);
    pl.position.set(0, -0.036, 0.001);
    g.add(pl);
    glowLabel(pl);
    // une petite lampe ambre et une bague, allumées en permanence : l'interrupteur se trouve dans le noir
    const led = new THREE.Mesh(
      new THREE.CircleGeometry(0.0036, 20),
      mat(0x2a1500, 0.4, 0, { emissive: 0xffa53a, emissiveIntensity: 0.5 }),
    );
    led.position.set(-0.026, 0.002, 0.0012);
    g.add(led);
    ctx.switchGlow.leds.push(led.material as THREE.MeshStandardMaterial);
    const bague = new THREE.Mesh(
      new THREE.TorusGeometry(0.0172, 0.0012, 8, 40),
      mat(0x2a1500, 0.4, 0, { emissive: 0xffa53a, emissiveIntensity: 0.5 }),
    );
    bague.position.z = 0.0008;
    g.add(bague);
    ctx.switchGlow.leds.push(bague.material as THREE.MeshStandardMaterial);
    hitbox(g, "lights", 0.05, 0.06, 0.05, "toggle", lever).cap.position.set(0, 0.006, 0.02);
  }
  {
    /* ÉJECTION : au centre de la planche, la sortie vers le portfolio classique pour qui ne veut pas
       piloter. Un interrupteur d'aviation sous capot : platine vissée, liseré jaune et noir, capot
       rouge translucide sur charnière chromée, levier chromé à pommeau rouge. En vol, un halo rouge
       respire autour (pas de clignotement). */
    const g = new THREE.Group();
    g.position.set(0, -0.15, 0.03);
    g.scale.setScalar(1.75);
    panel.add(g);
    // le halo : de la lumière rouge sur la peinture de la planche
    const haloMat = new THREE.MeshBasicMaterial({
      map: tex.canvas(256, 256, (c, W, H) => {
        const r = c.createRadialGradient(W / 2, H / 2, W * 0.18, W / 2, H / 2, W / 2);
        r.addColorStop(0, "rgba(255,70,50,1)");
        r.addColorStop(0.45, "rgba(255,50,35,.35)");
        r.addColorStop(1, "rgba(255,40,30,0)");
        c.fillStyle = r;
        c.fillRect(0, 0, W, H);
      }),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    ctx.ejectHalo = haloMat;
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), haloMat);
    halo.position.set(0, 0.002, 0.0006);
    g.add(halo);
    // la platine, ses quatre vis, puis le liseré rayé et le fond noir
    const base = shadowy(
      new THREE.Mesh(new RoundedBoxGeometry(0.056, 0.074, 0.005, 3, 0.006), mat(0x8a9095, 0.5, 0.15)),
    );
    base.position.set(0, 0.004, 0.003);
    g.add(base);
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const vis = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0012, 16), M.chrome);
      vis.rotation.x = Math.PI / 2;
      vis.position.set(sx * 0.0228, 0.004 + sy * 0.0315, 0.0061);
      g.add(vis);
    }
    const frame = new THREE.Mesh(
      new THREE.PlaneGeometry(0.044, 0.064),
      mat(0xffffff, 0.55, 0, { map: tex.canvas(256, 256, stripes) }),
    );
    frame.position.set(0, 0.005, 0.0058);
    g.add(frame);
    const well = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.056), M.black);
    well.position.set(0, 0.005, 0.006);
    g.add(well);
    // le levier : bague, tige chromée, pommeau rouge
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0068, 0.004, 24), M.chrome);
    boss.rotation.x = Math.PI / 2;
    boss.position.set(0, 0.002, 0.0084);
    g.add(boss);
    const lever = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0026, 0.022, 14), M.chrome));
    lever.geometry.translate(0, 0.011, 0);
    lever.position.set(0, 0.002, 0.009);
    lever.rotation.x = 0.5;
    lever.userData.moving = true; // il bascule : il ne passe pas dans le calcul d'usure
    const knob = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.0042, 20, 14), M.red));
    knob.position.y = 0.0225;
    lever.add(knob);
    g.add(lever);
    // le capot, sur une charnière en haut
    const hinge = new THREE.Group();
    hinge.position.set(0, 0.031, 0.009);
    g.add(hinge);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.036, 16), M.chrome);
    barrel.rotation.z = Math.PI / 2;
    barrel.userData.moving = true;
    hinge.add(barrel);
    const coverMat = new THREE.MeshPhysicalMaterial({
      color: 0xc81e14,
      roughness: 0.08,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.62,
      emissive: 0xff2a1a,
      emissiveIntensity: 0,
    });
    ctx.ejectGlow = coverMat;
    const cover = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.05, 0.022, 4, 0.009), coverMat));
    cover.position.set(0, -0.026, 0.009);
    hinge.add(cover);
    const pl = tex.placard("ÉJECTION", 0.05, 0.013, { color: "#ff9a8a" });
    pl.position.set(0, -0.043, 0.0004);
    g.add(pl);
    glowLabel(pl);
    hitbox(g, "eject", 0.06, 0.08, 0.05, "guard", lever, hinge).cap.position.set(0, 0.002, 0.02);
  }
}

/** à chaque image : aiguilles, enfoncement et rétroéclairage des boutons */
export function updatePanel(ctx: Ctx, t: number, dt: number) {
  const { power, night } = ctx;
  // aiguilles : légère vie au repos ; pendant le test d'allumage, montée en bout d'échelle (-3π/4)
  for (const n of ctx.needles) {
    const idle = n.base + (ctx.reduced ? 0 : Math.sin(t * n.speed + n.phase) * 0.025) * power.k;
    n.nd.rotation.z = THREE.MathUtils.lerp(idle, -2.356, power.test);
  }
  for (const b of Object.values(ctx.buttons)) {
    if (b.kind) continue;
    b.cap.position.z += ((b.depth ? 0.016 : 0.024) - b.cap.position.z) * Math.min(1, dt * 30);
    let glow = b.on || power.lamp === b.key ? 2.4 : night.k * 0.32 * power.k;
    b.capMat.emissiveIntensity += (glow - b.capMat.emissiveIntensity) * Math.min(1, dt * 8);
  }
  // en vol, l'éjection respire doucement : capot qui s'éclaire, halo rouge sur la planche
  const breath = ctx.reduced ? 0.6 : 0.5 + 0.5 * Math.sin(t * 1.8);
  if (ctx.ejectGlow) ctx.ejectGlow.emissiveIntensity = power.k * (ctx.attract ? 0.12 + 0.38 * breath : 0.06);
  if (ctx.ejectHalo) ctx.ejectHalo.opacity = power.k * (ctx.attract ? 0.12 + 0.28 * breath : 0);
  ctx.attractLeds.forEach((m, i) => {
    m.emissiveIntensity =
      power.k *
      (ctx.attract ? (ctx.reduced ? 1.6 : 0.2 + 3.2 * Math.max(0, Math.sin(t * 5 - i * 0.55)) ** 3) : 0.12);
  });
  // dans le noir (cabine éteinte au démarrage, ou vol de nuit), l'interrupteur des feux et la
  // plaque de l'éjection s'éclairent ; cabine allumée, ils ne gardent qu'une veilleuse
  const noir = 1 - power.dome * (1 - night.k);
  for (const m of ctx.switchGlow.labels) m.emissiveIntensity = 0.1 + 0.9 * noir;
  for (const m of ctx.switchGlow.leds) m.emissiveIntensity = 0.5 + 2.2 * noir;
}

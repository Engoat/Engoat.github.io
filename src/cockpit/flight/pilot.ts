import * as THREE from "three";
import type { Ctx } from "../context";
import type { ProjectKey } from "../../content/profile";
import { PROJECTS } from "../../content/profile";
import { KM, NEAR, type Flight } from "./flight";

/* Ce que le pilote voit et touche par-dessus le hublot pendant le vol libre :
   - un repère sur chaque planète (nom, distance) ; la planète visée en ambre, et une flèche au
     bord de l'écran quand elle est hors champ ou dans le dos ;
   - en haut, la vitesse et le cap ; à portée d'une planète, l'invitation à se mettre en orbite ;
   - l'aide des commandes (H la cache ou la montre) ;
   - sur écran tactile, des boutons à maintenir.
   Le regard : maintenir le clic (ou le doigt) et glisser tourne la tête dans la cabine sans
   tourner le vaisseau ; relâché, le regard revient doucement vers l'avant.
   Le clavier ne pilote que si rien de la page n'a le focus (un champ, un bouton du site). */

/* peu de touches : A accélère, R recule, les flèches tournent. Les lettres sont lues par leur
   caractère (e.key), pas par leur place : A est A en AZERTY comme en QWERTY. */
const KEYS: Partial<Record<string, [keyof Flight["state"]["input"], number]>> = {
  a: ["thrust", 1],
  r: ["thrust", -1],
  ArrowLeft: ["yaw", 1],
  ArrowRight: ["yaw", -1],
  ArrowUp: ["pitch", 1],
  ArrowDown: ["pitch", -1],
};
const keyId = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

const fr = (n: number) =>
  Math.round(n)
    .toLocaleString("fr-FR")
    .replace(/[\u202f\u00a0]/g, "\u00a0");
const distanceText = (units: number) => `${fr(Math.round((units * KM) / 100) * 100)} km`;

export function createPilot(
  ctx: Ctx,
  flight: Flight,
  canvas: HTMLCanvasElement,
  hooks: { dock(key: ProjectKey): void; engage(): void },
) {
  const touch = matchMedia("(pointer: coarse)").matches;
  const root = document.createElement("div");
  root.className = "fhud";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = `
    <div class="fhud__top"><span class="fhud__speed"></span><span class="fhud__course"></span></div>
    <div class="fhud__prompt"></div>
    <div class="fhud__alarm">Trop près du soleil : bouclier thermique</div>
    <div class="fhud__help">
      <p class="fhud__title">Pilotage</p>
      <dl>
        <dt><kbd>A</kbd></dt><dd>accélérer</dd>
        <dt><kbd>R</kbd></dt><dd>freiner, reculer</dd>
        <dt><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd></dt><dd>tourner</dd>
        <dt>Clic</dt><dd>viser une planète</dd>
        <dt><kbd>Entrée</kbd></dt><dd>y aller, s'y poser</dd>
      </dl>
      <p class="fhud__hint">Tenir A : turbo. Glisser : regarder.<br>H : cacher l'aide.<br>Sans piloter : ÉJECTION, au centre.</p>
    </div>
    <div class="fhud__arrow"><span></span><b></b></div>`;
  const marks = new Map<ProjectKey, HTMLDivElement>();
  for (const p of PROJECTS) {
    const m = document.createElement("div");
    m.className = "fhud__mark";
    m.innerHTML = `<i></i><span><b>${ctx.planet(p.key).name}</b><em></em></span>`;
    root.appendChild(m);
    marks.set(p.key, m);
  }
  if (touch) {
    const pad = document.createElement("div");
    pad.className = "fhud__pad";
    pad.innerHTML = `
      <button data-k="yaw" data-v="1" aria-label="Virer à gauche">◀</button>
      <button data-k="thrust" data-v="1" aria-label="Pousser">▲</button>
      <button data-k="yaw" data-v="-1" aria-label="Virer à droite">▶</button>
      <button data-k="pitch" data-v="1" aria-label="Lever le nez">⤒</button>
      <button data-k="thrust" data-v="-1" aria-label="Freiner">▼</button>
      <button data-k="pitch" data-v="-1" aria-label="Baisser le nez">⤓</button>
      <button data-k="auto" data-v="1" class="fhud__wide" aria-label="Pilote automatique vers la cible">Y aller</button>`;
    pad.querySelectorAll("button").forEach((b) => {
      const k = b.dataset.k as keyof Flight["state"]["input"],
        val = Number(b.dataset.v);
      const set = (on: boolean) => (e: Event) => {
        e.preventDefault();
        if ((k as string) === "auto") {
          if (on) hooks.engage();
        } else (flight.state.input[k] as number) = on ? val : 0;
      };
      b.addEventListener("pointerdown", set(true));
      for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, set(false));
    });
    root.appendChild(pad);
    root.classList.add("fhud--touch");
  }
  document.body.appendChild(root);
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  const speedEl = $(".fhud__speed"),
    courseEl = $(".fhud__course"),
    promptEl = $(".fhud__prompt");
  const alarmEl = $(".fhud__alarm"),
    helpEl = $(".fhud__help"),
    arrowEl = $(".fhud__arrow");
  let help = true,
    flown = 0;

  /* --- clavier --- */
  const held = new Set<string>();
  const focused = () => {
    const el = document.activeElement;
    return !!el && el !== document.body && el !== canvas;
  };
  function syncKeys() {
    const inp = flight.state.input;
    inp.thrust = inp.yaw = inp.pitch = 0;
    for (const code of held) {
      const m = KEYS[code];
      if (m) (inp[m[0]] as number) = m[1];
    }
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (focused() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (flight.state.state !== "home") return; // en orbite, les flèches et Entrée font avancer la visite
    const id = keyId(e);
    if (id === "h") {
      help = !help;
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      // une planète visée : le pilote automatique ; sinon, la plus proche à portée
      if (flight.state.target) hooks.engage();
      else if (flight.state.near) hooks.dock(flight.state.near);
      return;
    }
    if (KEYS[id]) {
      e.preventDefault();
      held.add(id);
      syncKeys();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    held.delete(keyId(e));
    syncKeys();
  };
  const onBlur = () => {
    held.clear();
    syncKeys();
  };
  addEventListener("keydown", onKeyDown);
  addEventListener("keyup", onKeyUp);
  addEventListener("blur", onBlur);

  /* --- regard : clic glissé --- */
  let drag: { x: number; y: number; moved: boolean } | null = null,
    dragged = false,
    idle = 0;
  const onDown = (e: PointerEvent) => {
    drag = { x: e.clientX, y: e.clientY, moved: false };
    dragged = false;
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || !(e.buttons & 1)) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    ctx.look.yaw = THREE.MathUtils.clamp(ctx.look.yaw - dx * 0.0042, -1.75, 1.75);
    ctx.look.pitch = THREE.MathUtils.clamp(ctx.look.pitch - dy * 0.0042, -0.75, 0.9);
    drag.x = e.clientX;
    drag.y = e.clientY;
    idle = 0;
  };
  const onUp = () => {
    if (drag?.moved) dragged = true;
    drag = null;
  };
  canvas.addEventListener("pointerdown", onDown);
  addEventListener("pointermove", onMove);
  addEventListener("pointerup", onUp);

  /* --- à chaque image --- */
  const v = new THREE.Vector3(),
    cam = new THREE.Vector3();
  function update(dt: number) {
    const s = flight.state,
      show = s.state === "home" && ctx.power.k > 0.5;
    root.classList.toggle("fhud--on", show);
    // relâché depuis un moment, le regard revient vers l'avant
    if (!drag) {
      idle += dt;
      if (idle > 1.2) {
        const k = Math.exp(-dt * 1.6);
        ctx.look.yaw *= k;
        ctx.look.pitch *= k;
      }
    }
    if (!show) return;
    if (s.input.thrust !== 0) flown += dt;
    helpEl.classList.toggle("fhud--hidden", !help || flown > 6);

    speedEl.textContent = `Vitesse ${fr(s.speed * KM)} km/s${s.input.turbo && s.thrust > 0.6 ? " · turbo" : ""}`;
    courseEl.textContent = s.target
      ? `${s.auto ? "Pilote auto" : "Cap"} ${ctx.planet(s.target).name} · ${distanceText(flight.distanceTo(s.target))}`
      : "Cliquez sur une planète pour la viser";
    const ask =
      s.near && s.near !== s.target
        ? `${ctx.planet(s.near).name} à portée : Entrée pour se mettre en orbite`
        : s.target && !s.auto
          ? `Entrée : pilote automatique jusqu'à ${ctx.planet(s.target).name}`
          : "";
    promptEl.textContent = ask;
    promptEl.classList.toggle("fhud--hidden", !ask);
    alarmEl.classList.toggle("fhud--hidden", s.alarm <= 0);

    const W = innerWidth,
      H = innerHeight;
    let arrowFor: ProjectKey | null = null;
    for (const [key, el] of marks) {
      const p = ctx.planet(key);
      p.mesh.getWorldPosition(v);
      cam.copy(v).applyMatrix4(ctx.camera.matrixWorldInverse);
      const behind = cam.z > 0;
      v.project(ctx.camera);
      const x = (v.x * 0.5 + 0.5) * W,
        y = (-v.y * 0.5 + 0.5) * H;
      const onScreen = !behind && x > 0 && x < W && y > 0 && y < H;
      el.classList.toggle("fhud--hidden", !onScreen);
      el.classList.toggle("fhud__mark--target", key === s.target);
      el.classList.toggle("fhud__mark--near", key === s.near);
      if (onScreen) {
        // le cercle entoure la planète : sa taille apparente, au moins 26 px
        const d = flight.distanceTo(key);
        const px = Math.max(
          26,
          (((p.radius / d) * (H / 2)) / Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov / 2))) * 2.2,
        );
        el.style.transform = `translate(${x}px, ${y}px)`;
        (el.firstElementChild as HTMLElement).style.width = (
          el.firstElementChild as HTMLElement
        ).style.height = `${px}px`;
        (el.querySelector("em") as HTMLElement).textContent =
          distanceText(d) + (d / p.radius < NEAR ? " · à portée" : "");
      } else if (key === s.target) arrowFor = key;
    }
    arrowEl.classList.toggle("fhud--hidden", !arrowFor);
    if (arrowFor) {
      // flèche au bord de l'écran, dans la direction de la cible (même dans le dos)
      ctx.planet(arrowFor).mesh.getWorldPosition(v);
      cam.copy(v).applyMatrix4(ctx.camera.matrixWorldInverse);
      const a = Math.atan2(-cam.y, cam.x);
      const r = Math.min(W, H) * 0.42;
      arrowEl.style.transform = `translate(${W / 2 + Math.cos(a) * r}px, ${H / 2 + Math.sin(a) * r}px)`;
      (arrowEl.firstElementChild as HTMLElement).style.transform = `rotate(${a}rad)`;
      (arrowEl.lastElementChild as HTMLElement).textContent =
        `${ctx.planet(arrowFor).name} · ${distanceText(flight.distanceTo(arrowFor))}`;
    }
  }

  return {
    update,
    /** le dernier clic était la fin d'un regard glissé : ce n'est pas un clic */
    consumeDrag() {
      const d = dragged;
      dragged = false;
      return d;
    },
    dispose() {
      removeEventListener("keydown", onKeyDown);
      removeEventListener("keyup", onKeyUp);
      removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      root.remove();
    },
  };
}

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Ctx } from "./context";
import type { Cockpit, UiBridge } from "./bridge";
import { Animator } from "./lib/tween";
import { TextureFactory, createMaterials } from "./lib/textures";
import { buildSpace } from "./space/space";
import { buildLights, updateLights } from "./cabin/lights";
import { buildCabin } from "./cabin/cabin";
import { buildPanel, updatePanel } from "./cabin/panel";
import { buildConsoles } from "./cabin/console";
import { buildHands, placeHandsAtRest, updateArm } from "./cabin/hands";
import { applyWear, exportWearable } from "./cabin/wear";
import { buildDetails } from "./cabin/details";
import { createSlip } from "./printer/slip";
import { createFlight } from "./flight/flight";
import { createPilot } from "./flight/pilot";
import { createCommands } from "./controls/commands";
import { createOrrery } from "./orrery/control";
import { createDirector } from "./tours/director";
import { createHead } from "./cabin/head";
import { bindPointer } from "./input/pointer";
import { uploadTextures } from "./render/warmup";

/* hooks de capture d'écran (scripts Playwright) : temps figé et avancé pas à pas */
declare global {
  interface Window {
    __manual?: boolean;
    __pending?: number;
    __ready?: boolean;
    __dbg?: unknown;
  }
}

const FONTS = [
  '600 40px "Barlow Condensed"',
  '700 40px "Barlow Condensed"',
  '500 40px "IBM Plex Mono"',
  '600 40px "IBM Plex Mono"',
  '600 40px "Instrument Sans"',
  '700 40px "Instrument Sans"',
];

export async function createCockpit(canvas: HTMLCanvasElement, ui: UiBridge): Promise<Cockpit> {
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // les mains (WebXR Input Profiles, W3C) se chargent pendant qu'on construit le reste
  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL;
  const handsP = Promise.all([
    loader.loadAsync(base + "assets/hands/right.glb"),
    loader.loadAsync(base + "assets/hands/left.glb"),
  ]);

  /* Moteur WebGL classique. Le moteur WebGPU de Three.js a été essayé : sur une puce
     Intel UHD 620, il était 30 % plus lent, même dans son mode WebGL 2. */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true; // la maquette est coupée au niveau de la planche
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010204);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.2;

  const camHome = { pos: new THREE.Vector3(0, 0.01, 0.05), look: new THREE.Vector3(0, -0.24, -1) };
  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.02, 3000);
  camera.position.copy(camHome.pos);
  camera.lookAt(camHome.look);

  /* avancement réel, annoncé à l'écran de chargement ; la courte pause laisse le
     navigateur afficher l'étape avant le calcul suivant, qui bloque le fil */
  const step = async (k: number, label: string) => {
    ui.progress(k, label);
    await new Promise((r) => setTimeout(r, 40));
  };
  await step(0.12, "Polices de bord");
  // les textures écrites au canevas ont besoin des polices
  await Promise.all(FONTS.map((f) => document.fonts.load(f)));
  await step(0.2, "Peinture des planètes");

  const ctx = {
    canvas,
    renderer,
    scene,
    camera,
    ui,
    params,
    reduced,
    boot: !reduced && !params.has("noboot"),
    anim: new Animator(reduced),
    tex: new TextureFactory(renderer.capabilities.getMaxAnisotropy()),
    M: createMaterials(),
    camHome,
    camTarget: { pos: camHome.pos.clone(), look: camHome.look.clone(), lean: 0, fov: 52 },
    look: { yaw: 0, pitch: 0 },
  } as Ctx;

  buildSpace(ctx);
  await step(0.4, "Assemblage de la cabine");
  buildLights(ctx);
  buildCabin(ctx);
  buildPanel(ctx);
  buildConsoles(ctx);
  buildDetails(ctx);
  await step(0.5, "Maquette des planètes");
  const orrery = createOrrery(ctx);
  await step(0.55, "Gants et combinaison");
  const [gR, gL] = await handsP;
  buildHands(ctx, gR, gL);
  await step(0.68, "Usure des matières");
  // matières usées calculées dans Blender (sans elles, le cockpit garde ses couleurs unies)
  if (params.has("export"))
    (window as unknown as Record<string, unknown>).__exportWear = () => exportWearable(ctx);
  else if (!params.has("nowear")) await applyWear(ctx);
  await step(0.84, "Réglage des instruments");

  const slip = createSlip(ctx);
  const director = createDirector(ctx, {
    back: () => commands.act("engage_" + (flight.state.docked ?? "nexus")),
  });
  const flight = createFlight(ctx, {
    arrived: (t) => {
      void director.start(t);
    },
    leaving: () => director.stop(),
  });
  const commands = createCommands(ctx, slip, flight, orrery);
  const pilot = createPilot(ctx, flight, canvas, {
    dock: (key) => commands.act("engage_" + key),
    engage: () => flight.engage(),
  });
  const head = createHead(ctx);

  const unbindPointer = bindPointer({ ctx, canvas, slip, director, flight, orrery, pilot, commands });
  const act = (key: string) => (key === "next" ? director.next() : commands.act(key));

  let held = true;
  const onResize = () => {
    head.resize(innerWidth, innerHeight);
    placeHandsAtRest(ctx);
    if (held) renderer.render(scene, camera);
  };
  addEventListener("resize", onResize);
  head.resize(innerWidth, innerHeight);

  /* --- boucle de rendu --- */
  const timer = new THREE.Timer();
  let raf = 0;
  function update(t: number, dt: number) {
    ctx.anim.step(dt);
    updatePanel(ctx, t, dt);
    orrery.update(dt);
    // l'éjection attire l'œil tant qu'on vole librement
    ctx.attract = flight.state.state === "home";
    flight.update(dt);
    head.update(t, dt, flight.state.thrust);
    pilot.update(dt);
    updateLights(ctx, dt);
    for (const h of Object.values(ctx.hands)) updateArm(h);
    director.update(dt);
  }
  function frame(now: number) {
    timer.update(now);
    const t = timer.getElapsed();
    let dt = Math.min(timer.getDelta(), 0.05);
    if (window.__manual) {
      dt = window.__pending ?? 0;
      window.__pending = 0;
    }
    update(t, dt);
    // pendant l'ouverture de l'iris, le cockpit éteint reste sur la première image
    if (!held) renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  /* Tout ce que la première image coûte est payé pendant l'écran de chargement (dont le
     dessin tourne dans un worker, il ne se fige pas) : shaders, puis textures envoyées
     une à une à la carte graphique, puis une première image. */
  update(0, 0); // mains, aiguilles et caméra à leur place avant la première image
  await renderer.compileAsync(scene, camera);
  await step(0.92, "Envoi à la carte graphique");
  await uploadTextures(renderer, scene);
  await step(0.97, "Première image");
  renderer.render(scene, camera);
  ui.progress(1, "Prêt");
  raf = requestAnimationFrame(frame);
  window.__ready = true;
  window.__dbg = { ctx, act, flight, director, orrery, boot: () => boot() };
  /* l'allumage part quand l'écran de chargement s'est ouvert sur le cockpit (l'interface
     appelle boot) ; s'il ne l'a pas fait au bout de 6 s, il part de lui-même */
  let booted = false;
  const boot = () => {
    held = false;
    if (!booted && ctx.boot) {
      booted = true;
      void commands.boot();
    }
  };
  const bootTimer = setTimeout(boot, 6000);

  return {
    act,
    boot,
    siteClosed: commands.siteClosed,
    dispose() {
      cancelAnimationFrame(raf);
      unbindPointer();
      clearTimeout(bootTimer);
      removeEventListener("resize", onResize);
      pilot.dispose();
      renderer.dispose();
    },
  };
}

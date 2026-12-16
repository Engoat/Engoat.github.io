import * as THREE from "three";
import type { Ctx } from "../context";
import type { ProjectKey } from "../../content/profile";
import { ease } from "../lib/tween";
import { SPIN, SUN_POS } from "../space/orbits";
import { SUN_DIR } from "../space/planetMaterials";
import { CABIN_SUN, SUN_AIM } from "../cabin/lights";

/* Le vol. Le vaisseau a une vraie position et une vraie orientation dans le système ; c'est
   l'extérieur qu'on déplace à l'inverse (la cabine reste à l'origine de la scène). On n'arrive
   sur une planète qu'en pilotant jusqu'à elle :
   - A accélère, R freine puis recule, les flèches tournent (← → à gauche et à droite, ↑ ↓ lèvent
     et baissent le nez) ; tenir A plus de deux secondes passe en turbo ;
   - un clic sur une planète la vise ; Entrée (ou un second clic) lance le pilote automatique, qui
     tourne le vaisseau vers elle, y va, ralentit et se met en orbite ; toucher A, R ou une flèche
     rend la main ;
   - à portée de la planète visée, la mise en orbite se fait d'elle-même ; près d'une autre,
     Entrée la lance ; on ne traverse jamais une planète, et le soleil repousse le vaisseau ;
   - la mise en orbite part de la vitesse qu'on avait (pas d'arrêt net), vire en douceur et pose
     la planète au centre du hublot, puis la visite commence.
   Sans clavier (écran tactile), des commandes s'affichent à l'écran (voir flightHud.ts). */

/** l'axe du hublot dans la cabine (le centre de la vue en orbite) */
const VIEW = new THREE.Vector3(0.04, 0.12, -1).normalize();
const FWD = new THREE.Vector3(0, 0, -1),
  UP = new THREE.Vector3(0, 1, 0),
  RIGHT = new THREE.Vector3(1, 0, 0);
const ACCEL = 38,
  TURBO = 3.2,
  DAMP = 0.5,
  MAX = 80,
  MAX_TURBO = 240;
const YAW = 0.75,
  PITCH = 0.55;
/** en rayons de la planète : invitation à se mettre en orbite, orbite automatique, contact */
export const NEAR = 6;
const AUTO = 2.7,
  CONTACT = 1.3;
const SUN_GUARD = 36 * 2.6;
const UNDOCK = 2.8;
/** tenir la poussée plus longtemps que ça passe en turbo (secondes) */
const TURBO_AFTER = 2;
/** 1 unité de la scène = 100 km, pour les distances et la vitesse affichées */
export const KM = 100;

export interface FlightHooks {
  /** en orbite : la visite commence */
  arrived(target: ProjectKey): void;
  /** on quitte l'orbite */
  leaving(): void;
}

type Mode = "home" | "going" | "there";

export function createFlight(ctx: Ctx, hooks: FlightHooks) {
  const state = {
    /** home : vol libre ; going : mise en orbite ou départ ; there : en orbite */
    state: "home" as Mode,
    /** planète visée (cap), planète la plus proche si on est à portée, planète en orbite */
    target: null as ProjectKey | null,
    near: null as ProjectKey | null,
    docked: null as ProjectKey | null,
    /** 0 → 1 pendant la mise en orbite (la lumière passe à celle de la visite) */
    k: 0,
    /** poussée ressentie (secousses, champ de vision) */
    thrust: 0,
    speed: 0,
    /** dernière alerte de proximité (secondes restantes d'affichage) */
    alarm: 0,
    /** commandes en cours, 0 ou ±1 : clavier ou boutons tactiles */
    input: { thrust: 0, yaw: 0, pitch: 0, turbo: false, align: false },
    /** pilote automatique en route vers la planète visée */
    auto: false,
    /** depuis combien de temps on pousse sans lâcher (le turbo vient tout seul) */
    held: 0,
  };
  const pos = new THREE.Vector3(),
    vel = new THREE.Vector3(),
    quat = new THREE.Quaternion();
  let yawRate = 0,
    pitchRate = 0;

  const inv = new THREE.Quaternion(),
    qt = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    w = new THREE.Vector3();
  const sunW = new THREE.Vector3(),
    planetW = new THREE.Vector3(),
    toSun = new THREE.Vector3();
  // la lumière de la cabine garde l'angle choisi pour elle au départ, et tourne avec le vrai soleil
  const qCabin = new THREE.Quaternion().setFromUnitVectors(SUN_POS.clone().normalize(), CABIN_SUN);

  /** l'extérieur à l'inverse du vaisseau ; les étoiles ne font que tourner */
  function applyPose() {
    inv.copy(quat).invert();
    ctx.space.quaternion.copy(inv);
    ctx.space.position.copy(pos).applyQuaternion(inv).negate();
    ctx.sky.quaternion.copy(inv);
  }

  /** direction d'une planète dans le repère du vaisseau */
  const localDir = (key: ProjectKey, out: THREE.Vector3) =>
    out.copy(ctx.planet(key).home).sub(pos).applyQuaternion(inv).normalize();

  function setTarget(key: ProjectKey | null) {
    state.target = key;
    if (key !== state.target || !key) state.auto = false;
    if (key && state.state === "home")
      ctx.ui.setCaption([
        {
          kind: "text",
          text: `Cap sur ${ctx.planet(key).name}. Entrée : pilote automatique jusqu'à elle. Ou pilotez avec A et les flèches.`,
        },
      ]);
  }

  /** le pilote automatique emmène le vaisseau jusqu'à la planète visée, puis la mise en orbite suit */
  function engage(key?: ProjectKey) {
    if (state.state !== "home") return;
    if (key) state.target = key;
    if (!state.target) return;
    state.auto = true;
    ctx.ui.setCaption([
      {
        kind: "text",
        text: `Pilote automatique vers ${ctx.planet(state.target).name}. A, R ou une flèche : reprendre la main.`,
      },
    ]);
  }

  async function dock(key: ProjectKey) {
    if (state.state !== "home") return;
    state.state = "going";
    state.docked = key;
    state.target = key;
    state.auto = false;
    const p = ctx.planet(key);
    ctx.detailPlanet(key);
    ctx.freezePlanet(key);
    ctx.ui.setCaption([{ kind: "text", text: `Mise en orbite autour de ${p.name}.` }]);
    /* le vaisseau vire pour amener la planète là où elle sera en orbite (au centre du hublot),
       puis s'approche jusqu'à la distance qui lui donne sa taille de visite */
    const P0 = pos.clone(),
      Q0 = quat.clone();
    const A = p.approach,
      dir = localDir(key, new THREE.Vector3());
    const Qv = Q0.clone().multiply(new THREE.Quaternion().setFromUnitVectors(A.clone().normalize(), dir));
    const Pv = p.home.clone().sub(A.clone().applyQuaternion(Qv));
    /* trajectoire d'Hermite : elle part avec la vitesse qu'on avait et arrive à l'arrêt ; l'élan
       est borné pour ne jamais passer derrière la planète. La durée suit la distance. */
    const chord = P0.distanceTo(Pv);
    const dur = THREE.MathUtils.clamp(2.4 + chord / 160, 2.8, 5);
    const T0 = vel.clone().multiplyScalar(dur);
    if (T0.length() > chord * 0.9) T0.setLength(chord * 0.9);
    vel.set(0, 0, 0);
    const a = new THREE.Vector3(),
      b = new THREE.Vector3();
    await ctx.anim.tween(dur, (k) => {
      const k2 = k * k,
        k3 = k2 * k;
      // h00 P0 + h10 T0 + h01 Pv (h11 T1 nul : on arrive sans vitesse)
      a.copy(P0).multiplyScalar(2 * k3 - 3 * k2 + 1);
      b.copy(T0).multiplyScalar(k3 - 2 * k2 + k);
      pos
        .copy(a)
        .add(b)
        .addScaledVector(Pv, -2 * k3 + 3 * k2);
      quat.slerpQuaternions(Q0, Qv, ease(THREE.MathUtils.smoothstep(k, 0, 0.7)));
      state.k = ease(k);
      state.speed = 0;
      state.thrust = Math.sin(Math.PI * k) * 0.6;
    });
    pos.copy(Pv);
    quat.copy(Qv);
    state.thrust = 0;
    state.state = "there";
    hooks.arrived(key);
  }

  async function undock() {
    if (state.state !== "there" || !state.docked) return;
    const key = state.docked,
      p = ctx.planet(key);
    state.state = "going";
    ctx.ui.setCaption(null);
    hooks.leaving();
    // on recule en ligne droite, la planète devant soi, jusqu'à bonne distance
    const P0 = pos.clone(),
      away = pos.clone().sub(p.home).normalize();
    const P1 = p.home.clone().addScaledVector(away, p.radius * (NEAR + 1.5));
    await ctx.anim.tween(UNDOCK, (k) => {
      const e = ease(k);
      pos.lerpVectors(P0, P1, e);
      state.k = 1 - e;
      state.thrust = Math.sin(Math.PI * e) * 0.5;
    });
    state.thrust = 0;
    state.state = "home";
    state.docked = null;
    ctx.releasePlanet(key);
    ctx.lightPlanet(key);
    ctx.ui.setCaption([
      {
        kind: "text",
        text: "Vous pilotez. Cliquez sur une autre planète pour la viser, ou ÉJECTION pour le portfolio classique.",
      },
    ]);
  }

  /** vol libre : commandes, inertie amortie, contact avec les planètes et le soleil */
  function fly(dt: number) {
    const inp = state.input;
    // une commande à la main reprend le vaisseau au pilote automatique
    if (state.auto && (inp.thrust !== 0 || inp.yaw !== 0 || inp.pitch !== 0)) {
      state.auto = false;
      ctx.ui.setCaption([{ kind: "text", text: "Vous avez repris la main." }]);
    }
    let yawIn = inp.yaw,
      pitchIn = inp.pitch,
      thrustIn = inp.thrust;
    let turboOn = inp.turbo;
    if ((inp.align || state.auto) && state.target) {
      // le nez se tourne vers la planète visée ; en pilote automatique, on y va aussi
      localDir(state.target, w);
      yawIn = THREE.MathUtils.clamp(-w.x * 3, -1, 1);
      pitchIn = THREE.MathUtils.clamp(w.y * 3, -1, 1);
      if (w.z > 0 && Math.abs(w.x) < 0.2) yawIn = 1; // cible dans le dos : demi-tour par la gauche
      if (state.auto) {
        const p = ctx.planet(state.target),
          far = pos.distanceTo(p.home) / p.radius;
        const facing = -w.z; // 1 : droit devant
        // on ne pousse que le nez à peu près dans l'axe ; loin, turbo ; près, on laisse filer
        thrustIn = facing > 0.85 ? (far > NEAR + 2 || vel.length() < 30 ? 1 : 0) : facing > 0.4 ? 0.3 : -0.4;
        turboOn = far > 14 && facing > 0.97;
      }
    }
    // tenir la poussée fait venir le turbo
    state.held = thrustIn > 0 && !state.auto ? state.held + dt : 0;
    if (state.held > TURBO_AFTER) turboOn = true;
    inp.turbo = turboOn;
    yawRate += (yawIn * YAW - yawRate) * Math.min(1, dt * 4);
    pitchRate += (pitchIn * PITCH - pitchRate) * Math.min(1, dt * 4);
    quat
      .multiply(qt.setFromAxisAngle(UP, yawRate * dt))
      .multiply(qt.setFromAxisAngle(RIGHT, pitchRate * dt))
      .normalize();

    const turbo = turboOn && thrustIn > 0;
    v.copy(FWD).applyQuaternion(quat);
    vel.addScaledVector(v, thrustIn * ACCEL * (turbo ? TURBO : 1) * dt);
    vel.multiplyScalar(Math.exp(-DAMP * dt));
    const max = turbo ? MAX_TURBO : MAX;
    if (vel.length() > max) vel.setLength(THREE.MathUtils.lerp(vel.length(), max, Math.min(1, dt * 2)));
    pos.addScaledVector(vel, dt);
    state.speed = vel.length();
    state.thrust += ((thrustIn > 0 ? (turbo ? 1 : 0.45) : 0) - state.thrust) * Math.min(1, dt * 3);

    // le soleil repousse : on n'entre pas dedans
    v.copy(pos).sub(SUN_POS);
    if (v.length() < SUN_GUARD) {
      v.setLength(SUN_GUARD);
      pos.copy(SUN_POS).add(v);
      v.normalize();
      vel.addScaledVector(v, -Math.min(0, vel.dot(v)) * 1.6);
      state.alarm = 2.5;
    }

    let nearest: ProjectKey | null = null,
      best = Infinity;
    for (const p of Object.values(ctx.planets)) {
      v.copy(pos).sub(p.home);
      const d = v.length() / p.radius;
      if (d < CONTACT) {
        // au contact : le vaisseau est repoussé hors de la planète
        v.setLength(p.radius * CONTACT);
        pos.copy(p.home).add(v);
        v.normalize();
        vel.addScaledVector(v, -Math.min(0, vel.dot(v)) * 1.6);
      }
      if (d < NEAR && d < best) {
        best = d;
        nearest = p.key;
      }
      // la planète visée : la mise en orbite se fait dès qu'on est à portée
      if (p.key === state.target && d < NEAR) {
        void dock(p.key);
        return;
      }
    }
    state.near = nearest;
    // trop près pour passer à côté : la mise en orbite se fait d'elle-même
    if (nearest && best < AUTO) void dock(nearest);
    state.alarm = Math.max(0, state.alarm - dt);
  }

  function update(dt: number) {
    ctx.systemUpdate(dt);
    if (state.state === "home") fly(dt);
    applyPose();

    // le soleil, vu d'ici ; chaque planète est éclairée depuis là où il est pour elle
    sunW.copy(SUN_POS).applyQuaternion(inv).add(ctx.space.position);
    for (const p of Object.values(ctx.planets)) {
      p.mesh.position.copy(p.home);
      p.mesh.getWorldPosition(planetW);
      toSun.copy(sunW).sub(planetW).normalize();
      // en orbite, le vaisseau se range du côté éclairé : la lumière passe à celle de la visite
      const visite = p.key === state.docked;
      if (visite) toSun.lerp(SUN_DIR, state.k).normalize();
      (p.mesh.material.uniforms.sunDir.value as THREE.Vector3).copy(toSun);
      (p.shell.material.uniforms.sunDir.value as THREE.Vector3).copy(toSun);
      p.mesh.rotation.y += dt * (SPIN + (visite ? 0.03 * state.k : 0));
      // en orbite, une autre planète qui passerait derrière celle qu'on visite masquerait la visite :
      // seules restent visibles celles qui sont loin de l'axe du hublot
      p.mesh.visible = !(
        state.docked &&
        !visite &&
        state.k > 0.6 &&
        planetW.normalize().dot(VIEW) > Math.cos(0.75)
      );
    }
    // la lumière qui entre dans la cabine suit le vrai soleil
    v.copy(sunW).normalize().applyQuaternion(qCabin);
    ctx.sun.position.copy(v).multiplyScalar(4).add(SUN_AIM);

    // le manche suit les virages, la manette des gaz la poussée
    if (ctx.controls) {
      ctx.controls.stick.rotation.z +=
        ((-yawRate / YAW) * 0.22 - ctx.controls.stick.rotation.z) * Math.min(1, dt * 8);
      ctx.controls.stick.rotation.x +=
        ((-pitchRate / PITCH) * 0.18 - ctx.controls.stick.rotation.x) * Math.min(1, dt * 8);
      const gaz = state.state === "home" ? Math.min(1, state.thrust * 1.4) : 0;
      ctx.controls.throttle.rotation.x +=
        (-gaz * 0.6 - ctx.controls.throttle.rotation.x) * Math.min(1, dt * 6);
    }
  }

  /** distance (en unités) et direction à l'écran d'une planète */
  const distanceTo = (key: ProjectKey) => ctx.planet(key).home.distanceTo(pos);

  return { state, update, dock, undock, setTarget, engage, distanceTo };
}
export type Flight = ReturnType<typeof createFlight>;

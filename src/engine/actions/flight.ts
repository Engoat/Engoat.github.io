import * as THREE from "three";
import type { Ctx } from "../types";
import type { ProjectKey } from "../../content/profile";
import { ease } from "../util/tween";
import { SPIN, SUN_DIR, SUN_POS } from "../world/space";
import { CABIN_SUN, SUN_AIM } from "../world/lights";

/* Le vol. Le vaisseau a une vraie position et une vraie orientation dans le système ; c'est
   l'extérieur qu'on déplace à l'inverse (la cabine reste à l'origine de la scène). On n'arrive
   sur une planète qu'en pilotant jusqu'à elle :
   - Z/W ou ↑ pousse, S ou ↓ freine puis recule, Q/A ou ← et D ou → virent, R et F lèvent et
     baissent le nez, Maj donne le turbo, T aligne le nez sur la planète visée ;
   - près d'une planète, Entrée (ou un clic sur elle) lance la mise en orbite ; trop près, elle se
     fait d'elle-même : on ne traverse jamais une planète, et le soleil repousse le vaisseau ;
   - la mise en orbite est la seule partie automatique : un virage et une approche finale qui
     posent la planète au centre du hublot, puis la visite commence.
   Sans clavier (écran tactile), des commandes s'affichent à l'écran (voir flightHud.ts). */

/** l'axe du hublot dans la cabine (le centre de la vue en orbite) */
const VIEW = new THREE.Vector3(0.04, 0.12, -1).normalize();
const FWD = new THREE.Vector3(0, 0, -1), UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0);
const ACCEL = 38, TURBO = 3.2, DAMP = 0.5, MAX = 80, MAX_TURBO = 240;
const YAW = 0.75, PITCH = 0.55;
/** en rayons de la planète : invitation à se mettre en orbite, orbite automatique, contact */
export const NEAR = 6, AUTO = 2.7, CONTACT = 1.3;
const SUN_GUARD = 36 * 2.6;
const DOCK = 3.4, UNDOCK = 2.8;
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
  };
  const pos = new THREE.Vector3(), vel = new THREE.Vector3(), quat = new THREE.Quaternion();
  let yawRate = 0, pitchRate = 0;

  const inv = new THREE.Quaternion(), qt = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3();
  const sunW = new THREE.Vector3(), planetW = new THREE.Vector3(), toSun = new THREE.Vector3();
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
    if (key && state.state === "home")
      ctx.ui.setCaption([{ kind: "text", text: `Cap sur ${ctx.planet(key).name} : pilotez jusqu'à elle. T aligne le nez sur elle.` }]);
  }

  async function dock(key: ProjectKey) {
    if (state.state !== "home") return;
    state.state = "going";
    state.docked = key;
    state.target = key;
    vel.set(0, 0, 0);
    const p = ctx.planet(key);
    ctx.detailPlanet(key);
    ctx.freezePlanet(key);
    ctx.ui.setCaption([{ kind: "text", text: `Mise en orbite autour de ${p.name}.` }]);
    /* le vaisseau vire pour amener la planète là où elle sera en orbite (au centre du hublot),
       puis s'approche jusqu'à la distance qui lui donne sa taille de visite */
    const P0 = pos.clone(), Q0 = quat.clone();
    const A = p.approach, dir = localDir(key, new THREE.Vector3());
    const Qv = Q0.clone().multiply(new THREE.Quaternion().setFromUnitVectors(A.clone().normalize(), dir));
    const Pv = p.home.clone().sub(A.clone().applyQuaternion(Qv));
    await ctx.anim.tween(DOCK, (k) => {
      const turn = THREE.MathUtils.smoothstep(k, 0, 0.45), move = ease(THREE.MathUtils.clamp((k - 0.15) / 0.85, 0, 1));
      quat.slerpQuaternions(Q0, Qv, turn);
      pos.lerpVectors(P0, Pv, move);
      state.k = move;
      state.thrust = Math.sin(Math.PI * move) * 0.8;
    });
    state.thrust = 0;
    state.state = "there";
    hooks.arrived(key);
  }

  async function undock() {
    if (state.state !== "there" || !state.docked) return;
    const key = state.docked, p = ctx.planet(key);
    state.state = "going";
    ctx.ui.setCaption(null);
    hooks.leaving();
    // on recule en ligne droite, la planète devant soi, jusqu'à bonne distance
    const P0 = pos.clone(), away = pos.clone().sub(p.home).normalize();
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
    ctx.ui.setCaption([{ kind: "text", text: "Vous pilotez. Visez une autre planète, ou appuyez sur ÉJECTION pour le portfolio classique." }]);
  }

  /** vol libre : commandes, inertie amortie, contact avec les planètes et le soleil */
  function fly(dt: number) {
    const inp = state.input;
    let yawIn = inp.yaw, pitchIn = inp.pitch;
    if (inp.align && state.target) {
      // le pilote automatique d'alignement : il tourne le nez vers la planète visée, sans pousser
      localDir(state.target, w);
      yawIn = THREE.MathUtils.clamp(-w.x * 3, -1, 1);
      pitchIn = THREE.MathUtils.clamp(w.y * 3, -1, 1);
      if (w.z > 0 && Math.abs(w.x) < 0.2) yawIn = 1;   // cible dans le dos : demi-tour par la gauche
    }
    yawRate += (yawIn * YAW - yawRate) * Math.min(1, dt * 4);
    pitchRate += (pitchIn * PITCH - pitchRate) * Math.min(1, dt * 4);
    quat.multiply(qt.setFromAxisAngle(UP, yawRate * dt)).multiply(qt.setFromAxisAngle(RIGHT, pitchRate * dt)).normalize();

    const turbo = inp.turbo && inp.thrust > 0;
    v.copy(FWD).applyQuaternion(quat);
    vel.addScaledVector(v, inp.thrust * ACCEL * (turbo ? TURBO : 1) * dt);
    vel.multiplyScalar(Math.exp(-DAMP * dt));
    const max = turbo ? MAX_TURBO : MAX;
    if (vel.length() > max) vel.setLength(THREE.MathUtils.lerp(vel.length(), max, Math.min(1, dt * 2)));
    pos.addScaledVector(vel, dt);
    state.speed = vel.length();
    state.thrust += ((inp.thrust > 0 ? (turbo ? 1 : 0.45) : 0) - state.thrust) * Math.min(1, dt * 3);

    // le soleil repousse : on n'entre pas dedans
    v.copy(pos).sub(SUN_POS);
    if (v.length() < SUN_GUARD) {
      v.setLength(SUN_GUARD);
      pos.copy(SUN_POS).add(v);
      v.normalize();
      vel.addScaledVector(v, -Math.min(0, vel.dot(v)) * 1.6);
      state.alarm = 2.5;
    }

    let nearest: ProjectKey | null = null, best = Infinity;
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
      if (d < NEAR && d < best) { best = d; nearest = p.key; }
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
      p.mesh.visible = !(state.docked && !visite && state.k > 0.6 && planetW.normalize().dot(VIEW) > Math.cos(0.75));
    }
    // la lumière qui entre dans la cabine suit le vrai soleil
    v.copy(sunW).normalize().applyQuaternion(qCabin);
    ctx.sun.position.copy(v).multiplyScalar(4).add(SUN_AIM);

    // le manche suit les virages, la manette des gaz la poussée
    if (ctx.controls) {
      ctx.controls.stick.rotation.z += (-yawRate / YAW * 0.22 - ctx.controls.stick.rotation.z) * Math.min(1, dt * 8);
      ctx.controls.stick.rotation.x += (-pitchRate / PITCH * 0.18 - ctx.controls.stick.rotation.x) * Math.min(1, dt * 8);
      const gaz = state.state === "home" ? Math.max(0, state.input.thrust) * (state.input.turbo ? 1 : 0.6) : 0;
      ctx.controls.throttle.rotation.x += (-gaz * 0.6 - ctx.controls.throttle.rotation.x) * Math.min(1, dt * 6);
    }
  }

  /** distance (en unités) et direction à l'écran d'une planète */
  const distanceTo = (key: ProjectKey) => ctx.planet(key).home.distanceTo(pos);

  return { state, update, dock, undock, setTarget, distanceTo };
}
export type Flight = ReturnType<typeof createFlight>;

import * as THREE from "three";
import type { Ctx, Planet } from "../context";
import { PROJECTS, type ProjectKey } from "../../content/profile";
import { PROJECT_SCENES } from "../projects";
import { required } from "../../shared/lib/required";
import { atmosphereMaterial, surfaceMaterial } from "./planetMaterials";
import { orbitAt, orbitPoint } from "./orbits";
import { buildStars } from "./stars";
import { makeSun } from "./sun";

/* Le système : un soleil devant le vaisseau, légèrement à gauche, et les planètes qui tournent
   autour de lui sur des orbites inclinées, en tournant aussi sur elles-mêmes. La maquette de la
   planche reprend les mêmes orbites, à la même phase : c'est le même ciel vu de dessus.
   Chaque planète est éclairée par le soleil : de face quand elle est derrière lui, en croissant ou
   en ombre quand elle passe devant.
   Au repos, chaque planète porte une carte légère (1024 × 512). La carte détaillée
   (4096 × 2048, 32 Mo) n'est fabriquée qu'au moment de partir, et libérée au retour. */

const specOf = (key: ProjectKey) => PROJECT_SCENES[key].planet;
export const planetRadius = (key: ProjectKey) => specOf(key).radius;
export const planetName = (key: ProjectKey) => specOf(key).name;
const orbitOf = (key: ProjectKey) => orbitAt(PROJECTS.findIndex((p) => p.key === key));

/** la surface d'une planète à une taille donnée : le même peintre, à l'échelle */
function paintedMap(ctx: Ctx, key: ProjectKey, w: number, h: number) {
  const spec = specOf(key);
  return ctx.tex.canvas(w, h, (g) => {
    g.scale(w / 4096, h / 2048);
    spec.paint(g, 4096, 2048);
  });
}
const skyMaps = new Map<ProjectKey, THREE.CanvasTexture>();
/** la carte légère d'une planète, partagée par le ciel et la miniature de la maquette */
export function skyMap(ctx: Ctx, key: ProjectKey) {
  let t = skyMaps.get(key);
  if (!t) {
    t = paintedMap(ctx, key, 1024, 512);
    skyMaps.set(key, t);
  }
  return t;
}

function makePlanet(space: THREE.Group, ctx: Ctx, key: ProjectKey): Planet {
  const spec = specOf(key),
    o = orbitOf(key),
    map = skyMap(ctx, key);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), surfaceMaterial(map, spec.look));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.035, 96, 64), atmosphereMaterial(spec.look));
  shell.raycast = () => undefined; // la couronne ne bloque pas les clics sur la planète
  mesh.add(shell);
  const home = orbitPoint(o.r, o.phase, o.inc, new THREE.Vector3());
  mesh.position.copy(home);
  mesh.scale.setScalar(spec.radius);
  mesh.rotation.set(...spec.tilt);
  mesh.userData.planet = key;
  space.add(mesh);
  return {
    key,
    name: spec.name,
    mesh,
    shell,
    map,
    detail: null,
    home,
    frozen: false,
    orbitR: o.r,
    phase: o.phase,
    inc: o.inc,
    omega: (Math.PI * 2) / o.periode,
    approach: new THREE.Vector3(),
    radius: spec.radius,
  };
}

export function buildSpace(ctx: Ctx) {
  const space = new THREE.Group();
  ctx.scene.add(space);
  // les étoiles sont trop loin pour bouger quand le vaisseau avance : elles ne font que tourner
  const sky = new THREE.Group();
  sky.add(buildStars());
  ctx.scene.add(sky);
  ctx.sky = sky;
  space.add(makeSun());
  ctx.space = space;
  ctx.planets = {};
  for (const p of PROJECTS) ctx.planets[p.key] = makePlanet(space, ctx, p.key);
  ctx.planet = (key) => required(ctx.planets[key], `planète ${key}`);

  /** à chaque image : les planètes avancent sur leur orbite (sauf celle qu'on visite) */
  ctx.systemUpdate = (dt) => {
    for (const p of Object.values(ctx.planets)) {
      if (p.frozen) continue;
      p.phase += p.omega * dt;
      orbitPoint(p.orbitR, p.phase, p.inc, p.home);
    }
  };
  /** on se met en orbite : la planète s'arrête ; en orbite, elle est au centre du hublot, à une
      distance qui lui donne toujours la même taille apparente (repère de la cabine) */
  ctx.freezePlanet = (key) => {
    const p = ctx.planet(key);
    p.frozen = true;
    p.approach
      .set(0.04, 0.12, -1)
      .normalize()
      .multiplyScalar((52 * p.radius) / 21);
  };
  ctx.releasePlanet = (key) => {
    ctx.planet(key).frozen = false;
  };

  /** la carte détaillée : fabriquée quand on s'approche, libérée au retour */
  ctx.detailPlanet = (key) => {
    const p = ctx.planet(key);
    if (p.detail) return;
    p.detail = paintedMap(ctx, key, 4096, 2048);
    ctx.renderer.initTexture(p.detail); // l'envoi à la carte graphique se fait ici, pas à l'affichage
    p.mesh.material.uniforms.map.value = p.detail;
  };
  ctx.lightPlanet = (key) => {
    const p = ctx.planet(key);
    if (!p.detail) return;
    p.mesh.material.uniforms.map.value = p.map;
    p.detail.dispose();
    p.detail = null;
  };
}

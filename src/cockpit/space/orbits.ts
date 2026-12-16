import * as THREE from "three";

/* The solar system's geometry, with no drawing: a sun ahead of the ship, slightly to the left,
   and the planets on tilted orbits around it. The sky and the orrery on the panel both use it,
   at the same phase: the orrery is the same sky seen from above. */

/** le soleil : devant le vaisseau, un peu à gauche et au-dessus de l'horizon (dans le hublot) */
const SUN_AZ = THREE.MathUtils.degToRad(-10),
  SUN_EL = THREE.MathUtils.degToRad(9),
  SUN_DIST = 520;
export const SUN_RADIUS = 36;
export const SUN_POS = new THREE.Vector3(
  Math.sin(SUN_AZ) * Math.cos(SUN_EL),
  Math.sin(SUN_EL),
  -Math.cos(SUN_AZ) * Math.cos(SUN_EL),
).multiplyScalar(SUN_DIST);

/** le plan de chaque orbite : un axe horizontal, un autre incliné (peu de hauteur, beaucoup de profondeur) */
const ORBIT_U = new THREE.Vector3(1, 0, 0),
  ORBIT_W = new THREE.Vector3(0, 0.22, -0.975).normalize();
export const ORBIT_TILT = Math.atan2(0.22, 0.975);

/** l'axe autour duquel chaque orbite s'incline hors du plan commun */
const ORBIT_N = new THREE.Vector3().crossVectors(ORBIT_U, ORBIT_W).normalize();

/* Chaque projet a son orbite : de plus en plus large et lente, inclinée à sa façon. Les phases et
   les inclinaisons de départ ont été cherchées pour qu'au lancement les planètes soient toutes
   dans le hublot, éclairées de face, à des hauteurs différentes et à plus de 12° l'une de l'autre
   comme du soleil : plus aucune n'en cache une autre. Au-delà de cinq projets, les suivants
   reprennent le même schéma un cran plus loin. */
const START: readonly (readonly [phase: number, inc: number])[] = [
  [0.42, -0.67],
  [2.4, 0.65],
  [1.45, 0.68],
  [0.79, 0.58],
  [0.43, 0.09],
];

export interface Orbit {
  /** rayon autour du soleil */
  r: number;
  /** durée d'un tour, en secondes */
  periode: number;
  /** angle de départ sur l'orbite */
  phase: number;
  /** inclinaison hors du plan commun */
  inc: number;
}

/** the orbit of the project at position `index` in the project list */
export function orbitAt(index: number): Orbit {
  const i = Math.max(0, index);
  const [phase, inc] = START[i % START.length];
  return { r: 130 + 57.5 * i, periode: 420 + 180 * i, phase, inc };
}

/** the point of an orbit at a given phase, written into `out` */
export const orbitPoint = (r: number, phase: number, inc: number, out: THREE.Vector3) =>
  out
    .copy(SUN_POS)
    .addScaledVector(ORBIT_U, r * Math.cos(phase))
    .addScaledVector(ORBIT_W, r * Math.sin(phase) * Math.cos(inc))
    .addScaledVector(ORBIT_N, r * Math.sin(phase) * Math.sin(inc));

/** vitesse de rotation propre des planètes, la même dans le ciel et sur la maquette (rad/s) */
export const SPIN = 0.14;

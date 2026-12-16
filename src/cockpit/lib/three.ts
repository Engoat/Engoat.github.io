import type * as THREE from "three";

/* Type checks for Three.js objects met while walking a scene graph. Three.js marks each kind
   with a flag (isMesh, isBone, isTexture); these guards read that flag instead of casting. */

export const isMesh = (o: THREE.Object3D): o is THREE.Mesh => "isMesh" in o && o.isMesh === true;

export const isBone = (o: THREE.Object3D): o is THREE.Bone => "isBone" in o && o.isBone === true;

export const isTexture = (v: unknown): v is THREE.Texture =>
  typeof v === "object" && v !== null && "isTexture" in v && v.isTexture === true;

/** the material(s) of any drawable object (mesh, points, sprite, line), as a list */
export function materialsOf(o: THREE.Object3D): THREE.Material[] {
  if (!("material" in o)) return [];
  const m = o.material as THREE.Material | THREE.Material[] | null | undefined;
  return m ? ([] as THREE.Material[]).concat(m) : [];
}

/** the key of the cockpit control a mesh stands for, written in userData.button */
export function buttonKey(o: THREE.Object3D): string | null {
  const data = o.userData as { button?: { key: string } };
  return data.button?.key ?? null;
}

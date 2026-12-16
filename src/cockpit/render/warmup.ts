import type * as THREE from "three";
import { isTexture, materialsOf } from "../lib/three";

/** Sends every texture of the scene to the graphics card, one per task, so the first real
    frame does not stall and the loading screen keeps drawing in between. */
export async function uploadTextures(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const textures = new Set<THREE.Texture>();
  scene.traverse((o) => {
    for (const mat of materialsOf(o)) for (const v of Object.values(mat)) if (isTexture(v)) textures.add(v);
  });
  for (const t of textures) {
    renderer.initTexture(t);
    await new Promise((r) => setTimeout(r, 0));
  }
}

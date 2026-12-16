import * as THREE from "three";
import { required } from "../../shared/lib/required";
import { SUN_POS, SUN_RADIUS } from "./orbits";

/** le soleil : un disque blanc chaud et sa couronne */
export function makeSun() {
  const g = new THREE.Group();
  g.position.copy(SUN_POS);
  g.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(SUN_RADIUS, 48, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff0cf, toneMapped: false }),
    ),
  );
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = required(c.getContext("2d"), "dessin du soleil"),
    grad = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,244,215,1)");
  grad.addColorStop(0.14, "rgba(255,222,160,.9)");
  grad.addColorStop(0.3, "rgba(255,185,105,.42)");
  grad.addColorStop(0.6, "rgba(255,150,70,.12)");
  grad.addColorStop(1, "rgba(255,140,60,0)");
  x.fillStyle = grad;
  x.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    }),
  );
  halo.scale.setScalar(SUN_RADIUS * 11);
  g.add(halo);
  return g;
}

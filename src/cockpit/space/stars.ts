import * as THREE from "three";

/** 5 000 étoiles sur une coquille lointaine, de teintes chaudes et froides */
export function buildStars() {
  const n = 5000,
    p = new Float32Array(n * 3),
    c = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.randomDirection().multiplyScalar(900 + Math.random() * 600);
    p.set([v.x, v.y, v.z], i * 3);
    const k = Math.pow(Math.random(), 2.2) * 0.85 + 0.15,
      warm = Math.random();
    c.set([k, k * (0.93 + warm * 0.07), k * (0.86 + (1 - warm) * 0.14)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return new THREE.Points(
    g,
    new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true, depthWrite: false }),
  );
}

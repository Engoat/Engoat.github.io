import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ORBIT_TILT, SUN_POS, orbitAt, orbitPoint } from "../../src/cockpit/space/orbits";

describe("orbites", () => {
  it("éloigne et ralentit chaque projet suivant", () => {
    const orbits = [0, 1, 2, 3].map(orbitAt);
    for (let i = 1; i < orbits.length; i++) {
      expect(orbits[i].r).toBeGreaterThan(orbits[i - 1].r);
      expect(orbits[i].periode).toBeGreaterThan(orbits[i - 1].periode);
    }
    expect(orbitAt(0)).toEqual({ r: 130, periode: 420, phase: 0.42, inc: -0.67 });
  });

  it("reprend les positions de départ au-delà de cinq projets, un cran plus loin", () => {
    const a = orbitAt(0),
      b = orbitAt(5);
    expect([b.phase, b.inc]).toEqual([a.phase, a.inc]);
    expect(b.r).toBeGreaterThan(a.r);
  });

  it("traite un projet absent de la liste (-1) comme le premier", () => {
    expect(orbitAt(-1)).toEqual(orbitAt(0));
  });

  it("place chaque point d'une orbite à son rayon exact du soleil", () => {
    const p = new THREE.Vector3();
    for (const { r, inc } of [0, 1, 2, 3, 4].map(orbitAt))
      for (let phase = 0; phase < Math.PI * 2; phase += 0.7) {
        orbitPoint(r, phase, inc, p);
        expect(p.distanceTo(SUN_POS)).toBeCloseTo(r, 6);
      }
  });

  it("met le soleil devant le vaisseau, légèrement à gauche et au-dessus de l'horizon", () => {
    expect(SUN_POS.z).toBeLessThan(0);
    expect(SUN_POS.x).toBeLessThan(0);
    expect(SUN_POS.y).toBeGreaterThan(0);
    expect(ORBIT_TILT).toBeGreaterThan(0);
  });
});

import { describe, expect, it } from "vitest";
import { Animator, ease } from "../../src/cockpit/lib/tween";

describe("animations", () => {
  it("adoucit le début et la fin d'un mouvement", () => {
    expect(ease(0)).toBe(0);
    expect(ease(0.5)).toBeCloseTo(0.5);
    expect(ease(1)).toBe(1);
    expect(ease(0.1)).toBeLessThan(0.1);
    expect(ease(0.9)).toBeGreaterThan(0.9);
  });

  it("avance avec le temps simulé, pas avec l'horloge", async () => {
    const a = new Animator(false);
    const seen: number[] = [];
    let done = false;
    const p = a.tween(1, (k) => seen.push(k)).then(() => (done = true));
    a.step(0.25);
    a.step(0.25);
    expect(seen).toEqual([0.25, 0.5]);
    a.step(1);
    await p;
    expect(seen.at(-1)).toBe(1);
    expect(done).toBe(true);
  });

  it("termine tout d'un coup avec rush (bouton « Suivant »)", async () => {
    const a = new Animator(false);
    let last = -1;
    const p = a.tween(10, (k) => (last = k));
    a.rush();
    await p;
    expect(last).toBe(1);
  });

  it("raccourcit chaque animation à 1 ms quand les mouvements sont réduits", () => {
    const a = new Animator(true);
    let last = 0;
    void a.tween(30, (k) => (last = k));
    a.step(0.001);
    expect(last).toBe(1);
  });
});

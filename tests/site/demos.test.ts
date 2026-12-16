import { describe, expect, it } from "vitest";
import { PROJECTS } from "../../src/content/profile";
import { DEMOS } from "../../src/site/classic/demos";
import { ROWS, failing } from "../../src/site/classic/demos/crible";
import { outcome, rankedScores, scoreProb } from "../../src/site/classic/demos/enzball";
import { dijkstraTrace } from "../../src/site/classic/demos/nexus";
import { PAWN_START, REAL_MADRID } from "../../src/shared/drawings/mercatoBoard";
import { isClassicHash, projectInHash } from "../../src/site/classic/hash";

describe("démos du portfolio classique", () => {
  it("donne une démo à chaque projet, avec une phrase par étape", () => {
    for (const p of PROJECTS) {
      const d = DEMOS[p.key];
      expect(d.steps.length).toBeGreaterThan(1);
      for (const s of d.steps) expect(s.length).toBeGreaterThan(20);
    }
  });

  it("Nexus : Dijkstra trouve les plus courtes distances depuis A", () => {
    const trace = dijkstraTrace();
    const end = trace.at(-1);
    expect(end?.dist).toEqual({ A: 0, B: 3, C: 2, D: 8, E: 10, F: 13 });
    expect(end?.prev).toEqual({ B: "C", C: "A", D: "B", E: "D", F: "E" });
    // un état de départ, puis un sommet retiré par étape, du plus proche au plus loin
    expect(trace.map((s) => s.current)).toEqual([null, "A", "C", "B", "D", "E", "F"]);
  });

  it("Crible : la règle Age entre 0 et 60 trouve Wheadon et Goldschmidt", () => {
    expect(failing(0, 60).map(([id]) => id)).toEqual([34, 97]);
    expect(ROWS).toHaveLength(9);
  });

  it("Enzball : redonne les probabilités publiées de la prévision", () => {
    expect(scoreProb(2, 1)).toBeCloseTo(0.0951, 3);
    expect(scoreProb(1, 1)).toBeCloseTo(0.0916, 3);
    const [best] = rankedScores();
    expect(best).toMatchObject({ h: 2, a: 1 });
    const o = outcome();
    expect(o.home + o.draw + o.away).toBeCloseTo(1, 3);
    expect(Math.round(o.home * 100)).toBe(59);
    expect(Math.round(o.draw * 100)).toBe(21);
    expect(Math.round(o.away * 100)).toBe(20);
  });

  it("Mercato : 6 + 5 mène le pion sur le Real Madrid", () => {
    expect(PAWN_START + 6 + 5).toBe(REAL_MADRID);
  });
});

describe("adresse du portfolio classique", () => {
  it("reconnaît #classique et #classique/<projet>", () => {
    expect(isClassicHash("#classique")).toBe(true);
    expect(isClassicHash("#classique/crible")).toBe(true);
    expect(isClassicHash("#classiques")).toBe(false);
    expect(projectInHash("#classique/crible")).toBe("crible");
    expect(projectInHash("#classique/inconnu")).toBeNull();
    expect(projectInHash("#classique")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { cockpitReducer, initialView } from "../../src/app/cockpitState";

describe("état du cockpit vu par la page", () => {
  it("part du téléchargement du moteur, ni prêt ni en échec", () => {
    expect(initialView.ready).toBe(false);
    expect(initialView.failed).toBe(false);
    expect(initialView.caption).toBeNull();
    expect(initialView.load.k).toBeGreaterThan(0);
  });

  it("suit le chargement puis passe à prêt", () => {
    let v = cockpitReducer(initialView, { type: "progress", k: 0.5, step: "Assemblage de la cabine" });
    expect(v.load).toEqual({ k: 0.5, step: "Assemblage de la cabine" });
    v = cockpitReducer(v, { type: "ready" });
    expect(v.ready).toBe(true);
    expect(v.load.k).toBe(0.5);
  });

  it("garde la barre du bas et la voix de la tour", () => {
    const items = [{ kind: "text" as const, text: "Atterrissage accordé." }];
    let v = cockpitReducer(initialView, { type: "caption", items });
    v = cockpitReducer(v, { type: "announce", text: "Bon séjour" });
    expect(v.caption).toBe(items);
    expect(v.voice).toBe("Bon séjour");
    expect(cockpitReducer(v, { type: "caption", items: null }).caption).toBeNull();
  });

  it("ne modifie jamais l'état reçu", () => {
    const before = structuredClone(initialView);
    cockpitReducer(initialView, { type: "failed" });
    expect(initialView).toEqual(before);
  });
});

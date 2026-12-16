import { describe, expect, it } from "vitest";
import { BACK, FRONT, SATELLITE, polyline, svgPath } from "../../src/shared/brand/logo";
import { required } from "../../src/shared/lib/required";

describe("required", () => {
  it("rend la valeur présente, même fausse", () => {
    expect(required(0, "zéro")).toBe(0);
    expect(required("", "vide")).toBe("");
  });
  it("échoue tout de suite en nommant ce qui manque", () => {
    expect(() => required(null, "canevas du cockpit")).toThrow("canevas du cockpit");
    expect(() => required(undefined, "#root")).toThrow("#root");
  });
});

describe("logo", () => {
  it("referme l'orbite : la moitié de devant reprend où finit celle de derrière", () => {
    const back = polyline(BACK),
      front = polyline(FRONT);
    expect(back.at(1)).toEqual(front.at(0));
    expect(front.at(1)).toEqual(back.at(0));
  });
  it("place le satellite sur le trait de devant, dans le repère 100 × 100", () => {
    const [x, y] = SATELLITE;
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(100);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(100);
  });
  it("écrit un tracé SVG qui commence par un déplacement", () => {
    expect(svgPath("1,2 3,4")).toBe("M1,2 L3,4");
  });
});

import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GITHUB, PROJECTS, SKILLS } from "../../src/content/profile";

const ASSETS = join(import.meta.dirname, "../../public/assets/projects");

describe("contenu du portfolio", () => {
  it("donne à chaque projet et chaque compétence une clé unique", () => {
    const keys = PROJECTS.map((p) => p.key);
    expect(new Set(keys).size).toBe(keys.length);
    const skills = SKILLS.map((s) => s.key);
    expect(new Set(skills).size).toBe(skills.length);
  });

  it.each(PROJECTS.map((p) => [p.name, p] as const))(
    "%s : capture, icône et lien du code existent",
    (_, p) => {
      expect(existsSync(join(ASSETS, `${p.shot.src}.webp`))).toBe(true);
      expect(existsSync(join(ASSETS, `${p.shot.src}-680.webp`))).toBe(true);
      if (p.icon) expect(existsSync(join(ASSETS, `${p.key}-icone.svg`))).toBe(true);
      expect(p.repo.startsWith(`${GITHUB}/`)).toBe(true);
      expect(p.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(p.shot.alt.length).toBeGreaterThan(20);
    },
  );
});

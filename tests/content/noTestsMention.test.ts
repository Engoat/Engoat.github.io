import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/* Règle d'Enzo : le portfolio ne parle jamais de tests (nombre de tests, tests réussis, outil de
   test). Seul « entraînement / test » de Crible reste permis : c'est un terme de machine learning. */
const FORBIDDEN = [
  /\btests\b/i,
  /\bpar (un|des|\d+) tests?\b/i,
  /\btests? (réussis?|verts?)\b/i,
  /\bvitest\b/i,
];

const SRC = join(import.meta.dirname, "../../src");
const shown = [
  "content/profile.ts",
  "cockpit/printer/slip.ts",
  "cockpit/tours/director.ts",
  ...readdirSync(join(SRC, "cockpit/projects"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => `cockpit/projects/${d.name}/tour.ts`),
];

describe("le portfolio ne parle pas de tests", () => {
  it.each(shown)("%s", (file) => {
    const text = readFileSync(join(SRC, file), "utf8");
    // only what is shown: the string literals of the file
    const strings = text.match(/"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g) ?? [];
    for (const s of strings) for (const re of FORBIDDEN) expect(s, `${file} : ${s}`).not.toMatch(re);
  });
});

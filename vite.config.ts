import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { staticContent } from "./build/staticContent.ts";

/** adresse publique du site (aperçus de partage, adresse canonique) */
const SITE_URL = process.env.SITE_URL ?? "https://engoat.github.io/";

// Site statique : chemins relatifs, pour être servi depuis n'importe quel dossier.
export default defineConfig({
  base: "./",
  plugins: [react(), staticContent(SITE_URL)],
  build: {
    target: "es2022",
    // three.js dans son propre fichier : il change rarement, le navigateur le garde en cache
    rollupOptions: {
      output: { manualChunks: (id) => (id.includes("node_modules/three") ? "three" : undefined) },
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
});

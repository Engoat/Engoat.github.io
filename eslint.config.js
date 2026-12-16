// Shared lint rules for the four portfolio projects (see C:\Users\HP\Projects\PLAN_NETTOYAGE.md).
import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "coverage", "node_modules", "**/*.config.js", "**/*.config.ts"] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ["**/*.tsx"],
    ...jsxA11y.flatConfigs.recommended,
  },
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: "error",
      "@typescript-eslint/no-unused-vars": ["error", { varsIgnorePattern: "^_", argsIgnorePattern: "^_" }],
      // Contradicts no-non-null-assertion from the strict set: keep explicit "as T" casts.
      "@typescript-eslint/non-nullable-type-assertion-style": "off",
    },
  },
  /* Portfolio layers (see README, "Architecture"): content and shared at the bottom, then the
     3D engine (cockpit) and the React interface (site) side by side, then app on top. The engine
     knows nothing of React; the interface sees the engine only through cockpit/bridge. */
  {
    files: ["src/content/**", "src/shared/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/cockpit/**",
                "**/cockpit",
                "**/site/**",
                "**/app/**",
                "react",
                "react-dom",
                "three",
              ],
              message: "content et shared sont la base : ils n'importent aucune couche au-dessus.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/cockpit/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-dom", "react/*", "react-dom/*"],
              message: "Le moteur 3D ne dépend pas de React.",
            },
            {
              group: ["**/site/**", "**/app/**"],
              message: "Le moteur ne connaît pas l'interface : passer par bridge.ts.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/site/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["three", "three/*"], message: "L'interface ne dessine pas en 3D." },
            {
              regex: "(^|/)cockpit(/(?!bridge$).*)?$",
              message: "L'interface ne voit du moteur que cockpit/bridge.",
            },
            { group: ["**/app/**"], message: "Les fonctionnalités ne dépendent pas de l'assemblage (app)." },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.{js,mjs}"],
    ...tseslint.configs.disableTypeChecked,
  },
);

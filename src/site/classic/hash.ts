import { PROJECTS, type ProjectKey } from "../../content/profile";

/* L'adresse du portfolio classique : `#classique`, ou `#classique/<projet>` pour arriver
   directement sur un projet (une adresse qu'on peut partager). */
export const CLASSIC = "#classique";

export const isClassicHash = (hash: string) => hash === CLASSIC || hash.startsWith(`${CLASSIC}/`);

/** le projet que vise l'adresse, s'il existe */
export function projectInHash(hash: string): ProjectKey | null {
  if (!hash.startsWith(`${CLASSIC}/`)) return null;
  const key = hash.slice(CLASSIC.length + 1);
  return PROJECTS.find((p) => p.key === key)?.key ?? null;
}

export const projectHash = (key: ProjectKey) => `${CLASSIC}/${key}`;
export const projectAnchor = (key: ProjectKey) => `projet-${key}`;

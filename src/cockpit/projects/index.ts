import type { ProjectKey } from "../../content/profile";
import type { ProjectScene } from "./types";
import { cribleScene } from "./crible";
import { enzballScene } from "./enzball";
import { mercatoScene } from "./mercato";
import { nexusScene } from "./nexus";

/* The cockpit side of each project, keyed like the content (src/content/profile.ts). The type
   makes the compiler refuse a project of the content that has no planet or no tour here.
   Adding a project: its entry in profile.ts, a folder here (planet.ts, tour.ts), one line below. */
export const PROJECT_SCENES: Record<ProjectKey, ProjectScene> = {
  nexus: nexusScene,
  crible: cribleScene,
  enzball: enzballScene,
  mercato: mercatoScene,
};

import type { ProjectKey } from "../../../content/profile";
import { cribleDemo } from "./crible";
import { enzballDemo } from "./enzball";
import { mercatoDemo } from "./mercato";
import { nexusDemo } from "./nexus";
import type { Demo } from "./types";

/** la démo de chaque projet ; le type oblige chaque projet du contenu à en avoir une */
export const DEMOS: Record<ProjectKey, Demo> = {
  nexus: nexusDemo,
  crible: cribleDemo,
  enzball: enzballDemo,
  mercato: mercatoDemo,
};

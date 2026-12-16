import type { ProjectScene } from "../types";
import { nexusPlanet } from "./planet";
import { createNexusTour } from "./tour";

export const nexusScene: ProjectScene = { planet: nexusPlanet, tour: createNexusTour };

import type { ProjectScene } from "../types";
import { criblePlanet } from "./planet";
import { createCribleTour } from "./tour";

export const cribleScene: ProjectScene = { planet: criblePlanet, tour: createCribleTour };

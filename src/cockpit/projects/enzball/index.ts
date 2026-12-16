import type { ProjectScene } from "../types";
import { enzballPlanet } from "./planet";
import { createEnzballTour } from "./tour";

export const enzballScene: ProjectScene = { planet: enzballPlanet, tour: createEnzballTour };

import type { ProjectScene } from "../types";
import { mercatoPlanet } from "./planet";
import { createMercatoTour } from "./tour";

export const mercatoScene: ProjectScene = { planet: mercatoPlanet, tour: createMercatoTour };

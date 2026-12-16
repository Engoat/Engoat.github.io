import type { ProjectKey } from "../../content/profile";
import type { Ctx } from "../context";
import type { Hud } from "../tours/hud";

/** how a planet looks in the shader: atmosphere colour, night lights colour, noise seed */
export interface PlanetLook {
  atmo: number;
  lights: number;
  seed: number;
}

/** a project's planet: its name on the instruments, its surface and how it sits in the sky */
export interface PlanetSpec {
  name: string;
  /** paints the surface on an equirectangular map of W × H (4096 × 2048 at full size) */
  paint: (g: CanvasRenderingContext2D, W: number, H: number) => void;
  look: PlanetLook;
  radius: number;
  tilt: [number, number, number];
}

/** what a project's tour must give the director */
export interface TourScript {
  key: ProjectKey;
  /** nombre de phrases de la tour, pour le compteur « Étape n / N » */
  steps: number;
  reset(): void;
  /** « Suivant » : sauter ce que l'animation attendait (la file qui avance, par exemple) */
  skip?(): void;
  /** le texte et l'animation ; renvoie false si la visite a été interrompue */
  run(ok: () => boolean): Promise<boolean>;
  /** état final, quand on passe la visite ou qu'elle se termine */
  finish(): void;
  stop(): void;
  update(dt: number): void;
  drawCard(g: CanvasRenderingContext2D, W: number): void;
}

/** everything the cockpit needs to show one project: its planet and its tour */
export interface ProjectScene {
  planet: PlanetSpec;
  tour: (ctx: Ctx, hud: Hud) => TourScript;
}

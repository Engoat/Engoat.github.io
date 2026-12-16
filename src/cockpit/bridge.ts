/* The contract between the React interface and the 3D cockpit, in both directions. The
   interface imports only this file (and loads the engine itself on demand); the engine reaches
   React only through UiBridge. (It does add its own flight HUD to the page: see flight/pilot.ts.) */

import type { ProjectKey } from "../content/profile";

/* --- ce que le moteur demande à l'interface React -------------------------- */

export type CaptionItem =
  | { kind: "text"; text: string }
  | { kind: "link"; label: string; href: string }
  | { kind: "button"; label: string; onClick: () => void | Promise<void> };

export interface UiBridge {
  /** barre du bas : texte, liens et boutons ; null la cache */
  setCaption(items: CaptionItem[] | null): void;
  /** ouvre le portfolio classique (bouton ÉJECTION) */
  openSite(): void;
  /** phrase lue par les lecteurs d'écran (voix de la tour de contrôle) */
  announce(text: string): void;
  /** avancement réel du chargement (0 à 1) et étape en cours */
  progress(k: number, step: string): void;
}

/* --- ce que l'interface React peut demander au cockpit ---------------------- */

/** the commands the page can send (keyboard navigation, screen readers) */
export type CockpitCommand =
  "dossier" | "contact" | "planetes" | "next" | "lights" | "eject" | `target_${ProjectKey}`;

export interface Cockpit {
  act(key: CockpitCommand): void;
  /** lance la séquence d'allumage (une seule fois) */
  boot(): void;
  siteClosed(): void;
  dispose(): void;
}

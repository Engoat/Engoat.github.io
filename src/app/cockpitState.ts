import type { CaptionItem } from "../cockpit/bridge";

/** what the page shows of the 3D cockpit while it loads and runs */
export interface CockpitView {
  /** loading progress (0 to 1) and the step being done */
  load: { k: number; step: string };
  ready: boolean;
  failed: boolean;
  /** bottom bar; null hides it */
  caption: CaptionItem[] | null;
  /** sentence read by screen readers (the control tower's voice) */
  voice: string;
}

export type CockpitEvent =
  | { type: "progress"; k: number; step: string }
  | { type: "ready" }
  | { type: "failed" }
  | { type: "caption"; items: CaptionItem[] | null }
  | { type: "announce"; text: string };

// avant que le moteur ne parle, on télécharge son code (Three.js compris)
export const initialView: CockpitView = {
  load: { k: 0.04, step: "Téléchargement du cockpit" },
  ready: false,
  failed: false,
  caption: null,
  voice: "",
};

export function cockpitReducer(view: CockpitView, e: CockpitEvent): CockpitView {
  switch (e.type) {
    case "progress":
      return { ...view, load: { k: e.k, step: e.step } };
    case "ready":
      return { ...view, ready: true };
    case "failed":
      return { ...view, failed: true };
    case "caption":
      return { ...view, caption: e.items };
    case "announce":
      return { ...view, voice: e.text };
  }
}

import { useCallback, useEffect, useReducer, useRef, type RefObject } from "react";
import type { Cockpit, CockpitCommand } from "../cockpit/bridge";
import { required } from "../shared/lib/required";
import { cockpitReducer, initialView } from "./cockpitState";

/* Loads the 3D engine on demand (Three.js included) into the canvas, and keeps what the page
   shows of it. Without WebGL, or on any error, `failed` turns true and the classic portfolio
   takes over through `openSite`. */
export function useCockpit(
  canvas: RefObject<HTMLCanvasElement | null>,
  enabled: boolean,
  openSite: () => void,
) {
  const cockpit = useRef<Cockpit | null>(null);
  const [view, dispatch] = useReducer(cockpitReducer, initialView);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    import("../cockpit")
      .then(({ createCockpit }) =>
        createCockpit(required(canvas.current, "canevas du cockpit"), {
          setCaption: (items) => dispatch({ type: "caption", items }),
          openSite,
          announce: (text) => dispatch({ type: "announce", text }),
          progress: (k, step) => dispatch({ type: "progress", k, step }),
        }),
      )
      .then((c) => {
        if (cancelled) {
          c.dispose();
          return;
        }
        cockpit.current = c;
        dispatch({ type: "ready" });
      })
      .catch((e: unknown) => {
        // sans WebGL (ou en cas d'erreur), le portfolio classique reste accessible
        console.error(e);
        if (!cancelled) {
          dispatch({ type: "failed" });
          openSite();
        }
      });
    return () => {
      cancelled = true;
      cockpit.current?.dispose();
      cockpit.current = null;
    };
  }, [enabled, canvas, openSite]);

  /** sends a command; false when the cockpit is not running */
  const act = useCallback((key: CockpitCommand) => {
    if (!cockpit.current) return false;
    cockpit.current.act(key);
    return true;
  }, []);
  // l'écran de chargement s'est ouvert sur le cockpit éteint : on l'allume
  const boot = useCallback(() => cockpit.current?.boot(), []);
  const siteClosed = useCallback(() => cockpit.current?.siteClosed(), []);

  return { view, act, boot, siteClosed };
}

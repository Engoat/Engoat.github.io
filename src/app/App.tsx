import { useCallback, useEffect, useRef, useState } from "react";
import type { CockpitCommand } from "../cockpit/bridge";
import { Loading } from "../site/loading/Loading";
import { CaptionBar } from "../site/caption/CaptionBar";
import { KeyboardNav } from "../site/keyboard/KeyboardNav";
import { ClassicSite } from "../site/classic/ClassicSite";
import { useCockpit } from "./useCockpit";

/* L'application : le cockpit 3D (moteur three.js, monté une fois) et, autour de lui,
   l'interface en React — écran de chargement, barre du bas, commandes au clavier et
   portfolio classique. Le moteur parle à la page par le pont « ui » (cockpit/bridge.ts). */

const CLASSIC = "#classique";

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // arrivé par l'adresse #classique : la 3D n'est téléchargée que si on la demande
  const [want3d, setWant3d] = useState(() => location.hash !== CLASSIC);
  const [siteOpen, setSiteOpen] = useState(() => location.hash === CLASSIC);
  const openSite = useCallback(() => setSiteOpen(true), []);
  const cockpit = useCockpit(canvasRef, want3d, openSite);
  const { view, act: send, boot, siteClosed } = cockpit;

  // l'adresse suit la page affichée : #classique se partage tel quel
  useEffect(() => {
    const url = location.pathname + location.search + (siteOpen ? CLASSIC : "");
    if (url !== location.pathname + location.search + location.hash) history.replaceState(null, "", url);
  }, [siteOpen]);

  const act = useCallback(
    (key: CockpitCommand) => {
      // sans cockpit, l'éjection ouvre quand même le portfolio classique
      if (!send(key) && key === "eject") openSite();
    },
    [send, openSite],
  );

  const closeSite = useCallback(() => {
    setSiteOpen(false);
    setWant3d(true);
    siteClosed();
  }, [siteClosed]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="cockpit"
        aria-label="Cockpit du vaisseau, vu depuis le siège du pilote"
      />
      {want3d && (
        <Loading
          progress={view.load.k}
          step={view.load.step}
          done={view.ready}
          failed={view.failed}
          onClassic={openSite}
          onOpened={boot}
        />
      )}
      <KeyboardNav onAct={act} />
      <CaptionBar items={view.caption} />
      <ClassicSite
        open={siteOpen}
        onClose={view.failed ? undefined : closeSite}
        closeLabel={want3d ? "Retour au cockpit" : "Entrer dans le cockpit"}
      />
      <p className="sr" aria-live="polite">
        {view.voice}
      </p>
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import type { Demo } from "./demos/types";

/* Une démo vivante : le dessin de l'étape en cours, animé une fois quand la démo entre à l'écran
   puis à chaque étape. Sans animation demandée (prefers-reduced-motion), chaque étape s'affiche
   directement dans son état final. */
export function LiveDemo({ demo, name }: { demo: Demo; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const [seen, setSeen] = useState(false);
  const last = step === demo.steps.length - 1;

  // l'animation ne part qu'une fois la démo à l'écran
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(c);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let k = seen ? 0 : 1;
    let raf = 0;
    let start = 0;
    const paint = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      const w = c.clientWidth;
      const px = Math.round(w * dpr);
      if (c.width !== px) {
        c.width = px;
        c.height = Math.round(((w * demo.height) / demo.width) * dpr);
      }
      const scale = (w / demo.width) * dpr;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.globalAlpha = 1;
      demo.draw(g, step, k);
    };
    const tick = (now: number) => {
      start ||= now;
      k = reduced ? 1 : Math.min(1, (now - start) / (demo.duration * 1000));
      paint();
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    // avant d'être vue, la démo montre sa première étape achevée (rien ne bouge hors de l'écran)
    void document.fonts.ready.then(() => {
      if (seen) raf = requestAnimationFrame(tick);
      else paint();
    });
    const ro = new ResizeObserver(paint);
    ro.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [demo, step, run, seen]);

  const next = () => {
    if (last) {
      setStep(0);
      setRun((r) => r + 1);
    } else setStep((s) => s + 1);
    setSeen(true);
  };

  return (
    <figure className="demo">
      {/* sur un petit écran, le dessin garde une taille lisible et défile au doigt */}
      <div className="demo__view">
        <canvas
          ref={canvas}
          className="demo__canvas"
          style={{ aspectRatio: `${demo.width} / ${demo.height}` }}
          role="img"
          aria-label={`${name} : ${demo.label}`}
        />
      </div>
      <figcaption className="demo__bar">
        <span className="demo__count" aria-hidden="true">
          {step + 1} / {demo.steps.length}
        </span>
        <span className="demo__caption" aria-live="polite">
          {demo.steps[step]}
        </span>
        <button type="button" className="demo__next" onClick={next}>
          {last ? "Rejouer" : "Étape suivante"}
        </button>
      </figcaption>
    </figure>
  );
}

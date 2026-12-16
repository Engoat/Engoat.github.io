import { useRef } from "react";
import { bare, type Project } from "../../content/profile";
import { DEMOS } from "./demos";
import { projectAnchor } from "./hash";
import { LiveDemo } from "./LiveDemo";

const BASE = import.meta.env.BASE_URL;

/** un projet du portfolio classique : ce qu'il fait, sa démo vivante, sa vraie capture et son code */
export function ProjectCard({ project: p }: { project: Project }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const shot = `${BASE}assets/projects/${p.shot.src}`;

  return (
    <article
      id={projectAnchor(p.key)}
      className="site__project"
      style={{ "--brand": p.color } as React.CSSProperties}
    >
      <header className="site__project-head">
        {p.icon && <img src={`${BASE}assets/projects/${p.key}-icone.svg`} alt="" width="44" height="44" />}
        <h3>{p.name}</h3>
        <ul className="site__stack" aria-label="Technologies">
          {p.stack.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </header>
      <p className="site__project-text">{p.text}</p>
      <LiveDemo demo={DEMOS[p.key]} name={p.name} />
      <div className="site__project-foot">
        <button type="button" className="site__thumb" onClick={() => dialog.current?.showModal()}>
          <img src={`${shot}-680.webp`} alt="" width="160" height="64" loading="lazy" />
          <span>Voir la vraie capture</span>
        </button>
        <a className="site__repo" href={p.repo}>
          Code : {bare(p.repo)}
        </a>
      </div>
      <dialog ref={dialog} className="site__lightbox" aria-label={`Capture de ${p.name}`}>
        <img
          src={`${shot}.webp`}
          srcSet={`${shot}-680.webp 680w, ${shot}.webp 1360w`}
          sizes="94vw"
          width="1360"
          height="540"
          loading="lazy"
          alt={p.shot.alt}
        />
        <p>{p.shot.alt}</p>
        <button type="button" className="site__lightbox-close" onClick={() => dialog.current?.close()}>
          Fermer
        </button>
      </dialog>
    </article>
  );
}

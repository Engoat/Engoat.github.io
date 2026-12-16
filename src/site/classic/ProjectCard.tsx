import { bare, type Project } from "../../content/profile";

const BASE = import.meta.env.BASE_URL;

/** un projet du portfolio classique : logo, nom, technologies, capture, description, lien du code */
export function ProjectCard({ project: p }: { project: Project }) {
  return (
    <article className="site__project" style={{ "--brand": p.color } as React.CSSProperties}>
      <header className="site__project-head">
        {p.icon && <img src={`${BASE}assets/projects/${p.key}-icone.svg`} alt="" width="44" height="44" />}
        <h3>{p.name}</h3>
        <ul className="site__stack" aria-label="Technologies">
          {p.stack.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </header>
      <figure className="site__shot">
        <img
          src={`${BASE}assets/projects/${p.shot.src}.webp`}
          srcSet={`${BASE}assets/projects/${p.shot.src}-680.webp 680w, ${BASE}assets/projects/${p.shot.src}.webp 1360w`}
          sizes="(max-width: 1100px) 100vw, 1040px"
          width="1360"
          height="540"
          loading="lazy"
          alt={p.shot.alt}
        />
      </figure>
      <div className="site__project-body">
        <p>{p.text}</p>
        <a className="site__repo" href={p.repo}>
          Code : {bare(p.repo)}
        </a>
      </div>
    </article>
  );
}

import { useEffect, useRef, useState } from "react";
import { EMAIL, GITHUB, LINKEDIN, PERSON, PROJECTS, SKILLS, bare } from "../../content/profile";
import { OrbitLogo } from "./OrbitLogo";
import { ProjectCard } from "./ProjectCard";
import { ProjectToc } from "./ProjectToc";
import { projectAnchor, projectInHash } from "./hash";

/* Le portfolio classique : ce qui sort du cockpit au bouton ÉJECTION (ou de l'écran de
   chargement, ou directement par l'adresse #classique). Une page qui défile, pour lire
   vite ou sur un appareil modeste : présentation, projets avec une capture de chacun,
   compétences, contact. Tout le texte vient de content/profile.ts. */

interface Props {
  open: boolean;
  /** retour au cockpit ; absent quand la 3D ne peut pas tourner */
  onClose?: () => void;
  /** libellé du retour : « Retour au cockpit » ou « Entrer dans le cockpit » */
  closeLabel: string;
}

export function ClassicSite({ open, onClose, closeLabel }: Props) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  // la page monte depuis le bas (on vient d'être éjecté), et redescend au retour
  if (open && !mounted) setMounted(true);
  if (!open && visible) setVisible(false);
  useEffect(() => {
    if (open) {
      const id = requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setVisible(true);
          // arrivé par #classique/<projet> : directement sur ce projet, sinon en haut
          const target = projectInHash(location.hash);
          const el = target ? page.current?.querySelector(`#${projectAnchor(target)}`) : null;
          if (el) el.scrollIntoView();
          else if (page.current) page.current.scrollTop = 0;
          title.current?.focus({ preventScroll: true });
        }),
      );
      return () => cancelAnimationFrame(id);
    }
    const id = setTimeout(() => setMounted(false), 700);
    return () => clearTimeout(id);
  }, [open]);

  // Échap ramène au cockpit
  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (e: KeyboardEvent) => {
      // Échap ferme d'abord la capture agrandie, si elle est ouverte
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) onClose();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // les liens du menu font défiler la page elle-même (elle a sa propre barre de défilement)
  const go = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    page.current?.querySelector(e.currentTarget.hash)?.scrollIntoView({ behavior: "smooth" });
  };

  if (!mounted) return null;
  return (
    <div ref={page} className="site" data-on={visible} role="region" aria-label="Portfolio classique">
      <header className="site__bar">
        <a className="site__brand" href="#haut" onClick={go}>
          <OrbitLogo className="site__brand-logo" />
          <span>{PERSON.name}</span>
        </a>
        <nav className="site__nav" aria-label="Sections">
          <a href="#projets" onClick={go}>
            Projets
          </a>
          <a href="#competences" onClick={go}>
            Compétences
          </a>
          <a href="#contact" onClick={go}>
            Contact
          </a>
        </nav>
        {onClose && (
          <button type="button" className="site__cockpit" onClick={onClose}>
            {closeLabel}
          </button>
        )}
      </header>

      <section id="haut" className="site__hero" aria-labelledby="site-title">
        <div className="site__hero-text">
          <p className="site__kicker site__kicker--light">Portfolio</p>
          <h1 id="site-title" ref={title} tabIndex={-1}>
            {PERSON.name}
          </h1>
          <p className="site__lead">
            {PERSON.lead} {PERSON.place}.
          </p>
          <p className="site__profile">{PERSON.profile}</p>
          <p className="site__actions">
            <a className="site__btn site__btn--white" href="#projets" onClick={go}>
              Voir les projets
            </a>
            <a className="site__btn site__btn--line" href={GITHUB}>
              GitHub
            </a>
            <a className="site__btn site__btn--line" href={LINKEDIN}>
              LinkedIn
            </a>
          </p>
        </div>
        <OrbitLogo className="site__hero-logo" />
      </section>

      <section id="projets" className="site__section" aria-labelledby="site-projets">
        <h2 id="site-projets" className="site__kicker">
          Projets
        </h2>
        <ProjectToc page={page} />
        {PROJECTS.map((p) => (
          <ProjectCard key={p.key} project={p} />
        ))}
      </section>

      <section
        id="competences"
        className="site__section site__section--tint"
        aria-labelledby="site-competences"
      >
        <h2 id="site-competences" className="site__kicker">
          Compétences
        </h2>
        <ul className="site__skills">
          {SKILLS.map((s) => (
            <li key={s.key}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="contact" className="site__contact" aria-labelledby="site-contact">
        <h2 id="site-contact" className="site__kicker site__kicker--light">
          Contact
        </h2>
        <a className="site__mail" href={`mailto:${EMAIL}`}>
          {EMAIL}
        </a>
        <p>
          <a href={GITHUB}>{bare(GITHUB)}</a>
        </p>
        <p>
          <a href={LINKEDIN}>LinkedIn</a>
        </p>
        {onClose && (
          <button type="button" className="site__btn site__btn--white" onClick={onClose}>
            {closeLabel}
          </button>
        )}
      </section>
    </div>
  );
}

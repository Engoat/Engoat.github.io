import { useEffect, useState, type RefObject } from "react";
import { PROJECTS, type ProjectKey } from "../../content/profile";
import { projectAnchor, projectHash } from "./hash";

/* Le sommaire des projets, collé sous la barre pendant qu'on lit les projets. Il marque le projet
   à l'écran, et chaque lien donne une adresse qu'on peut partager (#classique/crible). */
export function ProjectToc({ page }: { page: RefObject<HTMLDivElement | null> }) {
  const [active, setActive] = useState<ProjectKey | null>(null);

  useEffect(() => {
    const root = page.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) setActive(e.target.id.replace("projet-", "") as ProjectKey);
      },
      { root, rootMargin: "-40% 0px -55% 0px" },
    );
    for (const p of PROJECTS) {
      const el = root.querySelector(`#${projectAnchor(p.key)}`);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [page]);

  const go = (key: ProjectKey) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    page.current?.querySelector(`#${projectAnchor(key)}`)?.scrollIntoView({ behavior: "smooth" });
    history.replaceState(null, "", location.pathname + location.search + projectHash(key));
  };

  return (
    <nav className="site__toc" aria-label="Projets">
      {PROJECTS.map((p) => (
        <a
          key={p.key}
          href={projectHash(p.key)}
          onClick={go(p.key)}
          aria-current={active === p.key ? "true" : undefined}
          style={{ "--brand": p.color } as React.CSSProperties}
        >
          {p.name}
        </a>
      ))}
    </nav>
  );
}

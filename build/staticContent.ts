import type { Plugin } from "vite";
import { EMAIL, GITHUB, LINKEDIN, PERSON, PROJECTS, SKILLS, bare } from "../src/content/profile.ts";

/* La version texte existe aussi sans JavaScript (et pour les robots qui ne l'exécutent pas) :
   elle est écrite dans index.html au build, depuis le même fichier de contenu que l'application.
   S'y ajoutent les données structurées (schema.org) et l'adresse publique du site. */

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** la page texte affichée quand JavaScript est coupé */
export function noscriptPage() {
  const esc = escapeHtml;
  return `<noscript><style>#root{display:none}</style><main class="eject eject--static"><article class="eject__page">
<p class="eject__kicker">Portfolio · version texte</p>
<h1>${esc(PERSON.name)}</h1>
<p class="eject__lead">${esc(PERSON.lead)} ${esc(PERSON.place)}.</p>
<h2>Profil</h2><p>${esc(PERSON.profile)}</p>
<h2>Compétences</h2><dl>${SKILLS.map((s) => `<dt>${esc(s.title)}</dt><dd>${esc(s.text)}</dd>`).join("")}</dl>
<h2>Projets</h2>${PROJECTS.map((p) => `<h3>${esc(p.name)}</h3><p>${esc(p.text)}</p><p>Code : <a href="${p.repo}">${bare(p.repo)}</a></p>`).join("")}
<h2>Contact</h2><p><a href="mailto:${EMAIL}">${EMAIL}</a></p><p><a href="${GITHUB}">${bare(GITHUB)}</a></p><p><a href="${LINKEDIN}">LinkedIn</a></p>
</article></main></noscript>`;
}

/** la fiche schema.org de la personne, pour les moteurs de recherche */
export function personJsonLd(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: PERSON.name,
    url: siteUrl,
    jobTitle: "Élève ingénieur en management des systèmes d'information",
    email: `mailto:${EMAIL}`,
    sameAs: [GITHUB, LINKEDIN],
  };
}

export function staticContent(siteUrl: string): Plugin {
  return {
    name: "contenu-statique",
    transformIndexHtml: (html) =>
      html
        .replaceAll("%SITE_URL%", siteUrl)
        .replace(
          "<!--structured-data-->",
          `<script type="application/ld+json">${JSON.stringify(personJsonLd(siteUrl))}</script>`,
        )
        .replace("<!--noscript-text-->", noscriptPage()),
  };
}

import { describe, expect, it } from "vitest";
import { escapeHtml, noscriptPage, personJsonLd, staticContent } from "../../build/staticContent";
import { PERSON, PROJECTS } from "../../src/content/profile";

describe("version sans JavaScript", () => {
  it("échappe le texte avant de l'écrire dans la page", () => {
    expect(escapeHtml(`<a href="x">L'été & co</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;L'été &amp; co&lt;/a&gt;",
    );
  });

  it("contient la personne et chaque projet avec le lien de son code", () => {
    const page = noscriptPage();
    expect(page).toContain(`<h1>${PERSON.name}</h1>`);
    for (const p of PROJECTS) {
      expect(page).toContain(`<h3>${escapeHtml(p.name)}</h3>`);
      expect(page).toContain(`href="${p.repo}"`);
    }
  });

  it("remplace les trois marques d'index.html", () => {
    const plugin = staticContent("https://exemple.test/");
    const hook = plugin.transformIndexHtml as (html: string) => string;
    const out = hook(`<link href="%SITE_URL%"><!--structured-data--><!--noscript-text-->`);
    expect(out).not.toMatch(/%SITE_URL%|<!--structured-data-->|<!--noscript-text-->/);
    expect(out).toContain('href="https://exemple.test/"');
    expect(out).toContain('"@type":"Person"');
    expect(personJsonLd("https://exemple.test/").url).toBe("https://exemple.test/");
  });
});

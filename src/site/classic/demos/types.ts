/* Une démo du portfolio classique : un morceau de l'application, dessiné au canevas comme elle
   (mêmes couleurs, vrais chiffres), qui avance d'une étape à chaque clic. */
export interface Demo {
  /** taille logique du dessin ; le canevas la met à l'échelle de la page */
  width: number;
  height: number;
  /** une phrase par étape : ce qu'elle montre (affichée sous le dessin, lue par les lecteurs d'écran) */
  steps: readonly string[];
  /** durée de l'animation d'une étape, en secondes */
  duration: number;
  /** ce que montre le dessin dans son ensemble, pour les lecteurs d'écran */
  label: string;
  /** dessine l'étape `step`, son animation avancée de k (0 → 1) */
  draw(g: CanvasRenderingContext2D, step: number, k: number): void;
}

export const fr = (n: number, digits = 1) => n.toFixed(digits).replace(".", ",");
export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
/** l'avancement d'une partie de l'animation, de a à b (fractions de k) */
export const span = (k: number, a: number, b: number) => clamp01((k - a) / (b - a));

import { ease, span, type Demo } from "./types";

/* Crible : la règle « Age entre 0 et 60 » passée sur un extrait de titanic.csv (le fichier de la
   capture), dans la palette de l'appli : encre, vermillon #E8432A et neutres teintés. */

const C = {
  fond: "#f6f1ec",
  carte: "#fffdfb",
  encre: "#1c1412",
  doux: "#5f524a",
  trait: "#ddd3c8",
  verm: "#e8432a",
  koFond: "#fbe1da",
  koTexte: "#a3321a",
  ok: "#2f7d4f",
};

/** un extrait de titanic.csv : identifiant, nom, âge, tarif */
export const ROWS: readonly [number, string, number, number][] = [
  [1, "Braund, Mr. Owen Harris", 22, 7.25],
  [2, "Cumings, Mrs. John Bradley", 38, 71.28],
  [3, "Heikkinen, Miss. Laina", 26, 7.93],
  [4, "Futrelle, Mrs. Jacques Heath", 35, 53.1],
  [5, "Allen, Mr. William Henry", 35, 8.05],
  [7, "McCarthy, Mr. Timothy J", 54, 51.86],
  [8, "Palsson, Master. Gosta Leonard", 2, 21.08],
  [34, "Wheadon, Mr. Edward H", 66, 10.5],
  [97, "Goldschmidt, Mr. George B", 71, 34.65],
];
export const failing = (min: number, max: number) => ROWS.filter(([, , age]) => age < min || age > max);
const KO = failing(0, 60);
const surname = (name: string) => name.split(",")[0];

export const cribleDemo: Demo = {
  width: 1040,
  height: 440,
  duration: 1.4,
  label: "Un extrait de titanic.csv et la règle Age entre 0 et 60 ; les lignes en défaut sont surlignées.",
  steps: [
    `titanic.csv est chargé dans le navigateur : ${ROWS.length} lignes de l'extrait, aucun envoi à un serveur.`,
    "On écrit une règle : l'âge doit être compris entre 0 et 60. Crible la passe sur chaque ligne.",
    `${KO.length} lignes en défaut : ${KO.map(([, n, a]) => `${surname(n)} (${a} ans)`).join(" et ")}.`,
    "Le rapport s'exporte : la règle, son nombre de lignes en défaut, et ces lignes.",
  ],
  draw(g, step, k) {
    g.fillStyle = C.fond;
    g.fillRect(0, 0, 1040, 440);
    // la table
    const x = 40,
      y = 70,
      w = step >= 3 ? 600 : 960,
      rh = 36;
    const cols: [string, number][] = [
      ["PassengerId", 0],
      ["Name", 130],
      ["Age", w - 230],
      ["Fare", w - 120],
    ];
    g.fillStyle = C.encre;
    g.font = '700 26px "Barlow Condensed"';
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("titanic.csv", x, 36);
    g.fillStyle = C.doux;
    g.font = '500 14px "IBM Plex Mono"';
    g.fillText(`${ROWS.length} lignes · 4 colonnes`, x + 130, 38);
    if (step >= 1) {
      // la règle, en pastille
      g.globalAlpha = step === 1 ? ease(span(k, 0, 0.3)) : 1;
      g.fillStyle = C.verm;
      g.beginPath();
      g.roundRect(x + 380, 20, 230, 34, 17);
      g.fill();
      g.fillStyle = "#fff";
      g.font = '600 14px "IBM Plex Mono"';
      g.fillText("Age ≥ 0 et ≤ 60", x + 400, 38);
      g.globalAlpha = 1;
    }
    g.fillStyle = C.carte;
    g.strokeStyle = C.trait;
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(x, y, w, rh * (ROWS.length + 1), 6);
    g.fill();
    g.stroke();
    g.fillStyle = C.doux;
    g.font = '600 13px "IBM Plex Mono"';
    for (const [name, cx] of cols) g.fillText(name, x + 16 + cx, y + rh / 2);
    const shown = step === 0 ? Math.round(ROWS.length * span(k, 0, 0.8)) : ROWS.length;
    const scan = step === 1 ? span(k, 0.25, 1) * ROWS.length : step > 1 ? ROWS.length : -1;
    ROWS.slice(0, shown).forEach(([id, name, age, fare], i) => {
      const ry = y + rh * (i + 1);
      const bad = age < 0 || age > 60;
      const checked = i < scan;
      if (checked && bad) {
        g.fillStyle = C.koFond;
        g.fillRect(x + 1, ry, w - 2, rh);
      }
      g.strokeStyle = C.trait;
      g.beginPath();
      g.moveTo(x, ry + 0.5);
      g.lineTo(x + w, ry + 0.5);
      g.stroke();
      g.fillStyle = checked && bad ? C.koTexte : C.encre;
      g.font = '500 15px "Instrument Sans"';
      g.fillText(String(id), x + 16, ry + rh / 2);
      g.fillText(name, x + 146, ry + rh / 2);
      g.font = `${checked && bad ? 700 : 500} 15px "IBM Plex Mono"`;
      g.fillText(String(age), x + 16 + w - 230, ry + rh / 2);
      g.font = '500 15px "IBM Plex Mono"';
      g.fillText(fare.toFixed(2), x + 16 + w - 120, ry + rh / 2);
      if (checked) {
        g.fillStyle = bad ? C.verm : C.ok;
        g.font = '700 15px "IBM Plex Mono"';
        g.fillText(bad ? "✕" : "✓", x + w - 30, ry + rh / 2);
      }
    });
    // la barre qui passe sur les lignes
    if (step === 1 && scan < ROWS.length) {
      g.fillStyle = C.verm;
      g.globalAlpha = 0.18;
      g.fillRect(x, y + rh * (1 + Math.floor(Math.max(0, scan))), w, rh);
      g.globalAlpha = 1;
    }
    if (step >= 2 && step < 3) {
      g.globalAlpha = ease(span(k, 0, 0.5));
      g.fillStyle = C.verm;
      g.font = '700 22px "Barlow Condensed"';
      g.textAlign = "right";
      g.fillText(`${KO.length} / ${ROWS.length} EN DÉFAUT`, x + w, 38);
      g.textAlign = "left";
      g.globalAlpha = 1;
    }
    // le rapport
    if (step >= 3) {
      const rx = 680,
        ry = 70,
        t = ease(span(k, 0, 0.6));
      g.globalAlpha = t;
      g.fillStyle = "#fff";
      g.strokeStyle = C.trait;
      g.beginPath();
      g.roundRect(rx, ry + (1 - t) * 20, 320, 330, 8);
      g.fill();
      g.stroke();
      g.fillStyle = C.verm;
      g.fillRect(rx, ry + (1 - t) * 20, 320, 6);
      g.fillStyle = C.encre;
      g.font = '700 24px "Barlow Condensed"';
      g.fillText("RAPPORT", rx + 20, ry + 40);
      g.font = '500 14px "IBM Plex Mono"';
      g.fillStyle = C.doux;
      g.fillText("titanic.csv", rx + 20, ry + 70);
      g.fillStyle = C.encre;
      g.font = '600 15px "Instrument Sans"';
      g.fillText("Age ≥ 0 et ≤ 60", rx + 20, ry + 114);
      g.fillStyle = C.verm;
      g.font = '700 15px "IBM Plex Mono"';
      g.textAlign = "right";
      g.fillText(`${KO.length} lignes`, rx + 300, ry + 114);
      g.textAlign = "left";
      KO.forEach(([id, name, age], i) => {
        g.fillStyle = C.koTexte;
        g.font = '500 14px "IBM Plex Mono"';
        g.fillText(`ligne ${id} · ${surname(name)} · ${age}`, rx + 20, ry + 150 + i * 28);
      });
      g.fillStyle = C.doux;
      g.font = '500 13px "IBM Plex Mono"';
      g.fillText("rapport-crible-titanic.html", rx + 20, ry + 300);
      g.globalAlpha = 1;
    }
  },
};

import { PROJECTS } from "../../content/profile";
import type { CockpitCommand } from "../../cockpit/bridge";

/* Les commandes du cockpit au clavier et pour les lecteurs d'écran : invisibles,
   elles apparaissent dès qu'on y entre avec Tab. */
const COMMANDS: [CockpitCommand, string][] = [
  ["dossier", "Dossier"],
  ["contact", "Contact"],
  ["planetes", "Maquette des planètes : sortir ou rentrer"],
  ...PROJECTS.map((p): [CockpitCommand, string] => [
    `target_${p.key}`,
    "Viser " + p.name + " (puis piloter jusqu'à elle)",
  ]),
  ["next", "Visite : phrase suivante"],
  ["lights", "Feux cabine"],
  ["eject", "Éjection : portfolio classique"],
];

export function KeyboardNav({ onAct }: { onAct: (key: CockpitCommand) => void }) {
  return (
    <nav className="sr" aria-label="Commandes du cockpit">
      {COMMANDS.map(([key, label]) => (
        <button key={key} type="button" onClick={() => onAct(key)}>
          {label}
        </button>
      ))}
    </nav>
  );
}

import * as THREE from "three";
import type { ProjectKey } from "../../content/profile";
import type { Ctx } from "../context";
import type { Commands } from "../controls/commands";
import type { Flight } from "../flight/flight";
import type { createPilot } from "../flight/pilot";
import { buttonKey, isMesh } from "../lib/three";
import type { OrreryControl } from "../orrery/control";
import type { Slip } from "../printer/slip";
import type { Director } from "../tours/director";

export interface PointerDeps {
  ctx: Ctx;
  canvas: HTMLCanvasElement;
  slip: Slip;
  director: Director;
  flight: Flight;
  orrery: OrreryControl;
  pilot: ReturnType<typeof createPilot>;
  commands: Commands;
}

/* Clics : commandes du cockpit, ruban, miniature de la maquette, ou planète vue par le hublot.
   Au clavier, → ou Entrée font avancer la visite. Renvoie de quoi tout détacher. */
export function bindPointer({ ctx, canvas, slip, director, flight, orrery, pilot, commands }: PointerDeps) {
  const { camera } = ctx;
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  const caps: THREE.Object3D[] = Object.values(ctx.buttons).map((b) => b.cap);
  slip.mesh.userData.button = { key: "tear" };
  caps.push(slip.mesh);
  const blockers: THREE.Object3D[] = [];
  ctx.cockpit.traverse((o) => {
    if (isMesh(o) && !(o.userData as { skip?: boolean }).skip && o !== slip.mesh && o !== director.hud.mesh)
      blockers.push(o);
  });

  function aim(e: PointerEvent | MouseEvent) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  }
  function pickButton(): string | null {
    const hit = ray.intersectObjects(caps, false).find((h) => h.object.visible);
    return hit ? buttonKey(hit.object) : null;
  }
  // une planète du hublot, si rien du cockpit ne la cache (en vol libre seulement)
  function pickPlanet(): ProjectKey | null {
    if (flight.state.state !== "home") return null;
    const meshes = Object.values(ctx.planets).map((p) => p.mesh);
    const hit = ray.intersectObjects(meshes, false).at(0);
    if (!hit) return null;
    const wall = ray.intersectObjects(blockers, false).at(0);
    return wall && wall.distance < hit.distance
      ? null
      : (hit.object.userData as { planet: ProjectKey }).planet;
  }
  // une miniature de la maquette (elles ne se touchent que maquette sortie, au repos)
  function pickMini(): ProjectKey | null {
    if (flight.state.state !== "home" || !orrery.state.open) return null;
    const hit = ray.intersectObjects(orrery.hits, false).find((h) => h.object.visible);
    const key = hit ? buttonKey(hit.object) : null;
    return key ? (key.slice(5) as ProjectKey) : null;
  }
  // « Suivant », dessiné sur la vitre sous le texte de la tour de contrôle
  function pickNext() {
    if (!director.hud.mesh.visible) return false;
    const hit = ray.intersectObject(director.hud.mesh, false).at(0);
    return !!hit?.uv && director.hud.hitsNext(hit.uv);
  }
  const onMove = (e: PointerEvent) => {
    aim(e);
    const mini = pickMini();
    orrery.hover(mini);
    // la carte détaillée de la planète survolée se prépare à l'avance : le départ ne saccade pas
    if (mini && mini !== warmed) {
      warmed = mini;
      setTimeout(() => {
        if (flight.state.state === "home" && flight.state.near === mini) ctx.detailPlanet(mini);
      }, 150);
    }
    canvas.classList.toggle("hot", pickNext() || !!pickButton() || mini !== null || !!pickPlanet());
  };
  let warmed: ProjectKey | null = null;
  const onClick = (e: MouseEvent) => {
    if (pilot.consumeDrag()) return; // fin d'un regard glissé, pas un clic
    aim(e);
    if (pickNext()) {
      director.next();
      return;
    }
    const key = pickButton();
    if (key && !key.startsWith("mini_")) {
      commands.act(key);
      return;
    }
    const target = pickMini() ?? pickPlanet();
    if (target) commands.act("target_" + target);
  };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("click", onClick);
  // au clavier : → ou Entrée font avancer la visite (sauf si un bouton de la page a le focus)
  const onKey = (e: KeyboardEvent) => {
    if (!director.state.active || (e.key !== "ArrowRight" && e.key !== "Enter")) return;
    const el = document.activeElement;
    if (el && el !== document.body && el !== canvas) return;
    e.preventDefault();
    director.next();
  };
  addEventListener("keydown", onKey);

  return () => {
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("click", onClick);
    removeEventListener("keydown", onKey);
  };
}

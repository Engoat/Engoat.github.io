import type { Button, Ctx } from "../context";
import type { ProjectKey } from "../../content/profile";
import type { Slip } from "../printer/slip";
import type { Flight } from "../flight/flight";
import type { OrreryControl } from "../orrery/control";
import { pressButton } from "./press";
import { ease } from "../lib/tween";
import { PLATE_GLOW } from "../cabin/cabin";

/* Un clic pendant une animation n'est pas perdu : il attend son tour. Un second clic
   sur la commande déjà en cours (double-clic) est ignoré, sinon il déferait aussitôt
   ce qu'on vient de demander. */
export function createCommands(ctx: Ctx, slip: Slip, flight: Flight, orrery: OrreryControl) {
  let busy = false,
    current: string | null = null,
    queued: string | null = null;

  function act(key: string) {
    if (busy) {
      if (key !== current) queued = key;
      return;
    }
    void run(key);
  }

  async function exclusive(key: string, job: () => Promise<void>) {
    busy = true;
    current = key;
    try {
      await job();
    } finally {
      busy = false;
      current = null;
      if (queued) {
        const k = queued;
        queued = null;
        void run(k);
      }
    }
  }

  const tearOpenSlip = async () => {
    if (!slip.state.open) return;
    const b = ctx.buttons[slip.state.open] as Button | undefined;
    if (b && !b.kind) b.on = false;
    await slip.tear();
  };

  /** PLANÈTES : en vol, sort ou rentre la maquette (la carte du système) ; en orbite, on repart */
  async function planetes() {
    await pressButton(ctx, "planetes");
    const b = ctx.buttons.planetes;
    if (flight.state.state === "there") {
      await tearOpenSlip();
      await flight.undock();
      return;
    }
    if (flight.state.state !== "home") return;
    await tearOpenSlip();
    await orrery.toggle();
    if (!b.kind) b.on = orrery.state.open;
  }

  /** viser un projet : sa miniature sur la maquette, ou un clic sur la planète. Un second clic sur la
      planète déjà visée lance le pilote automatique ; à portée, viser vaut se mettre en orbite */
  async function target(key: ProjectKey) {
    if (flight.state.state !== "home") return;
    if (orrery.state.open) await pressButton(ctx, "mini_" + key);
    if (flight.state.near === key) {
      await dock(key);
      return;
    }
    if (flight.state.target === key) {
      flight.engage(key);
      return;
    }
    flight.setTarget(key);
  }

  /** se mettre en orbite (seulement à portée), ou, en orbite, repartir */
  async function dock(key: ProjectKey) {
    await tearOpenSlip();
    if (flight.state.state === "there") {
      await pressButton(ctx, "planetes");
      await flight.undock();
      return;
    }
    if (flight.state.state !== "home") return;
    if (flight.state.near !== key) {
      flight.engage(key);
      return;
    }
    const b = ctx.buttons.planetes;
    if (!b.kind) b.on = false;
    void orrery.close();
    await flight.dock(key);
  }

  function run(key: string) {
    return exclusive(key, async () => {
      if (key === "tear") {
        await tearOpenSlip();
        return;
      }
      if (key === "planetes") {
        await planetes();
        return;
      }
      // « target_nexus » vise ; « engage_nexus » met en orbite (à portée) ou ramène en vol (fin de visite)
      if (key.startsWith("target_")) {
        await target(key.slice(7) as ProjectKey);
        return;
      }
      if (key.startsWith("mini_")) {
        await target(key.slice(5) as ProjectKey);
        return;
      }
      if (key.startsWith("engage_")) {
        await dock(key.slice(7) as ProjectKey);
        return;
      }
      await pressButton(ctx, key);
      if (key === "lights") {
        ctx.night.on = !ctx.night.on;
      } else if (key === "eject") {
        await tearOpenSlip();
        ctx.ui.openSite();
      } else if (slip.state.open === key) {
        await tearOpenSlip();
      } else {
        await tearOpenSlip();
        const b = ctx.buttons[key];
        if (!b.kind) b.on = true;
        await slip.print(key);
      }
    });
  }

  /* Le visiteur arrive dans un cockpit éteint, éclairé par le seul soleil du hublot.
     La main droite bascule FEUX CABINE ; le plafonnier hésite puis tient ; les voyants
     s'allument un par un (test des lampes) ; les aiguilles montent en bout d'échelle et
     reviennent ; la plaque du pilote s'éclaire. */
  const LAMP_TEST = ["dossier", "planetes", "contact"];
  function boot() {
    const { power, anim } = ctx;
    return exclusive("boot", async () => {
      // un temps dans le noir, une fois l'écran de chargement ouvert
      await anim.wait(0.6);
      await pressButton(ctx, "lights");
      power.k = 1;
      for (const [d, v] of [
        [0.05, 0.7],
        [0.07, 0],
        [0.05, 0.9],
        [0.12, 0.15],
        [0.06, 1],
        [0.05, 0.4],
        [0.35, 1],
      ]) {
        power.dome = v;
        await anim.wait(d);
      }
      for (const k of LAMP_TEST) {
        power.lamp = k;
        await anim.wait(0.09);
      }
      power.lamp = null;
      await anim.tween(1.2, (k) => {
        power.test = Math.sin(Math.PI * ease(k));
      });
      power.test = 0;
      await anim.tween(0.35, (k) => {
        ctx.plateMat.emissiveIntensity = PLATE_GLOW * 2.2 * ease(k);
      });
      await anim.tween(0.8, (k) => {
        ctx.plateMat.emissiveIntensity = PLATE_GLOW * (2.2 - 1.2 * ease(k));
      });
    });
  }

  /** retour du portfolio classique : le capot de l'éjection se referme */
  function siteClosed() {
    const b = ctx.buttons.eject;
    if (b.kind !== "guard" || !b.hinge) return;
    b.lever.rotation.x = 0.5;
    const hinge = b.hinge,
      h0 = hinge.rotation.x;
    void ctx.anim.tween(0.3, (k) => {
      hinge.rotation.x = h0 * (1 - ease(k));
    });
  }

  return { act, boot, siteClosed };
}
export type Commands = ReturnType<typeof createCommands>;

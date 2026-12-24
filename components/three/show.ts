import type { LayerStackScene } from './scenes/layer-stack';
import { clamp } from './types';

type Stage = { apart: boolean; working: boolean };

/**
 * One round of the show in the intro. The finished page gets clicked and comes apart,
 * the click runs down to the servers, they send up another design sheet by sheet, and
 * the page closes again. Times are in seconds.
 */
const round: [at: number, act: (scene: LayerStackScene, stage: Stage) => boolean | void][] = [
  [0.7, (scene) => scene.aim('menu')],
  [1.9, (scene) => scene.aim('button')],
  [3.3, (scene) => scene.press()],
  [
    3.5,
    (scene, stage) => {
      stage.apart = true;
      scene.aim('away');
    },
  ],
  // The click has reached the servers
  [
    4.95,
    (scene, stage) => {
      stage.working = true;
      return scene.change();
    },
  ],
  [7.9, (_, stage) => void (stage.working = false)],
  [8.3, (_, stage) => void (stage.apart = false)],
];
const PRESS = 3.3;
const LENGTH = 9.6;

/** Runs the show on a scene. Call `frame` before every frame. */
export function createShow(scene: LayerStackScene) {
  const stage: Stage = { apart: false, working: false };
  let time = 0;
  let next = 0;

  return {
    /** `away` is how far the visitor has scrolled off, 0 to 1. It closes the page, whatever is going on. */
    frame(delta: number, away: number) {
      time += delta;
      while (next < round.length && time >= round[next][0]) {
        // Not ready yet: the show waits here
        if (round[next][1](scene, stage) === false) {
          time = round[next][0];
          break;
        }
        next++;
      }
      if (time >= LENGTH) time = next = 0;

      const { targets } = scene;
      targets.spread = stage.apart ? 1 - away : 0;
      targets.turn = stage.apart ? away : 1;
      targets.finish = stage.apart ? clamp(away * 1.6 - 0.6) : 1;
      targets.work = stage.working ? 1 : 0;
    },
    /** The visitor clicks the page themselves */
    press() {
      if (stage.apart || time >= PRESS) return;
      time = PRESS;
      next = round.findIndex(([at]) => at === PRESS);
    },
  };
}

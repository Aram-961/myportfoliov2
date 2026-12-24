'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

import { cn } from '@/lib/utils';
import type { Scene, SceneContext } from './types';

type Props<S extends Scene> = {
  /** Builds the scene. Import three.js in here, so it only loads when the scene is needed. */
  create: (context: SceneContext) => Promise<S>;
  /** Called with the scene once it draws, and with null if this device can't show it. */
  onReady?: (scene: S | null) => void;
  className?: string;
};

function canDraw() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return false;
  return typeof WebGL2RenderingContext !== 'undefined';
}

function deviceQuality(): SceneContext['quality'] {
  const { deviceMemory } = navigator as Navigator & { deviceMemory?: number };
  const small = window.matchMedia('(max-width: 767px)').matches;
  return small || (deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency ?? 8) < 4 ? 'low' : 'high';
}

const whenIdle = (run: () => void) => {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(run, { timeout: 1200 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(run, 200);
  return () => clearTimeout(id);
};

/** Seconds from one picture to the next with little to draw. An iPhone in Low Power Mode never shows more than 30 a second. */
const displayPace = () =>
  new Promise<number>((done) => {
    const times: number[] = [];
    const next = (time: number) => {
      times.push(time);
      if (times.length < 12) requestAnimationFrame(next);
      else done(Math.min(...times.slice(1).map((later, i) => later - times[i])) / 1000);
    };
    requestAnimationFrame(next);
  });

/**
 * Hosts a three.js scene. It loads the scene shortly before it scrolls into view,
 * pauses it while it's off screen or the tab is hidden, and lowers the resolution
 * on devices that can't keep up.
 */
export default function SceneCanvas<S extends Scene>({ create, onReady, className }: Props<S>) {
  const holder = useRef<HTMLDivElement>(null);
  const build = useEffectEvent(create);
  const report = useEffectEvent((scene: S | null) => onReady?.(scene));

  useEffect(() => {
    const root = holder.current;
    if (!root) return;
    if (!canDraw()) {
      report(null);
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%;opacity:0;transition:opacity .9s ease';
    root.append(canvas);

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const quality = deviceQuality();
    let ratio = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.75);
    let scene: S | null = null;
    let started = false;
    let gone = false;
    let visible = false;
    let request = 0;
    let last = 0;
    let elapsed = 0;
    let slow = 0;
    let tooLong = 0.026;
    let cancelIdle = () => {};

    const fit = () => {
      const { clientWidth, clientHeight } = root;
      if (scene && clientWidth && clientHeight) scene.resize(clientWidth, clientHeight, ratio);
    };

    const tick = (time: number) => {
      request = requestAnimationFrame(tick);
      const delta = (time - last) / 1000;
      last = time;
      elapsed += Math.min(delta, 0.05);
      scene?.frame(Math.min(delta, 0.05), elapsed);
      // Consistently under ~40 fps, and that's not just the pace of the display: draw fewer pixels
      slow = delta > tooLong ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 45 && ratio > 1) {
        ratio = Math.max(1, ratio * 0.75);
        slow = 0;
        fit();
      }
    };

    const update = () => {
      const run = Boolean(scene) && visible && !document.hidden && !motion.matches;
      if (run && !request) {
        last = performance.now();
        slow = 0;
        request = requestAnimationFrame(tick);
      } else if (!run && request) {
        cancelAnimationFrame(request);
        request = 0;
      }
    };

    const start = async () => {
      started = true;
      try {
        const [built, pace] = await Promise.all([build({ canvas, quality, still: motion.matches, ratio }), displayPace()]);
        if (gone) {
          built.dispose();
          return;
        }
        scene = built;
        tooLong = Math.max(tooLong, pace * 1.5);
        fit();
        report(built);
        canvas.style.opacity = '1';
        update();
      } catch (error) {
        // No WebGL, or the graphics driver refused: the page works without it
        console.warn('3D scene skipped', error);
        canvas.remove();
        if (!gone) report(null);
      }
    };

    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started) return;
        nearby.disconnect();
        cancelIdle = whenIdle(() => void start());
      },
      { rootMargin: '60% 0px' }
    );
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const size = new ResizeObserver(fit);
    const lost = (event: Event) => {
      event.preventDefault();
      canvas.style.opacity = '0';
    };
    const restored = () => {
      // three.js listens for this too, and has to go first
      setTimeout(async () => {
        await scene?.restore?.();
        if (gone) return;
        fit();
        canvas.style.opacity = '1';
      });
    };

    nearby.observe(root);
    onScreen.observe(root);
    size.observe(root);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    document.addEventListener('visibilitychange', update);
    motion.addEventListener('change', update);

    return () => {
      gone = true;
      cancelIdle();
      cancelAnimationFrame(request);
      nearby.disconnect();
      onScreen.disconnect();
      size.disconnect();
      document.removeEventListener('visibilitychange', update);
      motion.removeEventListener('change', update);
      scene?.dispose();
      canvas.remove();
    };
  }, []);

  return <div ref={holder} aria-hidden className={cn('pointer-events-none', className)} />;
}

'use client';

import LayerStack from './three/LayerStack';
import { createShow } from './three/show';
import type { LayerContent } from './three/scenes/designs/kit';
import type { LayerStackScene, LayerTargets } from './three/scenes/layer-stack';
import { clamp } from './three/types';

const closed: LayerTargets = { spread: 0, turn: 1, finish: 1, build: 5, work: 0 };
const apart: LayerTargets = { spread: 1, turn: 0, finish: 0, build: 5, work: 0.5 };

/**
 * Runs the show: the finished page comes apart, the servers send up another design, and
 * it closes again. Scrolling away closes it too.
 */
function drive(scene: LayerStackScene, still: boolean) {
  if (still) return () => {};
  const show = createShow(scene);
  let away = 0;
  scene.onFrame = (delta) => show.frame(delta, away);

  const box = () => scene.canvas.getBoundingClientRect();
  const scroll = () => {
    // It starts to close once it's on its way out at the top
    const start = Math.min(box().top + window.scrollY, window.innerHeight * 0.1);
    away = clamp((start - box().top) / (Math.min(window.innerHeight, 900) * 0.62));
  };
  const point = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') scene.setPointer({ x: event.clientX, y: event.clientY });
  };
  const leave = () => scene.setPointer(null);
  const click = (event: MouseEvent) => {
    const { left, right, top, bottom } = box();
    const inside = event.clientX > left && event.clientX < right && event.clientY > top && event.clientY < bottom;
    if (inside && !(event.target as Element).closest('a, button')) show.press();
  };

  scroll();
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('pointermove', point, { passive: true });
  window.addEventListener('click', click);
  document.documentElement.addEventListener('pointerleave', leave);
  return () => {
    scene.onFrame = null;
    window.removeEventListener('scroll', scroll);
    window.removeEventListener('pointermove', point);
    window.removeEventListener('click', click);
    document.documentElement.removeEventListener('pointerleave', leave);
  };
}

export default function HeroLayers({ content, className }: { content: LayerContent; className?: string }) {
  return (
    <LayerStack
      content={content}
      initial={(still) => (still ? apart : closed)}
      changing
      drive={drive}
      className={className}
    />
  );
}

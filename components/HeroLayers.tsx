'use client';

import LayerStack from './three/LayerStack';
import type { LayerContent } from './three/scenes/layer-art';
import type { LayerStackScene, LayerTargets } from './three/scenes/layer-stack';
import { clamp } from './three/types';

const assembled: LayerTargets = { spread: 0, turn: 1, finish: 1, build: 5 };
const exploded: LayerTargets = { spread: 1, turn: 0, finish: 0, build: 5 };

/**
 * The finished page appears first, then comes apart into its layers. Scrolling
 * away puts it back together.
 */
function drive(scene: LayerStackScene, still: boolean) {
  if (still) return () => {};
  let opened = false;

  const update = () => {
    const distance = Math.min(window.innerHeight, 900) * 0.62;
    const scrolled = clamp(window.scrollY / distance);
    Object.assign(
      scene.targets,
      opened ? { spread: 1 - scrolled, turn: scrolled, finish: clamp(scrolled * 1.6 - 0.6) } : assembled
    );
  };
  const point = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') scene.setPointer({ x: event.clientX, y: event.clientY });
  };
  const leave = () => scene.setPointer(null);

  const timer = setTimeout(() => {
    opened = true;
    update();
  }, 1000);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('pointermove', point, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  return () => {
    clearTimeout(timer);
    window.removeEventListener('scroll', update);
    window.removeEventListener('pointermove', point);
    document.documentElement.removeEventListener('pointerleave', leave);
  };
}

export default function HeroLayers({ content, className }: { content: LayerContent; className?: string }) {
  return (
    <LayerStack
      content={content}
      initial={(still) => (still ? exploded : assembled)}
      drive={drive}
      className={className}
    />
  );
}

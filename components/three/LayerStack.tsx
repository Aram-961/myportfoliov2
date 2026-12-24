'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

import SceneCanvas from './SceneCanvas';
import type { LayerContent } from './scenes/designs/kit';
import type { LayerStackScene, LayerTargets } from './scenes/layer-stack';
import { breathe, type SceneContext } from './types';

/**
 * The website taken apart into sheets, above the servers it comes from. `drive` moves it
 * and returns a cleanup function; with `changing` it goes through several designs.
 */
export default function LayerStack({
  content,
  initial,
  changing = false,
  drive,
  onUnavailable,
  className,
}: {
  content: LayerContent;
  initial: (still: boolean) => LayerTargets;
  changing?: boolean;
  drive: (scene: LayerStackScene, still: boolean) => () => void;
  onUnavailable?: () => void;
  className?: string;
}) {
  const scene = useRef<LayerStackScene | null>(null);
  const still = useRef(false);
  const stop = useRef<(() => void) | null>(null);

  const create = async (context: SceneContext) => {
    still.current = context.still;
    const { createLayerStack } = await import('./scenes/layer-stack');
    await breathe();
    return createLayerStack(context, content, { initial: initial(context.still), changing });
  };

  const onReady = (ready: LayerStackScene | null) => {
    stop.current?.();
    stop.current = null;
    scene.current = ready;
    if (ready) {
      ready.setContent(content);
      stop.current = drive(ready, still.current);
    } else {
      onUnavailable?.();
    }
  };

  // The public page never changes while it's open, but the dashboard's preview does
  const key = JSON.stringify(content);
  const redraw = useEffectEvent(() => scene.current?.setContent(content));
  useEffect(() => {
    const id = setTimeout(redraw, 150);
    return () => clearTimeout(id);
  }, [key]);

  useEffect(() => () => stop.current?.(), []);

  return <SceneCanvas<LayerStackScene> create={create} onReady={onReady} className={className} />;
}

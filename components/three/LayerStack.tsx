'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

import SceneCanvas from './SceneCanvas';
import type { LayerContent } from './scenes/layer-art';
import type { LayerStackScene, LayerTargets } from './scenes/layer-stack';
import type { SceneContext } from './types';

/** The exploded interface. `drive` connects it to scrolling and returns a cleanup function. */
export default function LayerStack({
  content,
  initial,
  drive,
  onUnavailable,
  className,
}: {
  content: LayerContent;
  initial: (still: boolean) => LayerTargets;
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
    return createLayerStack(context, content, initial(context.still));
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

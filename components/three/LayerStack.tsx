'use client';

import { useCallback, useEffect, useRef } from 'react';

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
  const latest = useRef({ content, initial, drive, onUnavailable });
  latest.current = { content, initial, drive, onUnavailable };
  const scene = useRef<LayerStackScene | null>(null);
  const still = useRef(false);
  const stop = useRef<(() => void) | null>(null);

  const create = useCallback(async (context: SceneContext) => {
    still.current = context.still;
    const { createLayerStack } = await import('./scenes/layer-stack');
    return createLayerStack(context, latest.current.content, latest.current.initial(context.still));
  }, []);

  const onReady = useCallback((ready: LayerStackScene | null) => {
    stop.current?.();
    stop.current = null;
    scene.current = ready;
    if (ready) {
      ready.setContent(latest.current.content);
      stop.current = latest.current.drive(ready, still.current);
    } else {
      latest.current.onUnavailable?.();
    }
  }, []);

  // The public page never changes while it's open, but the dashboard's preview does
  const key = JSON.stringify(content);
  useEffect(() => {
    const id = setTimeout(() => scene.current?.setContent(latest.current.content), 150);
    return () => clearTimeout(id);
  }, [key]);

  useEffect(() => () => stop.current?.(), []);

  return <SceneCanvas<LayerStackScene> create={create} onReady={onReady} className={className} />;
}

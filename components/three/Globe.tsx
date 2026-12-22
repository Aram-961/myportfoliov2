'use client';

import { useCallback, useEffect, useRef, type PointerEvent } from 'react';

import { cn } from '@/lib/utils';
import SceneCanvas from './SceneCanvas';
import type { GlobeScene } from './scenes/globe';
import type { SceneContext } from './types';

/** A globe turned to where you are, lit by where the sun is right now. It can be spun by dragging. */
export default function Globe({
  latitude,
  longitude,
  label,
  className,
}: {
  latitude: number;
  longitude: number;
  label: string;
  className?: string;
}) {
  const scene = useRef<GlobeScene | null>(null);
  const last = useRef<{ x: number; y: number } | null>(null);

  const place = useRef({ latitude, longitude });
  place.current = { latitude, longitude };

  const create = useCallback(async (context: SceneContext) => {
    const { createGlobe } = await import('./scenes/globe');
    return createGlobe(context, place.current);
  }, []);
  const onReady = useCallback((ready: GlobeScene | null) => {
    scene.current = ready;
    ready?.setPlace(place.current);
  }, []);
  useEffect(() => scene.current?.setPlace({ latitude, longitude }), [latitude, longitude]);

  const press = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    last.current = { x: event.clientX, y: event.clientY };
    scene.current?.setHeld(true);
  };
  const move = (event: PointerEvent) => {
    if (!last.current) return;
    scene.current?.drag(event.clientX - last.current.x, event.clientY - last.current.y);
    last.current = { x: event.clientX, y: event.clientY };
  };
  const release = () => {
    last.current = null;
    scene.current?.setHeld(false);
  };

  return (
    <div
      role='img'
      aria-label={label}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      className={cn('cursor-grab touch-pan-y select-none active:cursor-grabbing', className)}
    >
      <SceneCanvas<GlobeScene> create={create} onReady={onReady} className='h-full w-full' />
    </div>
  );
}

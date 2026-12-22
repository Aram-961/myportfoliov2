'use client';

import Image from 'next/image';
import { useEffect, useRef, type PointerEvent } from 'react';

import type { LiquidStage } from './scenes/liquid';

/** A project screenshot that ripples under the mouse. Without WebGL, on touch, or with reduced motion it's a normal image. */
export default function LiquidImage({
  src,
  alt,
  sizes,
  liquid,
}: {
  src: string;
  alt: string;
  sizes: string;
  liquid: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<LiquidStage | null>(null);
  const unavailable = useRef(false);

  useEffect(() => {
    const element = frame.current;
    return () => {
      if (element) stage.current?.release(element);
    };
  }, [src]);

  const enter = async (event: PointerEvent<HTMLDivElement>) => {
    const element = event.currentTarget;
    const image = element.querySelector('img');
    if (!liquid || unavailable.current || event.pointerType !== 'mouse' || !image?.complete || !image.naturalWidth) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      stage.current ??= (await import('./scenes/liquid')).liquidStage();
      stage.current.attach(element, image);
    } catch (error) {
      unavailable.current = true;
      console.warn('Image effect skipped', error);
    }
  };

  return (
    <div
      ref={frame}
      className='absolute inset-0'
      onPointerEnter={enter}
      onPointerMove={(event) => stage.current?.push(event.clientX, event.clientY)}
      onPointerLeave={(event) => stage.current?.leave(event.currentTarget)}
    >
      <Image src={src} alt={alt} fill sizes={sizes} className='object-cover object-left-top' />
    </div>
  );
}

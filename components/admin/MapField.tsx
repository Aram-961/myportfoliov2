'use client';

import { useEffect, useRef, type PointerEvent } from 'react';

import { landPoints } from '@/components/three/scenes/land';
import { useEditor } from './editor';
import { NumberField } from './fields';

// A flat map in the same dots as the globe. Antarctica and the far north are left out.
const north = 80;
const south = -57;
const degrees = 180 / Math.PI;

/** Click or drag to move the pin. The number fields below do the same from the keyboard. */
export default function MapField() {
  const { draft, set, touch } = useEditor();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { latitude, longitude } = draft.profile;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const points = landPoints();
    const draw = () => {
      const ratio = window.devicePixelRatio || 1;
      const { clientWidth: width, clientHeight: height } = element;
      element.width = width * ratio;
      element.height = height * ratio;
      const c = element.getContext('2d');
      if (!c) return;
      c.scale(ratio, ratio);
      c.fillStyle = 'rgba(237, 237, 234, 0.42)';
      const radius = Math.max(0.7, width / 620);
      for (const point of points) {
        const x = ((point.longitude * degrees + 180) / 360) * width;
        const y = ((north - point.latitude * degrees) / (north - south)) * height;
        c.beginPath();
        c.arc(x, y, radius, 0, Math.PI * 2);
        c.fill();
      }
    };
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const place = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const across = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    const down = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
    set('profile.longitude', Number((across * 360 - 180).toFixed(2)));
    set('profile.latitude', Number((north - down * (north - south)).toFixed(2)));
    touch('profile.latitude');
    touch('profile.longitude');
  };

  return (
    <div>
      <p className='mb-1.5 text-sm font-medium'>Pin on the globe</p>
      <div
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          place(event);
        }}
        onPointerMove={(event) => event.buttons === 1 && place(event)}
        className='relative cursor-crosshair touch-none overflow-hidden rounded-lg border border-white/[0.12] bg-white/[0.035]'
      >
        <canvas ref={canvas} aria-hidden className='block aspect-[2.1/1] w-full' />
        <span
          aria-hidden
          className='pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-[0_0_0_4px_rgba(200,245,96,0.25)]'
          style={{
            left: `${(((longitude ?? 0) + 180) / 360) * 100}%`,
            top: `${((north - (latitude ?? 0)) / (north - south)) * 100}%`,
          }}
        />
      </div>
      <p className='mt-1.5 text-[13px] text-bone-muted'>Click the map to move the pin, or type exact numbers.</p>
      <div className='mt-3 grid grid-cols-2 gap-4'>
        <NumberField path='profile.latitude' label='Latitude' />
        <NumberField path='profile.longitude' label='Longitude' />
      </div>
    </div>
  );
}

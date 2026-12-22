'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';

/** Lets a button lean a few pixels towards the mouse. Touch and keyboard are unaffected. */
export default function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  const lean = (event: PointerEvent) => {
    const element = ref.current;
    if (!element || event.pointerType !== 'mouse') return;
    const box = element.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width - 0.5) * 14;
    const y = ((event.clientY - box.top) / box.height - 0.5) * 10;
    element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };
  const settle = () => {
    if (ref.current) ref.current.style.transform = '';
  };

  return (
    <span
      ref={ref}
      onPointerMove={lean}
      onPointerLeave={settle}
      className={`inline-flex transition-transform duration-500 ease-out motion-reduce:!transform-none ${className ?? ''}`}
    >
      {children}
    </span>
  );
}

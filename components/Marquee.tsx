'use client';

import { useEffect, useRef } from 'react';

/** The strip of skills under the hero. It drifts on its own and speeds up while the page scrolls. */
export default function Marquee({ items }: { items: string[] }) {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const animation = track.current?.getAnimations?.()[0];
    if (!animation) return;
    let last = window.scrollY;
    let boost = 0;
    let request = 0;

    const ease = () => {
      boost *= 0.94;
      animation.playbackRate = 1 + boost;
      request = Math.abs(boost) > 0.02 ? requestAnimationFrame(ease) : 0;
      if (!request) animation.playbackRate = 1;
    };
    const onScroll = () => {
      boost = Math.min(5, Math.max(boost, Math.abs(window.scrollY - last) * 0.05));
      last = window.scrollY;
      if (!request) request = requestAnimationFrame(ease);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(request);
    };
  }, [items.length]);

  if (!items.length) return null;

  // Each half has to be wider than the screen for the loop to be seamless
  const half = Array.from({ length: Math.ceil(14 / items.length) }, () => items).flat();

  return (
    <div
      className='relative border-y border-white/[0.06] bg-ink-900/60 py-5'
      style={{
        maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
        WebkitMaskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
      }}
    >
      <div ref={track} className='flex w-max animate-marquee'>
        {[...half, ...half].map((item, i) => (
          <span
            key={i}
            aria-hidden={i >= items.length}
            className='flex items-center gap-12 whitespace-nowrap pr-12 font-mono text-sm uppercase tracking-widest text-bone-dim'
          >
            {item}
            <span aria-hidden className='text-accent/60'>
              ✦
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

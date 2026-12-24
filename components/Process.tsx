'use client';

import { useCallback, useRef, useState, type CSSProperties } from 'react';

import type { ProcessStep } from '@/lib/content/schema';
import { useScrollEffect } from '@/lib/use-scroll-effect';
import { cn } from '@/lib/utils';
import Reveal from './Reveal';
import SectionHeading from './SectionHeading';
import LayerStack from './three/LayerStack';
import type { LayerContent } from './three/scenes/designs/kit';
import type { LayerStackScene, LayerTargets } from './three/scenes/layer-stack';
import { clamp, smooth } from './three/types';

const number = (i: number) => String(i + 1).padStart(2, '0');

/**
 * How the 3D stage follows the steps. 0 is the start of the first step, 1 is the
 * last step in focus: sheets arrive one by one, then close up into the finished page.
 */
const targetsAt = (progress: number): LayerTargets => {
  const closing = smooth((progress - 0.68) / 0.24);
  return {
    build: 1 + clamp(progress / 0.6) * 4,
    spread: 1 - closing,
    turn: closing,
    finish: smooth((progress - 0.8) / 0.14),
    work: 0.45,
  };
};

function Cards({ steps }: { steps: ProcessStep[] }) {
  return (
    <ol className={cn('grid gap-4', steps.length === 2 || steps.length === 4 ? 'md:grid-cols-2' : 'md:grid-cols-3')}>
      {steps.map((step, i) => (
        <Reveal key={step.id} as='li' item={step.id} delay={(i % 3) * 0.08} className='h-full'>
          <div className='group card relative flex h-full flex-col overflow-hidden p-7 transition-colors duration-500 hover:border-accent/30 md:p-8'>
            <div
              aria-hidden
              className='absolute inset-0 bg-gradient-to-b from-accent/[0.07] to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100'
            />
            <span
              aria-hidden
              className='relative font-serif text-7xl italic leading-none text-white/35 transition-colors duration-500 group-hover:text-accent/80'
            >
              {number(i)}
            </span>
            <h3 className='relative mt-14 text-2xl font-semibold tracking-tight'>{step.title}</h3>
            <p className='relative mt-3 leading-relaxed text-bone-muted'>{step.description}</p>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

function BuildUp({ steps, layers, onUnavailable }: { steps: ProcessStep[]; layers: LayerContent; onUnavailable: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  // Position in the steps, counted in steps: 1.5 is the middle of the second one
  const position = useCallback(() => {
    const items = list.current?.children;
    const box = stage.current?.getBoundingClientRect();
    if (!items?.length || !box) return 0;
    const top = items[0].getBoundingClientRect().top;
    const bottom = items[items.length - 1].getBoundingClientRect().bottom;
    // The line you read at: beside the stage, or on phones halfway down the space below it
    const beside = Math.min(box.top + box.height / 2, window.innerHeight * 0.55);
    const below = (Math.max(box.bottom, 0) + window.innerHeight) / 2;
    const line = window.innerWidth < 768 ? below : beside;
    return clamp((line - top) / (bottom - top)) * items.length;
  }, []);
  const progress = useCallback(() => {
    const count = list.current?.children.length ?? 1;
    return clamp(position() / (count - 0.5));
  }, [position]);

  useScrollEffect(() => {
    setActive(Math.min(steps.length - 1, Math.floor(position())));
  });

  const drive = useCallback(
    (scene: LayerStackScene, still: boolean) => {
      if (still) return () => {};
      const update = () => {
        Object.assign(scene.targets, targetsAt(progress()));
      };
      const point = (event: PointerEvent) => {
        if (event.pointerType === 'mouse') scene.setPointer({ x: event.clientX, y: event.clientY });
      };
      update();
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('pointermove', point, { passive: true });
      return () => {
        window.removeEventListener('scroll', update);
        window.removeEventListener('pointermove', point);
      };
    },
    [progress]
  );

  return (
    <div className='md:grid md:grid-cols-12 md:gap-8'>
      <div
        ref={stage}
        className='build-stage sticky top-16 z-10 md:top-24 md:col-span-7 md:h-[calc(100svh-8rem)] md:max-h-[720px]'
      >
        <LayerStack
          content={layers}
          initial={(still) => (still ? { spread: 1, turn: 0, finish: 0, build: 5, work: 0.45 } : targetsAt(progress()))}
          drive={drive}
          onUnavailable={onUnavailable}
          className='h-full w-full'
        />
      </div>

      <ol
        ref={list}
        className='relative md:col-span-5 md:pb-[30svh] md:pt-[12svh]'
        style={{ '--steps': steps.length } as CSSProperties}
      >
        {steps.map((step, i) => (
          <li
            key={step.id}
            data-item={step.id}
            className={cn(
              'build-step flex flex-col justify-center transition-opacity duration-500 motion-reduce:opacity-100',
              i !== active && 'opacity-75'
            )}
          >
            <span
              aria-hidden
              className={cn(
                'font-serif text-7xl italic leading-none transition-colors duration-500',
                i === active ? 'text-accent' : 'text-white/50'
              )}
            >
              {number(i)}
            </span>
            <h3 className='mt-6 text-3xl font-semibold tracking-tight md:text-4xl'>{step.title}</h3>
            <p className='mt-3 max-w-md text-lg leading-relaxed text-bone-muted'>{step.description}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Process({
  index,
  heading,
  steps,
  layers,
}: {
  index: string;
  heading: string;
  steps: ProcessStep[];
  layers: LayerContent | null;
}) {
  const [flat, setFlat] = useState(false);

  return (
    <section id='process' className='container-site py-28 md:py-40'>
      <SectionHeading index={index} label='Process' text={heading} className='mb-10 md:mb-4' />
      {layers && !flat ? (
        <BuildUp steps={steps} layers={layers} onUnavailable={() => setFlat(true)} />
      ) : (
        <div className='md:pt-12'>
          <Cards steps={steps} />
        </div>
      )}
    </section>
  );
}

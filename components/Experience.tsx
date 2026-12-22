'use client';

import { useRef } from 'react';

import type { Job } from '@/lib/content/schema';
import { useScrollEffect } from '@/lib/use-scroll-effect';
import Reveal from './Reveal';
import SectionHeading from './SectionHeading';
import { clamp } from './three/types';

/** Draws the timeline down to a point on the screen as the list scrolls past it, lighting each dot it reaches. */
function useTimeline() {
  const list = useRef<HTMLOListElement>(null);

  useScrollEffect(() => {
    const element = list.current;
    if (!element) return;
    const box = element.getBoundingClientRect();
    const reach = window.innerHeight * 0.62;
    element.style.setProperty('--drawn', clamp((reach - box.top) / box.height).toFixed(4));
    element.querySelectorAll('[data-dot]').forEach((dot) => {
      dot.toggleAttribute('data-lit', dot.getBoundingClientRect().top < reach);
    });
  });

  return list;
}

export default function Experience({ index, heading, jobs }: { index: string; heading: string; jobs: Job[] }) {
  const list = useTimeline();

  return (
    <section id='experience' className='container-site py-28 md:py-40'>
      <SectionHeading index={index} label='Experience' text={heading} />

      <ol ref={list} className='relative'>
        <span aria-hidden className='absolute bottom-0 left-[5px] top-3 w-px bg-white/10' />
        <span
          aria-hidden
          className='absolute bottom-0 left-[5px] top-3 w-px origin-top scale-y-[--drawn] bg-accent transition-transform duration-300 ease-out'
        />

        {jobs.map((job, i) => (
          <Reveal
            key={job.id}
            as='li'
            item={job.id}
            className='group relative grid gap-4 border-b border-white/10 py-9 pl-9 last:border-b-0 md:grid-cols-12 md:gap-8 md:py-11 md:pl-14'
          >
            <span
              aria-hidden
              data-dot=''
              className='absolute left-0 top-[2.85rem] h-[11px] w-[11px] rounded-full border border-white/25 bg-ink transition-all duration-500 data-[lit]:border-accent data-[lit]:bg-accent data-[lit]:shadow-[0_0_0_5px_rgba(200,245,96,0.14)] md:top-[3.4rem]'
            />
            <div className='font-mono text-xs uppercase tracking-wider text-bone-muted md:col-span-2 md:pt-2.5'>
              {job.period || String(i + 1).padStart(2, '0')}
              {job.location && (
                <span className='mt-1 block normal-case tracking-normal text-bone-muted'>{job.location}</span>
              )}
            </div>
            <div className='transition-transform duration-500 ease-out group-hover:translate-x-1.5 motion-reduce:group-hover:translate-x-0 md:col-span-5'>
              <h3 className='text-2xl font-semibold tracking-tight md:text-3xl'>{job.company}</h3>
              <p className='mt-1 text-accent'>{job.role}</p>
            </div>
            <div className='md:col-span-5'>
              {job.description && <p className='leading-relaxed text-bone-muted'>{job.description}</p>}
              {job.tags.length > 0 && (
                <div className='mt-4 flex flex-wrap gap-2'>
                  {job.tags.map((tag) => (
                    <span key={tag} className='chip'>
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

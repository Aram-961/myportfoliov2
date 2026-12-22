'use client';

import { useRef, type CSSProperties } from 'react';
import { ArrowUpRight, ImageOff } from 'lucide-react';

import type { Project } from '@/lib/content/schema';
import { useScrollEffect } from '@/lib/use-scroll-effect';
import { cn } from '@/lib/utils';
import Reveal from './Reveal';
import SectionHeading from './SectionHeading';
import LiquidImage from './three/LiquidImage';
import { clamp } from './three/types';

/**
 * On larger screens the cards stick and pile up like sheets. This tells each one
 * how far the next has slid over it (--covered, 0 to 1); globals.css does the rest.
 */
function useCardPile() {
  const list = useRef<HTMLOListElement>(null);

  useScrollEffect(() => {
    const items = Array.from(list.current?.children ?? []) as HTMLElement[];
    const piles = window.matchMedia(
      '(min-width: 768px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)'
    ).matches;
    const boxes = items.map((item) => item.getBoundingClientRect());
    items.forEach((item, i) => {
      const next = boxes[i + 1];
      const covered = piles && next ? clamp((boxes[i].bottom - next.top) / boxes[i].height) : 0;
      item.style.setProperty('--covered', covered.toFixed(3));
    });
  });

  return list;
}

const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

function ProjectCard({ project, position, total, liquid }: { project: Project; position: number; total: number; liquid: boolean }) {
  const body = (
    <>
      <div className='flex flex-col justify-between gap-10 p-7 md:col-span-5 md:p-10'>
        <div>
          <div className='mb-6 flex min-h-10 items-center gap-4'>
            <span className='shrink-0 font-mono text-xs text-bone-muted'>
              {String(position).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
            {project.url && (
              <span className='ml-auto flex min-w-0 items-center gap-3'>
                <span className='truncate font-mono text-xs text-bone-muted transition group-hover:text-accent'>
                  {shortUrl(project.url)}
                </span>
                <span className='grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 transition duration-300 group-hover:border-accent group-hover:bg-accent group-hover:text-ink'>
                  <ArrowUpRight size={18} className='transition duration-300 group-hover:rotate-45' aria-hidden />
                </span>
              </span>
            )}
          </div>
          {(project.category || project.year) && (
            <p className='eyebrow mb-3'>{[project.category, project.year].filter(Boolean).join(' · ')}</p>
          )}
          <h3 className='text-3xl font-semibold tracking-tight md:text-4xl'>{project.title}</h3>
          {project.description && <p className='mt-4 leading-relaxed text-bone-muted'>{project.description}</p>}
        </div>
        {project.tags.length > 0 && (
          <div className='flex flex-wrap gap-2'>
            {project.tags.map((tag) => (
              <span key={tag} className='chip'>
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className='relative min-h-[240px] overflow-hidden bg-ink-700 md:col-span-7 md:min-h-[420px]'>
        <div
          aria-hidden
          className='absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(200,245,96,0.14),transparent_60%)]'
        />
        <div className='absolute inset-x-6 bottom-0 top-8 overflow-hidden rounded-t-xl border border-b-0 border-white/10 bg-ink-800 shadow-2xl transition duration-700 ease-out group-hover:-translate-y-2 md:inset-x-10 md:top-12'>
          {project.image ? (
            <LiquidImage
              src={project.image}
              alt={`${project.title} screenshot`}
              sizes='(min-width: 768px) 55vw, 100vw'
              liquid={liquid}
            />
          ) : (
            <div className='grid h-full place-items-center text-bone-dim'>
              <ImageOff size={28} aria-hidden />
            </div>
          )}
        </div>
      </div>
    </>
  );

  const look =
    'pile-card group relative grid grid-cols-1 overflow-hidden rounded-2xl border border-white/[0.09] bg-ink-800 md:grid-cols-12';

  return project.url ? (
    <a
      href={project.url}
      target='_blank'
      rel='noopener noreferrer'
      className={cn(look, 'hover:border-white/20')}
    >
      {body}
    </a>
  ) : (
    <div className={look}>{body}</div>
  );
}

export default function Work({
  index,
  heading,
  projects,
  liquid,
}: {
  index: string;
  heading: string;
  projects: Project[];
  liquid: boolean;
}) {
  const list = useCardPile();

  return (
    <section id='work' className='container-site py-28 md:py-40'>
      <SectionHeading index={index} label='Selected work' text={heading} />

      <ol ref={list} className='flex flex-col gap-6 md:gap-10'>
        {projects.map((project, i) => (
          <li key={project.id} data-item={project.id} className='pile-item' style={{ '--i': Math.min(i, 5) } as CSSProperties}>
            <Reveal>
              <ProjectCard project={project} position={i + 1} total={projects.length} liquid={liquid} />
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

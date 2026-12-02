import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';

import { projects } from '@/data';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';

export default function Work() {
  return (
    <section id='work' className='container-site py-28 md:py-40'>
      <SectionHeading index='02' label='Selected work'>
        Recent projects, <span className='font-serif font-normal italic text-bone-muted'>shipped to production.</span>
      </SectionHeading>

      <div className='flex flex-col gap-6 md:gap-8'>
        {projects.map((p, i) => (
          <Reveal key={p.id}>
            <a
              href={p.href}
              target='_blank'
              rel='noopener noreferrer'
              className='group card grid overflow-hidden transition-colors duration-500 hover:border-white/15 md:grid-cols-12'
            >
              <div className='flex flex-col justify-between gap-10 p-7 md:col-span-5 md:p-10'>
                <div>
                  <div className='mb-6 flex items-center justify-between'>
                    <span className='font-mono text-xs text-bone-dim'>
                      {String(i + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
                    </span>
                    <span className='grid h-10 w-10 place-items-center rounded-full border border-white/10 transition duration-300 group-hover:border-accent group-hover:bg-accent group-hover:text-ink'>
                      <ArrowUpRight size={18} className='transition duration-300 group-hover:rotate-45' />
                    </span>
                  </div>
                  <p className='eyebrow mb-3'>{p.category}</p>
                  <h3 className='text-3xl font-semibold tracking-tight md:text-4xl'>{p.title}</h3>
                  <p className='mt-4 leading-relaxed text-bone-muted'>{p.des}</p>
                </div>
                <div className='flex flex-wrap items-center gap-2'>
                  {p.tags.map((t) => (
                    <span key={t} className='chip'>
                      {t}
                    </span>
                  ))}
                  <span className='ml-auto font-mono text-xs text-bone-dim transition group-hover:text-accent'>
                    {p.href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                  </span>
                </div>
              </div>

              <div className='relative min-h-[240px] overflow-hidden bg-ink-700 md:col-span-7 md:min-h-[420px]'>
                <div
                  aria-hidden
                  className='absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(200,245,96,0.14),transparent_60%)]'
                />
                <div className='absolute inset-x-6 bottom-0 top-8 overflow-hidden rounded-t-xl border border-b-0 border-white/10 shadow-2xl transition duration-700 ease-out group-hover:-translate-y-2 md:inset-x-10 md:top-12'>
                  <Image
                    src={p.img}
                    alt={`${p.title} screenshot`}
                    fill
                    sizes='(min-width: 768px) 55vw, 100vw'
                    className='object-cover object-top transition duration-700 ease-out group-hover:scale-[1.03]'
                  />
                </div>
              </div>
            </a>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

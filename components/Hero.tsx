import type { CSSProperties } from 'react';
import { ArrowDownRight, ArrowUpRight, MapPin } from 'lucide-react';

import type { SiteContent } from '@/lib/content/schema';
import { cn } from '@/lib/utils';
import Headline from './Headline';
import HeroLayers from './HeroLayers';
import LocalTime from './LocalTime';
import Magnetic from './Magnetic';
import Marquee from './Marquee';
import type { LayerContent } from './three/scenes/designs/kit';

const after = (seconds: number) => ({ '--delay': `${seconds}s` }) as CSSProperties;

export default function Hero({ content, layers }: { content: SiteContent; layers: LayerContent | null }) {
  const { profile, hero, contact } = content;
  const hasWork = content.work.projects.some((project) => project.visible);

  return (
    <section
      id='top'
      className={cn(
        'relative flex min-h-[min(100svh,62rem)] flex-col justify-end overflow-hidden md:pt-32',
        layers ? 'pt-12' : 'pt-28'
      )}
    >
      {/* Background: grid + glow */}
      <div aria-hidden className='pointer-events-none absolute inset-0'>
        <div
          className='absolute inset-0 opacity-[0.35]'
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
            maskImage: 'radial-gradient(ellipse 70% 60% at 50% 30%, black 30%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 30%, black 30%, transparent 75%)',
          }}
        />
        <div
          className={cn(
            'absolute -top-40 h-[520px] w-[820px] rounded-full bg-accent/[0.10] blur-[120px]',
            layers ? 'left-1/2 -translate-x-1/2 md:left-auto md:right-0 md:translate-x-1/4' : 'left-1/2 -translate-x-1/2'
          )}
        />
        <div className='absolute -right-40 top-1/3 h-[380px] w-[380px] rounded-full bg-indigo-500/10 blur-[120px]' />
      </div>

      {/*
        On phones the 3D stage sits above the text and takes the room that's left. All heights there are in svh:
        the height of the window itself changes while you scroll, because the browser's toolbars come and go.
      */}
      {layers && (
        <div className='relative max-md:mb-1 max-md:max-h-[min(82vw,30rem)] max-md:min-h-[clamp(10.5rem,30svh,18.75rem)] max-md:flex-auto md:absolute md:bottom-12 md:right-[max(0rem,calc((100vw-72rem)/2-12rem))] md:top-12 md:w-[50vw] md:max-w-[740px]'>
          <HeroLayers content={layers} className='absolute inset-0' />
        </div>
      )}

      <div className={cn('container-site relative pb-14 md:pb-20', layers && 'md:max-xl:pr-[48vw]')}>
        <div className='hero-item mb-5 flex flex-wrap items-center gap-3 md:mb-8'>
          {profile.available && profile.availableText && (
            <span className='inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft px-3 py-1.5 text-xs text-accent'>
              <span className='relative flex h-1.5 w-1.5'>
                <span className='absolute inline-flex h-full w-full animate-pulse-dot rounded-full bg-accent' />
                <span className='relative inline-flex h-1.5 w-1.5 rounded-full bg-accent' />
              </span>
              {profile.availableText}
            </span>
          )}
          <span className='inline-flex items-center gap-1.5 text-xs text-bone-muted [overflow-wrap:anywhere]'>
            <MapPin size={13} className='shrink-0' aria-hidden />
            {profile.location} · <LocalTime timeZone={profile.timezone} />
          </span>
        </div>

        <Headline
          as='h1'
          when='load'
          text={hero.headline}
          emphasisClassName='text-accent'
          className={cn(
            layers
              ? 'max-w-[35.5rem] text-[clamp(2.4rem,11.3vw,2.75rem)] md:text-[clamp(2.75rem,5.8vw,4.5rem)]'
              : 'max-w-5xl text-[clamp(2.75rem,8vw,7rem)]',
            'text-balance font-semibold leading-[0.95] tracking-[-0.04em]'
          )}
        />

        <div
          className={cn(
            'mt-6 grid gap-7 md:mt-10 md:gap-9',
            !layers && 'md:mt-14 md:grid-cols-[1fr_auto] md:items-end md:gap-10'
          )}
        >
          <p
            className='hero-item max-w-[34rem] text-[1.0625rem] leading-relaxed text-bone-muted md:text-xl'
            style={after(0.15)}
          >
            I&apos;m <span className='text-bone'>{profile.name}</span>. {hero.intro}
          </p>

          <div className='hero-item flex flex-wrap gap-3' style={after(0.25)}>
            {hasWork && (
              <Magnetic>
                <a
                  href='#work'
                  className='group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-ink transition hover:brightness-110'
                >
                  View my work
                  <ArrowDownRight
                    size={16}
                    className='transition group-hover:translate-x-0.5 group-hover:translate-y-0.5'
                  />
                </a>
              </Magnetic>
            )}
            <Magnetic>
              <a
                href={`mailto:${contact.email}`}
                className='group inline-flex items-center gap-2 rounded-full border border-white/15 bg-ink/40 px-6 py-3.5 text-sm font-medium transition hover:border-white/30 hover:bg-white/5'
              >
                Get in touch
                <ArrowUpRight
                  size={16}
                  className='transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5'
                />
              </a>
            </Magnetic>
          </div>
        </div>
      </div>

      <div className='hero-item' style={after(0.4)}>
        <Marquee items={content.about.stack} />
      </div>
    </section>
  );
}

'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, MapPin } from 'lucide-react';

import { profile, stack } from '@/data';
import LocalTime from './LocalTime';

const ease = [0.22, 1, 0.36, 1] as const;

export default function Hero() {
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 28 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, delay, ease },
  });

  return (
    <section id='top' className='relative flex min-h-[100svh] flex-col justify-end overflow-hidden pt-32'>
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
        <div className='absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-accent/[0.10] blur-[120px]' />
        <div className='absolute -right-40 top-1/3 h-[380px] w-[380px] rounded-full bg-indigo-500/10 blur-[120px]' />
      </div>

      <div className='container-site relative pb-16 md:pb-20'>
        <motion.div {...fade(0)} className='mb-8 flex flex-wrap items-center gap-3'>
          {profile.available && (
            <span className='inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft px-3 py-1.5 text-xs text-accent'>
              <span className='relative flex h-1.5 w-1.5'>
                <span className='absolute inline-flex h-full w-full animate-pulse-dot rounded-full bg-accent' />
                <span className='relative inline-flex h-1.5 w-1.5 rounded-full bg-accent' />
              </span>
              Available for new projects
            </span>
          )}
          <span className='inline-flex items-center gap-1.5 text-xs text-bone-dim'>
            <MapPin size={13} />
            {profile.location} · <LocalTime timeZone={profile.timezone} />
          </span>
        </motion.div>

        <motion.h1
          {...fade(0.1)}
          className='max-w-5xl text-balance text-[clamp(2.75rem,8vw,7rem)] font-semibold leading-[0.95] tracking-[-0.04em]'
        >
          Frontend engineer crafting{' '}
          <span className='font-serif font-normal italic tracking-[-0.02em] text-accent'>interfaces</span> that
          feel effortless.
        </motion.h1>

        <div className='mt-10 grid gap-10 md:mt-14 md:grid-cols-[1fr_auto] md:items-end'>
          <motion.p {...fade(0.2)} className='max-w-xl text-lg leading-relaxed text-bone-muted md:text-xl'>
            I&apos;m <span className='text-bone'>{profile.name}</span>. {profile.intro}
          </motion.p>

          <motion.div {...fade(0.3)} className='flex flex-wrap gap-3'>
            <a
              href='#work'
              className='group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-ink transition hover:brightness-110'
            >
              View my work
              <ArrowDownRight size={16} className='transition group-hover:translate-x-0.5 group-hover:translate-y-0.5' />
            </a>
            <a
              href={`mailto:${profile.email}`}
              className='group inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3.5 text-sm font-medium transition hover:border-white/30 hover:bg-white/5'
            >
              Get in touch
              <ArrowUpRight size={16} className='transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5' />
            </a>
          </motion.div>
        </div>
      </div>

      {/* Stack marquee */}
      <motion.div
        {...fade(0.45)}
        className='relative border-y border-white/[0.06] bg-ink-900/60 py-5'
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
        }}
      >
        <div className='flex w-max animate-marquee gap-12 pr-12'>
          {[...stack, ...stack].map((s, i) => (
            <span
              key={i}
              aria-hidden={i >= stack.length}
              className='flex items-center gap-12 whitespace-nowrap font-mono text-sm uppercase tracking-widest text-bone-dim'
            >
              {s}
              <span className='text-accent/60'>✦</span>
            </span>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

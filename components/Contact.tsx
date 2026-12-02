'use client';

import { useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react';
import { FaGithub, FaLinkedinIn } from 'react-icons/fa6';

import { profile, socialMedia } from '@/data';
import Reveal from './Reveal';

const icons: Record<string, JSX.Element> = {
  GitHub: <FaGithub size={16} />,
  LinkedIn: <FaLinkedinIn size={16} />,
};

export default function Contact() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <section id='contact' className='relative overflow-hidden pt-28 md:pt-40'>
      <div
        aria-hidden
        className='pointer-events-none absolute bottom-0 left-1/2 h-[480px] w-[900px] -translate-x-1/2 translate-y-1/2 rounded-full bg-accent/[0.12] blur-[140px]'
      />

      <div className='container-site relative'>
        <Reveal>
          <div className='mb-6 flex items-center gap-3'>
            <span className='font-mono text-xs text-accent'>05</span>
            <span className='h-px w-8 bg-white/15' />
            <span className='eyebrow'>Contact</span>
          </div>
          <h2 className='max-w-5xl text-balance text-[clamp(2.75rem,8vw,6.5rem)] font-semibold leading-[0.95] tracking-[-0.04em]'>
            Have a project in mind?{' '}
            <span className='font-serif font-normal italic text-accent'>Let&apos;s build it.</span>
          </h2>
        </Reveal>

        <Reveal delay={0.1} className='mt-12 flex flex-col gap-4 sm:flex-row sm:items-center'>
          <a
            href={`mailto:${profile.email}`}
            className='group inline-flex items-center justify-center gap-2 rounded-full bg-accent px-7 py-4 font-semibold text-ink transition hover:brightness-110'
          >
            Start a conversation
            <ArrowUpRight size={18} className='transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5' />
          </a>
          <button
            type='button'
            onClick={copy}
            className='inline-flex min-w-0 items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-4 font-mono text-[12px] min-[380px]:text-[13px] sm:gap-3 sm:px-6 sm:text-sm text-bone-muted transition hover:border-white/30 hover:text-bone'
            aria-label='Copy email address'
          >
            <span className='truncate'>{profile.email}</span>
            {copied ? <Check size={16} className='shrink-0 text-accent' /> : <Copy size={16} className='shrink-0' />}
          </button>
          <span role='status' className='sr-only'>
            {copied ? 'Email copied to clipboard' : ''}
          </span>
        </Reveal>

        <footer className='mt-28 flex flex-col gap-6 border-t border-white/10 py-8 text-sm text-bone-dim md:mt-40 md:flex-row md:items-center md:justify-between'>
          <p>
            © {new Date().getFullYear()} {profile.name}. Built with Next.js & Tailwind.
          </p>
          <div className='flex items-center gap-2'>
            {socialMedia.map((s) => (
              <a
                key={s.id}
                href={s.href}
                target='_blank'
                rel='noopener noreferrer'
                aria-label={s.name}
                className='grid h-10 w-10 place-items-center rounded-full border border-white/10 text-bone-muted transition hover:border-white/25 hover:text-bone'
              >
                {icons[s.name]}
              </a>
            ))}
            <a
              href='#top'
              aria-label='Back to top'
              className='ml-2 grid h-10 w-10 place-items-center rounded-full border border-white/10 text-bone-muted transition hover:border-accent hover:text-accent'
            >
              <ArrowUp size={16} />
            </a>
          </div>
        </footer>
      </div>
    </section>
  );
}

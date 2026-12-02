import { Code2, Globe2, Sparkles } from 'lucide-react';

import { profile, stack } from '@/data';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';
import LocalTime from './LocalTime';

const values = [
  { icon: Sparkles, title: 'Craft-first', desc: 'Motion, spacing and type tuned until it feels right.' },
  { icon: Code2, title: 'Clean code', desc: 'Typed, componentized and easy for teams to extend.' },
  { icon: Globe2, title: 'Remote-ready', desc: 'Flexible across time zones with clear async updates.' },
];

export default function About() {
  const [city, country] = profile.location.split(',').map((s) => s.trim());

  return (
    <section id='about' className='container-site py-28 md:py-40'>
      <SectionHeading index='01' label='About'>
        Design-minded engineer who sweats the{' '}
        <span className='font-serif font-normal italic text-bone-muted'>small things.</span>
      </SectionHeading>

      <div className='grid gap-4 md:grid-cols-6'>
        <Reveal className='card p-7 md:col-span-4 md:p-10'>
          <div className='space-y-5 text-lg leading-relaxed text-bone-muted md:text-xl'>
            {profile.about.map((p, i) => (
              <p key={i} className={i === 0 ? 'text-bone' : undefined}>
                {p}
              </p>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.1} className='card relative flex flex-col justify-between overflow-hidden p-7 md:col-span-2'>
          <div aria-hidden className='absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/10 blur-3xl' />
          <span className='eyebrow'>Based in</span>
          <div className='mt-10'>
            <p className='text-3xl font-semibold tracking-tight'>{city}</p>
            <p className='text-bone-dim'>{country}</p>
            <p className='mt-6 font-mono text-4xl tabular-nums text-accent'>
              <LocalTime timeZone={profile.timezone} />
            </p>
            <p className='mt-1 font-mono text-xs uppercase tracking-wider text-bone-dim'>Local time</p>
          </div>
        </Reveal>

        <Reveal delay={0.05} className='card p-7 md:col-span-3'>
          <span className='eyebrow'>Toolkit</span>
          <ul className='mt-6 flex flex-wrap gap-2'>
            {stack.map((s) => (
              <li
                key={s}
                className='rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-sm text-bone-muted transition hover:border-accent/40 hover:text-bone'
              >
                {s}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1} className='card grid gap-6 p-7 md:col-span-3'>
          {values.map(({ icon: Icon, title, desc }) => (
            <div key={title} className='flex gap-4'>
              <span className='grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-accent'>
                <Icon size={18} />
              </span>
              <div>
                <p className='font-medium'>{title}</p>
                <p className='text-sm text-bone-muted'>{desc}</p>
              </div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

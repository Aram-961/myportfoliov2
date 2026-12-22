import type { SiteContent } from '@/lib/content/schema';
import { valueIconMap } from './icons';
import LocalTime from './LocalTime';
import Reveal from './Reveal';
import SectionHeading from './SectionHeading';
import Globe from './three/Globe';

export default function About({ index, content }: { index: string; content: SiteContent }) {
  const { profile, about, effects } = content;
  const [city, ...rest] = profile.location.split(',').map((part) => part.trim());
  const country = rest.join(', ');
  const hasStack = about.stack.length > 0;
  const hasValues = about.values.length > 0;

  return (
    <section id='about' className='container-site py-28 md:py-40'>
      <SectionHeading index={index} label='About' text={about.heading} />

      <div className='grid gap-4 md:grid-cols-6'>
        <Reveal className='card p-7 md:col-span-3 md:p-10 lg:col-span-4'>
          <div className='space-y-5 text-lg leading-relaxed text-bone-muted md:text-xl'>
            {about.paragraphs.map((paragraph, i) => (
              <p key={paragraph.id} data-item={paragraph.id} className={i === 0 ? 'text-bone' : undefined}>
                {paragraph.text}
              </p>
            ))}
          </div>
        </Reveal>

        <Reveal
          delay={0.1}
          className='card relative flex min-h-[380px] flex-col justify-between overflow-hidden p-7 md:col-span-3 lg:col-span-2'
        >
          {effects.globe ? (
            <Globe
              latitude={profile.latitude}
              longitude={profile.longitude}
              label={`Globe showing ${profile.location}`}
              className='absolute -right-[18%] -top-[16%] aspect-square w-[108%] [mask-image:linear-gradient(to_bottom,black_52%,transparent_82%)]'
            />
          ) : (
            <div aria-hidden className='absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/10 blur-3xl' />
          )}
          <span className='eyebrow pointer-events-none relative'>Based in</span>
          <div className='pointer-events-none relative mt-10'>
            <p className='text-3xl font-semibold tracking-tight'>{city}</p>
            {country && <p className='text-bone-muted'>{country}</p>}
            <p className='mt-4 font-mono text-4xl tabular-nums text-accent'>
              <LocalTime timeZone={profile.timezone} />
            </p>
            <p className='mt-1 font-mono text-xs uppercase tracking-wider text-bone-muted'>Local time</p>
          </div>
        </Reveal>

        {hasStack && (
          <Reveal delay={0.05} className={`card p-7 ${hasValues ? 'md:col-span-3' : 'md:col-span-6'}`}>
            <span className='eyebrow'>Toolkit</span>
            <ul className='mt-6 flex flex-wrap gap-2'>
              {about.stack.map((skill) => (
                <li
                  key={skill}
                  className='rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-sm text-bone-muted transition hover:-translate-y-0.5 hover:border-accent/40 hover:text-bone'
                >
                  {skill}
                </li>
              ))}
            </ul>
          </Reveal>
        )}

        {hasValues && (
          <Reveal
            delay={0.1}
            className={`card grid content-start gap-6 p-7 ${hasStack ? 'md:col-span-3' : 'md:col-span-6'}`}
          >
            {about.values.map((value) => {
              const Icon = valueIconMap[value.icon];
              return (
                <div key={value.id} data-item={value.id} className='flex gap-4'>
                  <span className='grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-accent'>
                    <Icon size={18} aria-hidden />
                  </span>
                  <div>
                    <p className='font-medium'>{value.title}</p>
                    <p className='text-sm text-bone-muted'>{value.description}</p>
                  </div>
                </div>
              );
            })}
          </Reveal>
        )}
      </div>
    </section>
  );
}

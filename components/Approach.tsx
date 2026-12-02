import { approach } from '@/data';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';

export default function Approach() {
  return (
    <section id='approach' className='container-site py-28 md:py-40'>
      <SectionHeading index='04' label='Process'>
        How we&apos;ll <span className='font-serif font-normal italic text-bone-muted'>work together.</span>
      </SectionHeading>

      <div className='grid gap-4 md:grid-cols-3'>
        {approach.map((a, i) => (
          <Reveal key={a.step} delay={i * 0.08} className='h-full'>
            <div className='group card relative flex h-full flex-col overflow-hidden p-7 transition-colors duration-500 hover:border-accent/30 md:p-8'>
              <div
                aria-hidden
                className='absolute inset-0 bg-gradient-to-b from-accent/[0.07] to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100'
              />
              <span className='relative font-serif text-7xl italic leading-none text-white/10 transition-colors duration-500 group-hover:text-accent/80'>
                {a.step}
              </span>
              <h3 className='relative mt-14 text-2xl font-semibold tracking-tight'>{a.title}</h3>
              <p className='relative mt-3 leading-relaxed text-bone-muted'>{a.desc}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

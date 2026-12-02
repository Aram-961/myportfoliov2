import { workExperience } from '@/data';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';

export default function Experience() {
  return (
    <section id='experience' className='container-site py-28 md:py-40'>
      <SectionHeading index='03' label='Experience'>
        Where I&apos;ve <span className='font-serif font-normal italic text-bone-muted'>worked.</span>
      </SectionHeading>

      <ol className='border-t border-white/10'>
        {workExperience.map((job, i) => (
          <Reveal
            key={job.id}
            as='li'
            delay={i * 0.05}
            className='group relative grid gap-4 border-b border-white/10 py-8 transition-colors md:grid-cols-12 md:gap-8 md:py-10'
          >
              <span
                aria-hidden
                className='absolute inset-y-0 -left-4 right-[-1rem] -z-10 origin-left scale-x-0 rounded-xl bg-white/[0.025] transition-transform duration-500 group-hover:scale-x-100'
              />
              <div className='font-mono text-xs uppercase tracking-wider text-bone-dim md:col-span-3 md:pt-2'>
                {job.period ?? String(i + 1).padStart(2, '0')}
                {job.location && <span className='block normal-case tracking-normal'>{job.location}</span>}
              </div>
              <div className='md:col-span-5'>
                <h3 className='text-2xl font-semibold tracking-tight md:text-3xl'>
                  {job.company}
                </h3>
                <p className='mt-1 text-accent'>{job.role}</p>
              </div>
              <div className='md:col-span-4'>
                <p className='leading-relaxed text-bone-muted'>{job.desc}</p>
                <div className='mt-4 flex flex-wrap gap-2'>
                  {job.tags.map((t) => (
                    <span key={t} className='chip'>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

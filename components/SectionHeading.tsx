import type { ReactNode } from 'react';
import Reveal from './Reveal';

export default function SectionHeading({
  index,
  label,
  children,
}: {
  index: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Reveal className='mb-12 md:mb-16'>
      <div className='mb-5 flex items-center gap-3'>
        <span className='font-mono text-xs text-accent'>{index}</span>
        <span className='h-px w-8 bg-white/15' />
        <span className='eyebrow'>{label}</span>
      </div>
      <h2 className='max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl'>
        {children}
      </h2>
    </Reveal>
  );
}

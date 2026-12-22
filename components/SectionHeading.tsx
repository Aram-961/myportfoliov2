import Headline from './Headline';
import Reveal from './Reveal';

export default function SectionHeading({
  index,
  label,
  text,
  className = 'mb-12 md:mb-16',
}: {
  index: string;
  label: string;
  text: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <Reveal className='mb-5 flex items-center gap-3'>
        <span className='font-mono text-xs text-accent'>{index}</span>
        <span className='h-px w-8 bg-white/15' />
        <span className='eyebrow'>{label}</span>
      </Reveal>
      <Headline
        text={text}
        className='max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl'
      />
    </div>
  );
}

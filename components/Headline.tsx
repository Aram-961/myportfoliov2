'use client';

import { Fragment, type CSSProperties } from 'react';

import { emphasisWords } from '@/lib/emphasis';
import { cn } from '@/lib/utils';
import { useReveal } from './Reveal';

/**
 * A heading whose words rise into place one after another. Words between
 * *asterisks* are set in the italic serif.
 */
export default function Headline({
  as: Tag = 'h2',
  text,
  when = 'visible',
  className,
  emphasisClassName = 'text-bone-muted',
}: {
  as?: 'h1' | 'h2';
  text: string;
  /** 'load' starts with the first paint, 'visible' when it scrolls into view */
  when?: 'load' | 'visible';
  className?: string;
  emphasisClassName?: string;
}) {
  const ref = useReveal<HTMLHeadingElement>();
  return (
    <Tag ref={ref} data-words={when} className={className}>
      {emphasisWords(text).map((word, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className='word' style={{ '--i': i } as CSSProperties}>
            <span
              className={cn(word.emphasis && ['font-serif font-normal italic tracking-[-0.02em]', emphasisClassName])}
            >
              {word.text}
            </span>
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}

'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';

// One observer for the whole page. Elements get data-shown once they scroll
// into view; the movement itself is CSS (see globals.css).
let observer: IntersectionObserver | null = null;

function watch(element: Element) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-shown', '');
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -72px 0px' }
  );
  observer.observe(element);
  return () => observer?.unobserve(element);
}

export function useReveal<T extends Element>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => (ref.current ? watch(ref.current) : undefined), []);
  return ref;
}

export default function Reveal({
  children,
  delay = 0,
  className,
  item,
  as: Tag = 'div',
}: {
  children: ReactNode;
  /** Seconds */
  delay?: number;
  className?: string;
  /** The id of the project or job shown here, so the dashboard's preview can find it */
  item?: string;
  as?: 'div' | 'li';
}) {
  const ref = useReveal<HTMLDivElement & HTMLLIElement>();
  return (
    <Tag
      ref={ref}
      data-reveal=''
      data-item={item}
      className={className}
      style={{ '--delay': `${delay}s` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

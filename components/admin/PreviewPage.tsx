'use client';

import { useEffect, useState } from 'react';

import Site from '@/components/Site';
import type { SiteContent } from '@/lib/content/schema';
import type { FromPreview, Place, ToPreview } from '@/lib/preview';

const tell = (message: FromPreview) => window.parent.postMessage(message, window.location.origin);

function show({ section, item }: Place) {
  const entry = item ? document.querySelector<HTMLElement>(`[data-item="${CSS.escape(item)}"]`) : null;
  const element = entry ?? document.getElementById(section); // hidden projects aren't on the page
  if (!element) return;
  // A project card that is stuck to the top reports where it is stuck, not where it belongs
  element.style.position = 'static';
  const top = element.getBoundingClientRect().top + window.scrollY;
  element.style.position = '';
  window.scrollTo({ top: section === 'top' ? 0 : top - (entry ? 110 : 0) });
}

export default function PreviewPage({ initial }: { initial: SiteContent }) {
  const [content, setContent] = useState(initial);

  useEffect(() => {
    if (window.parent === window) return; // opened on its own

    const receive = (event: MessageEvent<ToPreview>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type === 'preview:content') setContent(event.data.content);
      if (event.data?.type === 'preview:show') show(event.data);
    };

    // Clicking something opens the form it comes from. Menu links still scroll.
    const select = (event: MouseEvent) => {
      const target = event.target as Element;
      if (target.closest('a')?.getAttribute('href')?.startsWith('#')) return;
      const section = target.closest('section[id]');
      if (!section) return;
      event.preventDefault();
      event.stopPropagation();
      const item = target.closest<HTMLElement>('[data-item]')?.dataset.item;
      tell({ type: 'preview:select', section: section.id, item });
    };

    window.addEventListener('message', receive);
    document.addEventListener('click', select, true);
    document.documentElement.classList.add('is-preview');
    tell({ type: 'preview:ready' });
    return () => {
      window.removeEventListener('message', receive);
      document.removeEventListener('click', select, true);
      document.documentElement.classList.remove('is-preview');
    };
  }, []);

  // Lets the scroll-driven parts measure again after something changed size
  useEffect(() => {
    const id = requestAnimationFrame(() => window.dispatchEvent(new Event('scroll')));
    return () => cancelAnimationFrame(id);
  }, [content]);

  return <Site content={content} />;
}

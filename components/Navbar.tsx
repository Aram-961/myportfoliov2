'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';

import { initials } from '@/lib/site';
import { cn } from '@/lib/utils';

export default function Navbar({
  name,
  email,
  items,
}: {
  name: string;
  email: string;
  items: { name: string; link: string }[];
}) {
  const [active, setActive] = useState<string>('');
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const links = items.map((item) => item.link).join(' ');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const link = `#${entry.target.id}`;
          // Nothing is highlighted while a section without a menu item is on screen
          setActive((current) => (entry.isIntersecting ? link : current === link ? '' : current));
        }
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    for (const link of links.split(' ')) {
      const section = document.querySelector(link);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [links]);

  return (
    <header className='fixed inset-x-0 top-0 z-50 px-4 pt-4'>
      <nav
        className={cn(
          'mx-auto flex max-w-site items-center justify-between rounded-full border px-3 py-2 transition-all duration-300',
          scrolled || open
            ? 'border-white/10 bg-ink-900/75 shadow-[0_8px_30px_rgba(0,0,0,0.4)] backdrop-blur-xl'
            : 'border-transparent bg-transparent'
        )}
        aria-label='Main'
      >
        <a href='#top' className='flex items-center gap-2.5 pl-2 text-sm font-semibold tracking-tight'>
          <span className='grid h-7 w-7 place-items-center rounded-full bg-accent font-mono text-[11px] font-bold text-ink'>
            {initials(name)}
          </span>
          <span className='hidden sm:inline'>{name}</span>
        </a>

        <ul className='hidden items-center gap-1 md:flex'>
          {items.map((item) => (
            <li key={item.link}>
              <a
                href={item.link}
                className={cn(
                  'relative rounded-full px-4 py-2 text-sm transition-colors',
                  active === item.link ? 'text-bone' : 'text-bone-muted hover:text-bone'
                )}
              >
                {active === item.link && (
                  <motion.span
                    layoutId='nav-pill'
                    className='absolute inset-0 -z-10 rounded-full bg-white/[0.07]'
                    transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                  />
                )}
                {item.name}
              </a>
            </li>
          ))}
        </ul>

        <div className='flex items-center gap-2'>
          <a
            href={`mailto:${email}`}
            className='hidden rounded-full bg-bone px-4 py-2 text-sm font-medium text-ink transition hover:bg-accent sm:inline-block'
          >
            Let&apos;s talk
          </a>
          <button
            type='button'
            className='grid h-9 w-9 place-items-center rounded-full border border-white/10 md:hidden'
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className='mx-auto mt-2 max-w-site rounded-3xl border border-white/10 bg-ink-900/95 p-3 backdrop-blur-xl md:hidden'
          >
            <ul className='flex flex-col'>
              {items.map((item) => (
                <li key={item.link}>
                  <a
                    href={item.link}
                    onClick={() => setOpen(false)}
                    className='flex items-center justify-between rounded-2xl px-4 py-3 text-lg text-bone-muted hover:bg-white/5 hover:text-bone'
                  >
                    {item.name}
                    <span className='font-mono text-xs text-bone-dim'>{item.link.slice(1)}</span>
                  </a>
                </li>
              ))}
              <li className='mt-2'>
                <a
                  href={`mailto:${email}`}
                  className='block rounded-2xl bg-accent px-4 py-3 text-center font-medium text-ink'
                >
                  Let&apos;s talk
                </a>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

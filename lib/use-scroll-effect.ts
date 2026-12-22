import { useEffect, useRef } from 'react';

/** Runs `update` once at the start, then at most once per frame while the page scrolls or resizes. */
export function useScrollEffect(update: () => void) {
  const latest = useRef(update);
  latest.current = update;

  useEffect(() => {
    let request = 0;
    const run = () => {
      request = 0;
      latest.current();
    };
    const schedule = () => {
      request ||= requestAnimationFrame(run);
    };
    run();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(request);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
}

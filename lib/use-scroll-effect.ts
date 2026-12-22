import { useEffect, useEffectEvent } from 'react';

/** Runs `update` once at the start, then at most once per frame while the page scrolls or resizes. */
export function useScrollEffect(update: () => void) {
  const latest = useEffectEvent(update);

  useEffect(() => {
    let request = 0;
    const run = () => {
      request = 0;
      latest();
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

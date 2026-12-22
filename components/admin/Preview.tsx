'use client';

import { useEffect, useRef, useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';

import type { SiteContent } from '@/lib/content/schema';
import type { FromPreview, Place, ToPreview } from '@/lib/preview';
import { cn } from '@/lib/utils';

const devices = [
  { id: 'desktop', name: 'Desktop', Icon: Monitor, width: 1280 },
  { id: 'phone', name: 'Phone', Icon: Smartphone, width: 390 },
] as const;

/** The real page in a frame, scaled to fit, updating as you type. */
export default function Preview({
  content,
  place,
  onSelect,
}: {
  content: SiteContent;
  /** Where to scroll. A new object scrolls again. */
  place: Place | null;
  onSelect: (place: Place) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  // This only ever renders in the browser, once there is room for a preview
  const [device, setDevice] = useState<(typeof devices)[number]['id']>(() =>
    window.innerWidth < 768 ? 'phone' : 'desktop'
  );
  const [space, setSpace] = useState({ width: 0, height: 0 });
  const [ready, setReady] = useState(false);
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    if (!holder.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSpace({ width, height });
    });
    observer.observe(holder.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const receive = (event: MessageEvent<FromPreview>) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'preview:ready') setReady(true);
      if (event.data?.type === 'preview:select') select.current(event.data);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);

  const send = (message: ToPreview) => frame.current?.contentWindow?.postMessage(message, window.location.origin);

  useEffect(() => {
    if (ready) send({ type: 'preview:content', content });
  }, [ready, content]);

  useEffect(() => {
    if (!ready || !place) return;
    // After the content of the same update has been drawn
    const id = setTimeout(() => send({ type: 'preview:show', ...place }), 60);
    return () => clearTimeout(id);
  }, [ready, place, device]);

  const { width } = devices.find((item) => item.id === device)!;
  const phone = device === 'phone';
  const scale = Math.min(1, space.width / width, phone ? space.height / 780 : Infinity);
  const height = scale ? Math.min(space.height / scale, phone ? 844 : Infinity) : 0;

  return (
    <div className='flex h-full flex-col gap-3 p-4 lg:p-5'>
      <div className='flex items-center justify-between gap-4'>
        <p className='text-[13px] text-bone-muted'>Select anything in the preview to edit it.</p>
        <div role='group' aria-label='Preview size' className='flex rounded-lg border border-white/[0.1] p-0.5'>
          {devices.map(({ id, name, Icon }) => (
            <button
              key={id}
              type='button'
              aria-pressed={device === id}
              aria-label={name}
              title={name}
              onClick={() => setDevice(id)}
              className={cn(
                'grid h-8 w-10 place-items-center rounded-md transition',
                device === id ? 'bg-white/[0.12] text-bone' : 'text-bone-dim hover:text-bone'
              )}
            >
              <Icon size={16} aria-hidden />
            </button>
          ))}
        </div>
      </div>
      <div ref={holder} className='relative min-h-0 flex-1'>
        <div
          className={cn(
            'absolute left-1/2 top-0 -translate-x-1/2 overflow-hidden border border-white/[0.12] bg-ink',
            phone ? 'rounded-[28px]' : 'rounded-xl'
          )}
          style={{ width: width * scale, height: height * scale }}
        >
          <iframe
            ref={frame}
            src='/admin/preview'
            title='Preview of your site'
            className={cn('block origin-top-left border-0 transition-opacity duration-500', !ready && 'opacity-0')}
            style={{ width, height, transform: `scale(${scale})` }}
          />
        </div>
      </div>
    </div>
  );
}

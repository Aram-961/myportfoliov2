import { breathe } from '../types';
import type { Fonts, LayerContent, Picture } from './designs/kit';
import { createEasel, loadFonts, type Face, type Message, type Order, type Pixels, type Reply } from './easel';

/** Seconds a worker gets for its first drawing before the page does it itself */
const PATIENCE = 6;

export interface Painter {
  /** What the sheets show from now on */
  setArt(content: LayerContent, images: Picture[]): void;
  paint(order: Order): Promise<Pixels>;
  /** Lets the worker go when little is left to draw. The page does the rest itself. */
  rest(): void;
  dispose(): void;
}

/** The font files behind the page's own fonts. A worker has to load them again; the browser still has them. */
function facesOf({ sans, serif, mono }: Fonts) {
  const used = [sans, serif, mono].join();
  const faces: Face[] = [];
  for (const sheet of document.styleSheets) {
    let rules: CSSRule[] = [];
    try {
      rules = [...sheet.cssRules];
    } catch {
      // A stylesheet from elsewhere, for example from a browser extension
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const read = (name: string, fallback = '') => rule.style.getPropertyValue(name).trim() || fallback;
      const family = read('font-family').replace(/^['"]|['"]$/g, '');
      const source = read('src').replace(/url\((['"]?)(.*?)\1\)/g, (_, quote, url) => `url("${new URL(url, sheet.href ?? location.href)}")`);
      if (!used.includes(family) || !source.includes('url(')) continue;
      faces.push({
        family,
        source,
        style: read('font-style', 'normal'),
        weight: read('font-weight', 'normal'),
        unicodeRange: read('unicode-range', 'U+0-10FFFF'),
      });
    }
  }
  return faces;
}

/** Draws in a worker, so neither scrolling nor the scene ever waits for a drawing. */
export function createPainter(fonts: Fonts): Painter {
  const waiting = new Map<number, { order: Order; done: (pixels: Pixels) => void }>();
  let art: { content: LayerContent; images: Picture[] } | null = null;
  let worker: Worker | null = null;
  let easel: ReturnType<typeof createEasel> | null = null;
  let patience: ReturnType<typeof setTimeout> | undefined;
  let count = 0;

  const tell = (message: Message) => worker?.postMessage(message);

  async function paintHere(order: Order) {
    if (!art) throw new Error('Nothing to draw');
    easel ??= createEasel();
    await loadFonts(document.fonts, fonts, art.content);
    await breathe();
    return easel({ ...art, fonts }, order);
  }
  function dismiss() {
    clearTimeout(patience);
    worker?.terminate();
    worker = null;
  }
  /** No worker, or one that doesn't get anywhere: the page draws, one sheet at a time */
  async function takeOver() {
    dismiss();
    const left = [...waiting.values()];
    waiting.clear();
    for (const { order, done } of left) done(await paintHere(order));
  }

  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    try {
      worker = new Worker(new URL('./painter.worker.ts', import.meta.url), { type: 'module' });
      worker.onerror = (event) => {
        event.preventDefault();
        void takeOver();
      };
      worker.onmessage = ({ data: { id, pixels } }: MessageEvent<Reply>) => {
        clearTimeout(patience);
        if (!pixels) {
          void takeOver();
          return;
        }
        waiting.get(id)?.done(pixels);
        waiting.delete(id);
      };
      patience = setTimeout(takeOver, PATIENCE * 1000);
      tell({ kind: 'fonts', fonts, faces: facesOf(fonts) });
    } catch {
      dismiss();
    }
  }

  return {
    setArt(content, images) {
      art = { content, images };
      tell({ kind: 'art', content, images });
    },
    paint(order) {
      if (!worker) return paintHere(order);
      const id = ++count;
      return new Promise((done) => {
        waiting.set(id, { order, done });
        tell({ kind: 'paint', id, order });
      });
    },
    rest: dismiss,
    dispose() {
      dismiss();
      waiting.clear();
    },
  };
}

import { designs } from './designs';
import { SHEET, newCanvas, type Art, type Ctx, type Fonts, type LayerContent, type Picture } from './designs/kit';
import { drawSheet } from './designs/sheets';

// Turns the designs into pixels. This runs in a worker, or on the page where that's not possible.

/** The page itself, drawn small: it's only colours and soft gradients */
export const PAGE = -1;

export type Order = { design: number; sheet: number; scale: number };
/** Ready for the graphics card: rows from the top, colours multiplied with their opacity */
export type Pixels = { data: Uint8Array; width: number; height: number };

/** A font file of the page */
export type Face = { family: string; source: string; style: string; weight: string; unicodeRange: string };

/** What the page tells the worker: its fonts, what to draw, or to draw it */
export type Message =
  | { kind: 'fonts'; fonts: Fonts; faces: Face[] }
  | { kind: 'art'; content: LayerContent; images: Picture[] }
  | { kind: 'paint'; id: number; order: Order };
export type Reply = { id: number; pixels: Pixels | null };

export const sizeOf = (scale: number) => ({ width: Math.round(SHEET.width * scale), height: Math.round(SHEET.height * scale) });

/** Loads the fonts the designs use, with the parts that hold the letters of this page */
export function loadFonts(set: FontFaceSet, { sans, serif, mono }: Fonts, content: LayerContent) {
  const text = `Aa ${JSON.stringify(content)}`;
  const used = [`600 100px ${sans}`, `400 100px ${serif}`, `italic 400 100px ${serif}`, `500 30px ${mono}`];
  return Promise.all(used.map((font) => set.load(font, text).catch(() => [])));
}

export function createEasel() {
  // All sheets of a size are drawn on the same canvas, one after the other
  const surfaces = new Map<number, Ctx>();

  return (art: Art, { design, sheet, scale }: Order): Pixels => {
    const { width, height } = sizeOf(scale);
    let c = surfaces.get(scale);
    if (!c) {
      c = newCanvas(width, height, true);
      surfaces.set(scale, c);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, width, height);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.save();
    if (sheet === PAGE) designs[design].page(c);
    else drawSheet(c, sheet, art, designs[design]);
    c.restore();

    const { data } = c.getImageData(0, 0, width, height);
    for (let i = 3; i < data.length; i += 4) {
      const alpha = data[i];
      if (alpha === 255 || alpha === 0) continue;
      data[i - 3] = (data[i - 3] * alpha) / 255;
      data[i - 2] = (data[i - 2] * alpha) / 255;
      data[i - 1] = (data[i - 1] * alpha) / 255;
    }
    return { data: new Uint8Array(data.buffer), width, height };
  };
}

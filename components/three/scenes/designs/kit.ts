import { emphasisWords } from '@/lib/emphasis';

// What every design works with: the page's own words and pictures, a sheet to
// draw on, and the tools to set type and place images.

export const SHEET = { width: 1600, height: 1000 };

/** A small version of this very page. Every design shows the same content. */
export type LayerContent = {
  monogram: string;
  name: string;
  headline: string;
  intro: string;
  badge: string;
  nav: string[];
  button: string;
  tags: string[];
  images: string[];
};

export type Fonts = { sans: string; serif: string; mono: string };
export type Picture = (CanvasImageSource & { width: number; height: number }) | null;
export type Art = { content: LayerContent; fonts: Fonts; images: Picture[] };

export type Ctx = CanvasRenderingContext2D;

/** A canvas to draw on, on the page or in a worker. `read` is for those whose pixels are needed afterwards. */
export function newCanvas(width: number, height: number, read = false) {
  let canvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof document === 'undefined') canvas = new OffscreenCanvas(width, height);
  else {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
  }
  const c = canvas.getContext('2d', { willReadFrequently: read });
  if (!c) throw new Error('No canvas to draw on');
  return c as Ctx;
}
export type Box = { x: number; y: number; w: number; h: number };
/** `radius` rounds the corners; `turn` is in degrees */
export type Card = Box & { radius?: number; turn?: number };

export type Design = {
  name: string;
  /** The light in the cut edges, the cables and the machines */
  light: string;
  /** Lines and small text on the sheets, and whatever should stand out */
  ink: string;
  accent: string;
  onAccent: string;
  /** Colour and opacity of the sheets while the page is apart, bottom to top */
  sheets: [color: string, opacity: number][];
  /** The cut edge under the light, and the line along the rim */
  edge: [color: string, opacity: number];
  rim: [color: string, opacity: number];
  /** How much a sheet darkens the one below it: 0 for glass, up to 1 for paper */
  shade: number;
  boxes: { nav: Box; headline: Box; intro: Box; primary: Card; secondary: Card; cards: Card[] };
  /** Where the notes about motion go: the easing curve, and the keyframes with their width. `ink` is for designs whose own ink is too dark on film. */
  notes: { curve: [x: number, y: number]; keys: [x: number, y: number, w: number]; ink?: string };
  /** The finished page's background. Drawn small, so only for colours and soft gradients. */
  page(c: Ctx): void;
  grid(c: Ctx, art: Art): void;
  /** Words and pictures */
  content(c: Ctx, art: Art): void;
  /** Everything you can press, and the frames around it. Lies above the content. */
  components(c: Ctx, art: Art): void;
};

export const boxPath = (c: Ctx, { x, y, w, h }: Box, radius = 0, grow = 0) => {
  c.beginPath();
  c.roundRect(x - grow, y - grow, w + grow * 2, h + grow * 2, Math.max(0, radius ? radius + grow : 0));
};

/** Draws around the middle of a card, turned the way the card is */
export function turned(c: Ctx, card: Card, draw: (box: Box) => void) {
  c.save();
  c.translate(card.x + card.w / 2, card.y + card.h / 2);
  c.rotate(((card.turn ?? 0) * Math.PI) / 180);
  draw({ x: -card.w / 2, y: -card.h / 2, w: card.w, h: card.h });
  c.restore();
}

export const line = (c: Ctx, points: [number, number][]) => {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};

type Setting = {
  font: string;
  color: string | CanvasGradient;
  align?: CanvasTextAlign;
  /** Widest it may get; longer text ends in … */
  max?: number;
  /** Space between letters, in pixels */
  tracking?: number;
};

export function fits(c: Ctx, text: string, max: number) {
  if (c.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && c.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/** One line of text, centred on `y`. Returns its width. */
export function write(c: Ctx, text: string, x: number, y: number, { font, color, align = 'left', max, tracking = 0 }: Setting) {
  c.font = font;
  c.letterSpacing = `${tracking}px`;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  const shown = max ? fits(c, text, max) : text;
  c.fillText(shown, x, y);
  const { width } = c.measureText(shown);
  c.letterSpacing = '0px';
  return width;
}

/** Texts in a row with even gaps, centred in a box. Longer rows move closer together. */
export function row(c: Ctx, items: string[], { x, y, w, h }: Box, setting: Setting & { gap: number }) {
  c.font = setting.font;
  const widths = items.map((item) => c.measureText(item).width);
  const total = widths.reduce((sum, width) => sum + width, 0);
  const gap = Math.min(setting.gap, (w - total) / (items.length + 1));
  let left = x + (w - total - gap * (items.length - 1)) / 2;
  items.forEach((item, i) => {
    write(c, item, left, y + h / 2 + 1, setting);
    left += widths[i] + gap;
  });
}

type HeadlineStyle = {
  /** Largest size; it shrinks until everything fits */
  size: number;
  /** Line height and letter spacing, both relative to the size */
  leading?: number;
  tracking?: number;
  font: (size: number, emphasis: boolean) => string;
  color: (emphasis: boolean) => string | CanvasGradient;
  align?: 'left' | 'center';
  /** Drawn behind every *emphasised* word */
  mark?: (word: Box) => void;
  /** Width of a space, relative to the size */
  space?: number;
};

export function headline(c: Ctx, text: string, area: Box, style: HeadlineStyle) {
  const { leading = 1, tracking = -0.035, space = 0.24, align = 'left', font, color, mark } = style;
  const words = emphasisWords(text);
  let size = style.size;
  let lines: { width: number; words: { text: string; emphasis: boolean; x: number; width: number }[] }[] = [];
  for (; size > 36; size -= 4) {
    lines = [{ width: 0, words: [] }];
    let x = 0;
    let widest = 0;
    c.letterSpacing = `${size * tracking}px`;
    for (const word of words) {
      c.font = font(size, word.emphasis);
      const { width } = c.measureText(word.text);
      if (x > 0 && x + width > area.w) {
        lines.push({ width: 0, words: [] });
        x = 0;
      }
      const row = lines[lines.length - 1];
      row.words.push({ ...word, x, width });
      row.width = x + width;
      widest = Math.max(widest, width);
      x += width + size * space;
    }
    if (widest <= area.w && lines.length * size * leading <= area.h) break;
  }
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  lines.forEach((row, i) => {
    const left = area.x + (align === 'center' ? (area.w - row.width) / 2 : 0);
    const top = area.y + i * size * leading;
    for (const word of row.words) {
      if (word.emphasis) mark?.({ x: left + word.x, y: top, w: word.width, h: size });
      c.font = font(size, word.emphasis);
      c.fillStyle = color(word.emphasis);
      c.fillText(word.text, left + word.x, top + size * 0.84);
    }
  });
  c.letterSpacing = '0px';
}

type ParagraphStyle = { size: number; font: string; color: string; leading?: number; align?: 'left' | 'center'; dropCap?: (letter: string) => number };

/** Wraps text into a box and ends it in … when there's more than fits. Returns where the text ends. */
export function paragraph(c: Ctx, text: string, { x, y, w, h }: Box, style: ParagraphStyle) {
  const { size, font, color, leading = 1.36, align = 'left', dropCap } = style;
  const step = size * leading;
  const rows = Math.floor(h / step);
  // Room for a large first letter: its width goes off the first two lines
  const inset = dropCap?.(text.slice(0, 1)) ?? 0;
  c.font = font;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  const words = (inset ? text.slice(1) : text).split(/\s+/).filter(Boolean);
  let row = 0;
  let current = '';
  const room = () => w - (row < 2 ? inset : 0);
  const put = (value: string) =>
    c.fillText(value, align === 'center' ? x + w / 2 : x + (row < 2 ? inset : 0), y + size + row * step);
  for (let i = 0; i < words.length && row < rows; i++) {
    const next = current ? `${current} ${words[i]}` : words[i];
    if (current && c.measureText(next).width > room()) {
      put(row === rows - 1 ? fits(c, `${current} ${words.slice(i).join(' ')}`, room()) : current);
      row++;
      current = words[i];
    } else current = next;
  }
  if (row < rows && current) {
    put(current);
    row++;
  }
  return y + row * step;
}

/** An arrow of `size`, from (x, y) down to the right, or up to the right. */
export function arrow(c: Ctx, x: number, y: number, size: number, color: string, width = 4, up = false) {
  const tip = size * 0.82;
  c.save();
  c.translate(x, y + (up ? size : 0));
  c.scale(1, up ? -1 : 1);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  line(c, [
    [0, 0],
    [size, size],
  ]);
  line(c, [
    [size, size - tip],
    [size, size],
    [size - tip, size],
  ]);
  c.restore();
}

/** Fills a box with a picture, keeping the top left corner, where a website has its logo and headline. */
export function cover(c: Ctx, picture: Picture, box: Box, radius = 0, empty = '#1a1a20') {
  c.save();
  boxPath(c, box, radius);
  c.clip();
  c.fillStyle = empty;
  c.fillRect(box.x, box.y, box.w, box.h);
  if (picture) {
    const scale = Math.max(box.w / picture.width, box.h / picture.height);
    c.drawImage(picture, box.x, box.y, picture.width * scale, picture.height * scale);
  }
  c.restore();
}

/** How bright a picture is, sampled in columns and rows. Stretched, so dark websites still show what's on them. */
function brightness(picture: Picture, columns: number, rows: number) {
  const values = new Float32Array(columns * rows).fill(0.3);
  if (!picture) return values;
  const c = newCanvas(columns, rows, true);
  cover(c, picture, { x: 0, y: 0, w: columns, h: rows });
  const { data } = c.getImageData(0, 0, columns, rows);
  for (let i = 0; i < values.length; i++) {
    values[i] = (data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11) / 255;
  }
  const sorted = values.slice().sort();
  const low = sorted[Math.floor(values.length * 0.04)];
  const range = Math.max(0.2, sorted[Math.floor(values.length * 0.96)] - low);
  return values.map((value) => Math.pow(Math.min(1, Math.max(0, (value - low) / range)), 0.8));
}

type PrintStyle = {
  ink: [red: number, green: number, blue: number];
  /** Size of a printed pixel, and how many of them share one spot of the picture */
  pixel: number;
  cell?: number;
  /** How much ink a spot gets, from how bright the picture is there */
  amount: (light: number) => number;
  /** Taken off the amount pixel by pixel, over and over in rows of `across` */
  pattern?: number[];
  across?: number;
  /** Opacity of the ink for an amount of 0 and of 1 */
  opacity?: [number, number];
};

/** Prints a picture with a single ink */
export function print(c: Ctx, picture: Picture, area: Card, style: PrintStyle) {
  const { ink, pixel, cell = 1, amount, pattern = [0], across: width = 1, opacity: [low, high] = [0, 1] } = style;
  const columns = Math.ceil(area.w / pixel);
  const rows = Math.ceil(area.h / pixel);
  const across = Math.ceil(columns / cell);
  const amounts = brightness(picture, across, Math.ceil(rows / cell)).map(amount);
  const s = newCanvas(columns, rows, true);
  const image = s.createImageData(columns, rows);
  // Whole pixels at once: red, green, blue and opacity in one number
  const pixels = new Uint32Array(image.data.buffer);
  const color = ink[0] | (ink[1] << 8) | (ink[2] << 16);
  for (let y = 0, i = 0; y < rows; y++) {
    const row = Math.floor(y / cell) * across;
    const line = (y * width) % pattern.length;
    for (let x = 0; x < columns; x++, i++) {
      const covered = Math.min(1, Math.max(0, amounts[row + ((x / cell) | 0)] - pattern[line + (x % width)]));
      pixels[i] = color | ((low + (high - low) * covered) * 255 << 24);
    }
  }
  s.putImageData(image, 0, 0);
  c.save();
  boxPath(c, area, area.radius);
  c.clip();
  c.imageSmoothingEnabled = pixel < 3;
  c.drawImage(s.canvas, area.x, area.y, columns * pixel, rows * pixel);
  c.restore();
}

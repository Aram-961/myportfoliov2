import { emphasisWords } from '@/lib/emphasis';

// Draws the sheets of the layer stack: this site's own hero, taken apart into
// grid, layout, content, components and interaction.

export const SHEET = { width: 1600, height: 1000 };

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
type Box = { x: number; y: number; w: number; h: number };
type Ctx = CanvasRenderingContext2D;

const lime = (a = 1) => `rgba(200, 245, 96, ${a})`;
const bone = (a = 1) => `rgba(237, 237, 234, ${a})`;
const ink = '#0b0b0e';

export const boxes = {
  nav: { x: 80, y: 64, w: 1440, h: 88 },
  headline: { x: 80, y: 232, w: 850, h: 330 },
  intro: { x: 80, y: 598, w: 780, h: 122 },
  primary: { x: 80, y: 772, w: 316, h: 88 },
  secondary: { x: 420, y: 772, w: 226, h: 88 },
  cardA: { x: 1000, y: 232, w: 520, h: 350 },
  cardB: { x: 1000, y: 606, w: 248, h: 254 },
  cardC: { x: 1272, y: 606, w: 248, h: 254 },
} satisfies Record<string, Box>;

const cards = [boxes.cardA, boxes.cardB, boxes.cardC];

export const layerNames = ['Grid', 'Layout', 'Content', 'Components', 'Interaction'];

function box(c: Ctx, { x, y, w, h }: Box, radius: number, grow = 0) {
  c.beginPath();
  c.roundRect(x - grow, y - grow, w + grow * 2, h + grow * 2, Math.max(0, radius + grow));
}

function label(c: Ctx, text: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left') {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(text, x, y);
}

const fits = (c: Ctx, text: string, max: number) => {
  if (c.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && c.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
};

export function drawGrid(c: Ctx, fonts: Fonts) {
  const { x, w } = boxes.nav;
  const gutter = 24;
  const column = (w - gutter * 11) / 12;

  c.lineWidth = 1.5;
  c.strokeStyle = bone(0.07);
  for (let y = 40; y < SHEET.height - 60; y += 40) {
    c.beginPath();
    c.moveTo(40, y);
    c.lineTo(SHEET.width - 40, y);
    c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const left = x + i * (column + gutter);
    c.fillStyle = lime(0.085);
    c.fillRect(left, 40, column, 860);
    c.strokeStyle = lime(0.42);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(left, 40);
    c.lineTo(left, 900);
    c.moveTo(left + column, 40);
    c.lineTo(left + column, 900);
    c.stroke();
    label(c, String(i + 1), left + column / 2, 70, `500 22px ${fonts.mono}`, lime(0.75), 'center');
  }
}

export function drawLayout(c: Ctx, fonts: Fonts) {
  c.lineWidth = 3;
  const plain = [boxes.nav, boxes.intro, boxes.primary, boxes.secondary];
  for (const b of plain) {
    c.strokeStyle = bone(0.62);
    box(c, b, 14);
    c.stroke();
  }
  // Image placeholders, crossed out the way wireframes do it
  for (const b of cards) {
    c.fillStyle = bone(0.05);
    box(c, b, 18);
    c.fill();
    c.strokeStyle = bone(0.62);
    c.stroke();
    c.strokeStyle = bone(0.2);
    c.beginPath();
    c.moveTo(b.x + 8, b.y + 8);
    c.lineTo(b.x + b.w - 8, b.y + b.h - 8);
    c.moveTo(b.x + b.w - 8, b.y + 8);
    c.lineTo(b.x + 8, b.y + b.h - 8);
    c.stroke();
  }
  // The headline block is selected: handles and its size
  const h = boxes.headline;
  c.strokeStyle = lime();
  c.fillStyle = lime(0.06);
  c.lineWidth = 3.5;
  c.beginPath();
  c.rect(h.x, h.y, h.w, h.h);
  c.fill();
  c.stroke();
  for (const [hx, hy] of [
    [h.x, h.y],
    [h.x + h.w, h.y],
    [h.x, h.y + h.h],
    [h.x + h.w, h.y + h.h],
  ]) {
    c.fillStyle = ink;
    c.beginPath();
    c.rect(hx - 9, hy - 9, 18, 18);
    c.fill();
    c.stroke();
  }
  c.fillStyle = lime();
  c.beginPath();
  c.roundRect(h.x + h.w / 2 - 74, h.y + h.h - 20, 148, 40, 8);
  c.fill();
  label(c, `${h.w} × ${h.h}`, h.x + h.w / 2, h.y + h.h + 1, `600 23px ${fonts.mono}`, ink, 'center');
}

function drawHeadline(c: Ctx, text: string, fonts: Fonts) {
  const area = boxes.headline;
  const words = emphasisWords(text);
  const font = (size: number, emphasis: boolean) =>
    emphasis ? `italic 400 ${size * 1.04}px ${fonts.serif}` : `600 ${size}px ${fonts.sans}`;

  let size = 118;
  let lines: { text: string; emphasis: boolean; x: number }[][] = [];
  for (; size > 36; size -= 4) {
    lines = [[]];
    let x = 0;
    c.letterSpacing = `${-size * 0.035}px`;
    for (const word of words) {
      c.font = font(size, word.emphasis);
      const width = c.measureText(word.text).width;
      if (x > 0 && x + width > area.w) {
        lines.push([]);
        x = 0;
      }
      lines[lines.length - 1].push({ ...word, x });
      x += width + size * 0.24;
    }
    if (lines.length * size <= area.h) break;
  }
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  lines.forEach((words, row) => {
    for (const word of words) {
      c.font = font(size, word.emphasis);
      c.fillStyle = word.emphasis ? lime() : bone();
      c.fillText(word.text, area.x + word.x, area.y + size * 0.84 + row * size);
    }
  });
  c.letterSpacing = '0px';
}

function drawParagraph(c: Ctx, text: string, { x, y, w, h }: Box, size: number, font: string, color: string) {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  const leading = size * 1.36;
  const rows = Math.floor(h / leading);
  const words = text.split(/\s+/);
  let line = '';
  let row = 0;
  for (let i = 0; i < words.length && row < rows; i++) {
    const next = line ? `${line} ${words[i]}` : words[i];
    if (c.measureText(next).width > w && line) {
      const last = row === rows - 1;
      c.fillText(last ? fits(c, `${line} ${words.slice(i).join(' ')}`, w) : line, x, y + size + row * leading);
      row++;
      line = words[i];
    } else line = next;
  }
  if (row < rows && line) c.fillText(line, x, y + size + row * leading);
}

/** Screenshots as a dot screen, bright where the image is bright. */
function drawHalftone(c: Ctx, image: CanvasImageSource & { width: number; height: number }, area: Box) {
  const cell = 7.5;
  const cols = Math.round(area.w / cell);
  const rows = Math.round(area.h / cell);
  const small = document.createElement('canvas');
  small.width = cols;
  small.height = rows;
  const s = small.getContext('2d', { willReadFrequently: true });
  if (!s) return;
  coverTopLeft(s, image, { x: 0, y: 0, w: cols, h: rows });
  const { data } = s.getImageData(0, 0, cols, rows);
  c.save();
  box(c, area, 18);
  c.clip();
  for (let r = 0; r < rows; r++) {
    for (let q = 0; q < cols; q++) {
      const i = (r * cols + q) * 4;
      const light = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
      const radius = cell * (0.1 + 0.5 * Math.pow(light, 0.75));
      c.fillStyle = bone(0.35 + 0.6 * light);
      c.beginPath();
      c.arc(area.x + (q + 0.5) * cell, area.y + (r + 0.5) * cell, radius, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

function coverTopLeft(c: Ctx, image: CanvasImageSource & { width: number; height: number }, area: Box) {
  const scale = Math.max(area.w / image.width, area.h / image.height);
  c.save();
  c.beginPath();
  c.rect(area.x, area.y, area.w, area.h);
  c.clip();
  c.drawImage(image, area.x, area.y, image.width * scale, image.height * scale);
  c.restore();
}

export type LoadedImage = HTMLImageElement | null;

export function drawContent(c: Ctx, fonts: Fonts, content: LayerContent, images: LoadedImage[]) {
  const { nav, intro } = boxes;
  c.font = `600 30px ${fonts.sans}`;
  label(c, fits(c, content.name, 420), nav.x + 92, nav.y + nav.h / 2, `600 30px ${fonts.sans}`, bone());
  let x = nav.x + 560;
  for (const item of content.nav.slice(0, 4)) {
    label(c, item, x, nav.y + nav.h / 2, `500 27px ${fonts.sans}`, bone(0.72));
    x += c.measureText(item).width + 58;
  }
  drawHeadline(c, content.headline, fonts);
  drawParagraph(c, content.intro, intro, 29, `400 29px ${fonts.sans}`, bone(0.66));
  cards.forEach((area, i) => {
    const image = images[i];
    if (image) drawHalftone(c, image, area);
  });
}

export function drawComponents(c: Ctx, fonts: Fonts, content: LayerContent) {
  const { nav, primary, secondary } = boxes;
  const middle = nav.y + nav.h / 2;

  c.strokeStyle = bone(0.32);
  c.fillStyle = bone(0.05);
  c.lineWidth = 2.5;
  box(c, nav, 44);
  c.fill();
  c.stroke();

  // Monogram
  c.fillStyle = lime();
  c.beginPath();
  c.arc(nav.x + 46, middle, 28, 0, Math.PI * 2);
  c.fill();
  label(c, content.monogram, nav.x + 46, middle + 1, `700 24px ${fonts.mono}`, ink, 'center');

  // "Let's talk"
  const talk = { x: nav.x + nav.w - 176, y: nav.y + 14, w: 162, h: 60 };
  c.fillStyle = bone();
  box(c, talk, 30);
  c.fill();
  label(c, 'Let’s talk', talk.x + talk.w / 2, talk.y + talk.h / 2 + 1, `500 26px ${fonts.sans}`, ink, 'center');

  // Main button, glowing
  c.save();
  c.shadowColor = lime(0.75);
  c.shadowBlur = 46;
  c.fillStyle = lime();
  box(c, primary, 44);
  c.fill();
  c.restore();
  c.font = `600 29px ${fonts.sans}`;
  label(c, fits(c, content.button, primary.w - 104), primary.x + 38, primary.y + 45, `600 29px ${fonts.sans}`, ink);
  c.strokeStyle = ink;
  c.lineWidth = 4;
  c.lineCap = 'round';
  const ax = primary.x + primary.w - 58;
  const ay = primary.y + 33;
  c.beginPath();
  c.moveTo(ax, ay);
  c.lineTo(ax + 21, ay + 21);
  c.moveTo(ax + 21, ay + 3);
  c.lineTo(ax + 21, ay + 21);
  c.lineTo(ax + 3, ay + 21);
  c.stroke();

  c.strokeStyle = bone(0.5);
  c.lineWidth = 2.5;
  box(c, secondary, 44);
  c.stroke();
  label(c, 'Get in touch', secondary.x + secondary.w / 2, secondary.y + 45, `500 27px ${fonts.sans}`, bone(), 'center');

  // Card frames with a caption bar
  for (const area of cards) {
    c.strokeStyle = bone(0.45);
    c.lineWidth = 2.5;
    box(c, area, 18);
    c.stroke();
  }

  // Tags beside the buttons
  let x = 676;
  c.font = `500 22px ${fonts.mono}`;
  for (const tag of content.tags.slice(0, 3)) {
    const text = tag.toUpperCase();
    c.font = `500 22px ${fonts.mono}`;
    const width = c.measureText(text).width + 40;
    if (x + width > 975) break;
    c.strokeStyle = bone(0.32);
    box(c, { x, y: 794, w: width, h: 44 }, 22);
    c.stroke();
    label(c, text, x + 20, 817, `500 22px ${fonts.mono}`, bone(0.75));
    x += width + 14;
  }

  // Availability badge
  c.font = `500 24px ${fonts.sans}`;
  const badge = fits(c, content.badge || 'Available', 420);
  const badgeWidth = c.measureText(badge).width + 72;
  c.fillStyle = lime(0.14);
  c.strokeStyle = lime(0.5);
  c.lineWidth = 2;
  box(c, { x: 80, y: 176, w: badgeWidth, h: 42 }, 21);
  c.fill();
  c.stroke();
  c.fillStyle = lime();
  c.beginPath();
  c.arc(104, 197, 7, 0, Math.PI * 2);
  c.fill();
  label(c, badge, 124, 198, `500 24px ${fonts.sans}`, lime());
}

/** Drawn on its own small sheet, so it can light up when the cursor reaches the button. */
export const RING = { x: boxes.primary.x - 40, y: boxes.primary.y - 40, w: boxes.primary.w + 80, h: boxes.primary.h + 80 };

export function drawRing(c: Ctx) {
  c.translate(-RING.x, -RING.y);
  c.shadowColor = lime(0.9);
  c.shadowBlur = 18;
  c.strokeStyle = lime();
  c.lineWidth = 5;
  box(c, boxes.primary, 44, 13);
  c.stroke();
}

export function drawInteraction(c: Ctx, fonts: Fonts) {
  const { cardA } = boxes;

  // An easing curve with its handles
  const g = { x: cardA.x + 96, y: cardA.y + 62, w: 328, h: 226 };
  c.fillStyle = 'rgba(11, 11, 14, 0.82)';
  c.strokeStyle = bone(0.4);
  c.lineWidth = 2.5;
  box(c, g, 18);
  c.fill();
  c.stroke();
  const p = (tx: number, ty: number) => [g.x + 40 + tx * (g.w - 80), g.y + g.h - 40 - ty * (g.h - 80)] as const;
  const [x0, y0] = p(0, 0);
  const [x1, y1] = p(0.22, 1);
  const [x2, y2] = p(0.36, 1);
  const [x3, y3] = p(1, 1);
  c.strokeStyle = bone(0.35);
  c.setLineDash([7, 7]);
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.moveTo(x3, y3);
  c.lineTo(x2, y2);
  c.stroke();
  c.setLineDash([]);
  c.strokeStyle = lime();
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x0, y0);
  c.bezierCurveTo(x1, y1, x2, y2, x3, y3);
  c.stroke();
  for (const [px, py] of [
    [x0, y0],
    [x3, y3],
  ]) {
    c.fillStyle = lime();
    c.beginPath();
    c.arc(px, py, 10, 0, Math.PI * 2);
    c.fill();
  }
  label(c, 'ease-out', g.x + g.w - 28, g.y + g.h - 30, `500 22px ${fonts.mono}`, bone(0.7), 'right');

  // A small motion timeline: one track per property, keyframes as diamonds
  const left = 250;
  const right = 900;
  const top = 262;
  c.strokeStyle = bone(0.28);
  c.lineWidth = 2;
  for (let i = 0; i <= 13; i++) {
    const tx = left + ((right - left) * i) / 13;
    c.beginPath();
    c.moveTo(tx, top - 30);
    c.lineTo(tx, top - (i % 4 === 0 ? 10 : 20));
    c.stroke();
  }
  const tracks: [string, number, number][] = [
    ['opacity', 0, 0.34],
    ['move', 0.08, 0.62],
    ['scale', 0.3, 0.8],
    ['glow', 0.55, 1],
  ];
  tracks.forEach(([name, from, to], i) => {
    const y = top + 34 + i * 62;
    const a = mixX(left, right, from);
    const b = mixX(left, right, to);
    label(c, name, 80, y, `500 25px ${fonts.mono}`, bone(0.78));
    c.strokeStyle = bone(0.16);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(left, y);
    c.lineTo(right, y);
    c.stroke();
    c.fillStyle = lime(0.24);
    c.beginPath();
    c.roundRect(a, y - 13, b - a, 26, 13);
    c.fill();
    c.fillStyle = lime();
    for (const kx of [a, b]) {
      c.beginPath();
      c.moveTo(kx, y - 15);
      c.lineTo(kx + 15, y);
      c.lineTo(kx, y + 15);
      c.lineTo(kx - 15, y);
      c.closePath();
      c.fill();
    }
  });
  // Playhead
  const play = mixX(left, right, 0.46);
  c.strokeStyle = bone(0.85);
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(play, top - 34);
  c.lineTo(play, top + 34 + 3 * 62 + 34);
  c.stroke();
  c.fillStyle = bone();
  c.beginPath();
  c.moveTo(play - 13, top - 44);
  c.lineTo(play + 13, top - 44);
  c.lineTo(play, top - 24);
  c.closePath();
  c.fill();
}

const mixX = (a: number, b: number, t: number) => a + (b - a) * t;

/** The real screenshots, shown over the dot screen once the page is assembled. */
export function drawPhotos(c: Ctx, images: LoadedImage[]) {
  cards.forEach((area, i) => {
    c.save();
    box(c, area, 18);
    c.clip();
    c.fillStyle = '#1a1a20';
    c.fillRect(area.x, area.y, area.w, area.h);
    const image = images[i];
    if (image) coverTopLeft(c, image, area);
    c.restore();
  });
}

export function drawLabel(c: Ctx, index: number, fonts: Fonts) {
  label(c, String(index + 1).padStart(2, '0'), 4, 32, `600 34px ${fonts.mono}`, lime());
  label(c, layerNames[index], 62, 32, `500 34px ${fonts.mono}`, bone(0.92));
}

export function drawCursor(c: Ctx) {
  // 96 × 96, the tip at 20, 16
  c.beginPath();
  c.moveTo(20, 16);
  c.lineTo(20, 74);
  c.lineTo(35, 60);
  c.lineTo(45, 82);
  c.lineTo(56, 77);
  c.lineTo(46, 56);
  c.lineTo(66, 55);
  c.closePath();
  c.shadowColor = 'rgba(0, 0, 0, 0.6)';
  c.shadowBlur = 10;
  c.shadowOffsetY = 3;
  c.fillStyle = bone();
  c.fill();
  c.shadowColor = 'transparent';
  c.lineJoin = 'round';
  c.lineWidth = 4;
  c.strokeStyle = ink;
  c.stroke();
}

import { boxPath, line, turned, write, type Art, type Box, type Card, type Ctx, type Design } from './kit';

// The sheets that look the same in every design, apart from its colours and
// proportions: the wireframe, the motion notes, the labels and the cursor.

export const layerNames = ['Grid', 'Layout', 'Content', 'Components', 'Interaction'];

const faded = (c: Ctx, alpha: number, draw: () => void) => {
  c.save();
  c.globalAlpha = alpha;
  draw();
  c.restore();
};

/** The wireframe: a box for everything, pictures crossed out, the headline selected */
export function drawLayout(c: Ctx, { fonts }: Art, { boxes, ink, accent, onAccent }: Design) {
  const outline = (card: Card, fill: number, stroke: number) =>
    turned(c, card, (box) => {
      boxPath(c, box, Math.min(card.radius ?? 6, 60));
      faded(c, fill, () => c.fill());
      faded(c, stroke, () => c.stroke());
    });
  c.strokeStyle = ink;
  c.fillStyle = ink;
  c.lineWidth = 3;
  for (const box of [boxes.nav, boxes.intro, boxes.primary, boxes.secondary]) outline(box, 0, 0.72);
  for (const card of boxes.cards) {
    outline(card, 0.07, 0.72);
    faded(c, 0.3, () =>
      turned(c, card, ({ x, y, w, h }) => {
        // On a round picture the cross stays inside the circle
        const inset = (card.radius ?? 0) * 0.29 + 8;
        line(c, [
          [x + inset, y + inset],
          [x + w - inset, y + h - inset],
        ]);
        line(c, [
          [x + w - inset, y + inset],
          [x + inset, y + h - inset],
        ]);
      })
    );
  }

  const { x, y, w, h } = boxes.headline;
  c.strokeStyle = accent;
  c.fillStyle = accent;
  c.lineWidth = 3.5;
  faded(c, 0.09, () => c.fillRect(x, y, w, h));
  c.strokeRect(x, y, w, h);
  for (const [left, top] of [
    [x, y],
    [x + w, y],
    [x, y + h],
    [x + w, y + h],
  ]) {
    c.fillStyle = onAccent;
    c.beginPath();
    c.rect(left - 9, top - 9, 18, 18);
    c.fill();
    c.stroke();
  }
  c.fillStyle = accent;
  boxPath(c, { x: x + w / 2 - 78, y: y + h - 21, w: 156, h: 42 }, 8);
  c.fill();
  write(c, `${Math.round(w)} × ${Math.round(h)}`, x + w / 2, y + h + 1, { font: `600 24px ${fonts.mono}`, color: onAccent, align: 'center' });
}

const tracks: [name: string, from: number, to: number][] = [
  ['opacity', 0, 0.34],
  ['move', 0.08, 0.62],
  ['scale', 0.3, 0.8],
  ['glow', 0.55, 1],
];

/** What moves, and how: an easing curve and a few keyframes */
export function drawInteraction(c: Ctx, { fonts }: Art, { notes, ink, accent, sheets }: Design) {
  const g: Box = { x: notes.curve[0], y: notes.curve[1], w: 328, h: 226 };
  c.fillStyle = sheets[2][0];
  c.strokeStyle = ink;
  c.lineWidth = 2.5;
  boxPath(c, g, 18);
  faded(c, 0.88, () => c.fill());
  faded(c, 0.6, () => c.stroke());
  const at = (tx: number, ty: number): [number, number] => [g.x + 40 + tx * (g.w - 80), g.y + g.h - 40 - ty * (g.h - 80)];
  const [bottom, pull, push, end] = [at(0, 0), at(0.22, 1), at(0.36, 1), at(1, 1)];
  faded(c, 0.45, () => {
    c.setLineDash([7, 7]);
    line(c, [bottom, pull]);
    line(c, [end, push]);
  });
  c.strokeStyle = accent;
  c.fillStyle = accent;
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(...bottom);
  c.bezierCurveTo(...pull, ...push, ...end);
  c.stroke();
  for (const [px, py] of [bottom, end]) {
    c.beginPath();
    c.arc(px, py, 10, 0, Math.PI * 2);
    c.fill();
  }
  faded(c, 0.8, () =>
    write(c, 'ease-out', g.x + g.w - 28, g.y + g.h - 30, { font: `500 22px ${fonts.mono}`, color: ink, align: 'right' })
  );

  const [start, top, length] = notes.keys;
  const words = notes.ink ?? ink;
  const left = start + 170;
  const right = start + length;
  const along = (t: number) => left + (right - left) * t;
  c.strokeStyle = words;
  c.lineWidth = 2;
  faded(c, 0.5, () => {
    for (let i = 0; i <= 13; i++) {
      line(c, [
        [along(i / 13), top - 30],
        [along(i / 13), top - (i % 4 === 0 ? 8 : 20)],
      ]);
    }
  });
  tracks.forEach(([name, from, until], i) => {
    const y = top + 34 + i * 62;
    const [a, b] = [along(from), along(until)];
    faded(c, 0.9, () => write(c, name, start, y, { font: `600 25px ${fonts.mono}`, color: words }));
    faded(c, 0.25, () =>
      line(c, [
        [left, y],
        [right, y],
      ])
    );
    c.fillStyle = accent;
    boxPath(c, { x: a, y: y - 13, w: b - a, h: 26 }, 13);
    faded(c, 0.35, () => c.fill());
    for (const x of [a, b]) {
      c.beginPath();
      c.moveTo(x, y - 15);
      c.lineTo(x + 15, y);
      c.lineTo(x, y + 15);
      c.lineTo(x - 15, y);
      c.closePath();
      c.fill();
    }
  });
  const play = along(0.46);
  c.strokeStyle = words;
  c.fillStyle = words;
  c.lineWidth = 3;
  line(c, [
    [play, top - 34],
    [play, top + 254],
  ]);
  c.beginPath();
  c.moveTo(play - 13, top - 44);
  c.lineTo(play + 13, top - 44);
  c.lineTo(play, top - 24);
  c.closePath();
  c.fill();
}

export const LABEL = { width: 420, height: 64 };

/** All labels below each other: the number in red, the name in green, a tag behind them in blue. The scene picks the real colours. */
export function drawLabels(c: Ctx, labels: [number: number, name: string][], mono: string) {
  c.fillStyle = '#000';
  c.fillRect(0, 0, LABEL.width, LABEL.height * labels.length);
  labels.forEach(([number, name], i) => {
    const y = (i + 0.5) * LABEL.height;
    const font = `500 34px ${mono}`;
    c.font = font;
    c.fillStyle = '#00f';
    boxPath(c, { x: 2, y: y - 27, w: c.measureText(name).width + 96, h: 54 }, 14);
    c.fill();
    // Added up, so the tag stays whole behind the letters
    c.globalCompositeOperation = 'lighter';
    write(c, String(number).padStart(2, '0'), 18, y + 1, { font: `600 34px ${mono}`, color: '#f00' });
    write(c, name, 76, y + 1, { font, color: '#0f0' });
    c.globalCompositeOperation = 'source-over';
  });
}

/** 96 × 96, the tip at 20, 16 */
export function drawCursor(c: Ctx) {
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
  c.fillStyle = '#ededea';
  c.fill();
  c.shadowColor = 'transparent';
  c.lineJoin = 'round';
  c.lineWidth = 4;
  c.strokeStyle = '#0b0b0e';
  c.stroke();
}

/** Draws one of the five sheets in a design */
export function drawSheet(c: Ctx, index: number, art: Art, design: Design) {
  if (index === 0) design.grid(c, art);
  else if (index === 1) drawLayout(c, art, design);
  else if (index === 2) design.content(c, art);
  else if (index === 3) design.components(c, art);
  else drawInteraction(c, art, design);
}

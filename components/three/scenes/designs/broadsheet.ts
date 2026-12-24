import { SHEET, boxPath, headline, line, paragraph, print, write, type Design } from './kit';

const paper = '#e8e6df';
const ink = '#161412';
const blue = '#1f45d8';

const boxes = {
  nav: { x: 64, y: 244, w: 1472, h: 54 },
  headline: { x: 64, y: 330, w: 640, h: 330 },
  intro: { x: 1210, y: 330, w: 326, h: 300 },
  primary: { x: 64, y: 780, w: 330, h: 84 },
  secondary: { x: 418, y: 780, w: 216, h: 84 },
  cards: [
    { x: 744, y: 334, w: 428, h: 350 },
    { x: 744, y: 706, w: 428, h: 222 },
    { x: 1210, y: 654, w: 326, h: 274 },
  ],
};

// Newspaper pictures: every cell holds a dot that grows where the picture is dark
const cell = 7;
const dots = {
  cell,
  across: cell,
  /** Distance from the middle of a dot. Every other row is shifted by half a dot. */
  pattern: Array.from({ length: cell * cell * 2 }, (_, i) => {
    const y = Math.floor(i / cell);
    return Math.hypot((((i % cell) + (y < cell ? 0 : cell / 2)) % cell) - 3, (y % cell) - 3);
  }),
  amount: (light: number) => cell * 0.68 * Math.sqrt(1 - light * 0.93) + 0.5,
};

/** The front page of a newspaper */
export const broadsheet: Design = {
  name: 'Broadsheet',
  light: '#ffefcf',
  ink,
  accent: blue,
  onAccent: '#ffffff',
  sheets: [
    ['#d9d6cc', 1],
    ['#e1ded5', 1],
    [paper, 1],
    ['#ffffff', 0.05],
    ['#ffffff', 0.04],
  ],
  edge: ['#fffaf0', 0.9],
  rim: ['#ffffff', 0.5],
  shade: 0.62,
  boxes,
  notes: { curve: [794, 396], keys: [64, 360, 640], ink: '#ece9df' },

  page(c) {
    c.fillStyle = paper;
    c.fillRect(0, 0, SHEET.width, SHEET.height);
  },

  grid(c, { fonts }) {
    c.lineWidth = 1.5;
    c.strokeStyle = 'rgba(22, 20, 18, 0.16)';
    for (let y = 56; y < 900; y += 22) {
      line(c, [
        [64, y],
        [1536, y],
      ]);
    }
    c.strokeStyle = blue;
    c.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      const x = 64 + i * 247.2;
      c.fillStyle = 'rgba(31, 69, 216, 0.1)';
      c.fillRect(x, 56, 236, 836);
      c.strokeRect(x, 56, 236, 836);
      write(c, String(i + 1), x + 118, 92, { font: `500 26px ${fonts.mono}`, color: blue, align: 'center' });
    }
  },

  content(c, { content, fonts, images }) {
    // The name runs across the whole page, as large as it goes
    c.font = `400 200px ${fonts.serif}`;
    c.letterSpacing = '-4px';
    const size = Math.min(186, (200 * 1440) / c.measureText(content.name).width);
    write(c, content.name, 800, 150, { font: `400 ${size}px ${fonts.serif}`, color: ink, align: 'center', tracking: -size * 0.02 });

    c.fillStyle = ink;
    c.fillRect(64, 44, 1472, 2);
    c.fillRect(64, 232, 1472, 7);
    c.fillRect(64, 244, 1472, 2);
    c.fillRect(64, 298, 1472, 2);
    const items = content.nav.slice(0, 4);
    items.forEach((item, i) => {
      const w = 1472 / items.length;
      write(c, item.toUpperCase(), 64 + (i + 0.5) * w, 273, { font: `600 22px ${fonts.sans}`, color: ink, align: 'center', tracking: 2.4 });
      if (i) c.fillRect(64 + i * w, 246, 2, 52);
    });

    headline(c, content.headline, boxes.headline, {
      size: 124,
      leading: 0.92,
      tracking: -0.025,
      space: 0.2,
      font: (size, emphasis) => `${emphasis ? 'italic ' : ''}400 ${size}px ${fonts.serif}`,
      color: (emphasis) => (emphasis ? blue : ink),
    });
    c.fillStyle = 'rgba(22, 20, 18, 0.45)';
    c.fillRect(723, 332, 1.5, 596);
    c.fillRect(1190, 332, 1.5, 596);

    const text = `400 33px ${fonts.serif}`;
    paragraph(c, content.intro, boxes.intro, {
      size: 33,
      leading: 1.12,
      font: text,
      color: ink,
      dropCap(letter) {
        c.font = `400 106px ${fonts.serif}`;
        c.fillStyle = ink;
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        c.fillText(letter, boxes.intro.x - 3, boxes.intro.y + 71);
        return c.measureText(letter).width + 10;
      },
    });
    boxes.cards.forEach((card, i) => print(c, images[i], card, { ink: [22, 20, 18], pixel: 1, ...dots }));

    c.fillStyle = ink;
    c.fillRect(64, 672, 640, 2);
    write(c, content.badge, 64, 700, { font: `italic 400 36px ${fonts.serif}`, color: ink, max: 640 });
    write(c, content.tags.join('  /  ').toUpperCase(), 64, 738, { font: `600 20px ${fonts.sans}`, color: ink, max: 640, tracking: 1.6 });
  },

  components(c, { content, fonts }) {
    const { primary, secondary } = boxes;
    c.fillStyle = blue;
    c.fillRect(primary.x, primary.y, primary.w, primary.h);
    write(c, content.button, primary.x + primary.w / 2, primary.y + 41, {
      font: `italic 400 45px ${fonts.serif}`,
      color: '#ffffff',
      align: 'center',
      max: primary.w - 40,
      tracking: -0.5,
    });
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.strokeRect(secondary.x + 1.5, secondary.y + 1.5, secondary.w - 3, secondary.h - 3);
    write(c, 'Get in touch', secondary.x + secondary.w / 2, secondary.y + 41, { font: `400 38px ${fonts.serif}`, color: ink, align: 'center' });
    c.lineWidth = 2.5;
    for (const card of boxes.cards) {
      boxPath(c, card);
      c.stroke();
    }
  },
};

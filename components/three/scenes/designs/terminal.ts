import { SHEET, boxPath, headline, line, paragraph, print, write, type Design } from './kit';

const amber = (a = 1) => `rgba(255, 178, 46, ${a})`;
const bright = '#ffe3ab';
const dark = '#0d0904';

const boxes = {
  nav: { x: 40, y: 40, w: 1520, h: 60 },
  headline: { x: 72, y: 196, w: 850, h: 372 },
  intro: { x: 72, y: 640, w: 830, h: 116 },
  primary: { x: 72, y: 790, w: 372, h: 72 },
  secondary: { x: 468, y: 790, w: 290, h: 72 },
  cards: [
    { x: 960, y: 146, w: 584, h: 380 },
    { x: 960, y: 572, w: 280, h: 212 },
    { x: 1264, y: 572, w: 280, h: 212 },
  ],
};

// Pictures with a single colour: a pixel is on or off, and a 4 by 4 pattern makes the greys
const dither = {
  across: 4,
  pattern: [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((step) => step * 1000),
  amount: (light: number) => light * 15_200 - 700,
  opacity: [0.07, 0.92] as [number, number],
};

/** Uploaded pictures are named after what's in them, a long row of letters and digits */
const fileName = (path = '', i = 0) => (path.split(/[?#]/)[0].split('/').pop() ?? '').replace(/^[0-9a-f]{24}(?=\.)/, `project-${i + 1}`);

/** An amber screen where the page is a couple of commands */
export const terminal: Design = {
  name: 'Terminal',
  light: '#ffae2b',
  ink: '#ffb22e',
  accent: '#ffb22e',
  onAccent: dark,
  sheets: [
    ['#140d05', 0.94],
    ['#140d05', 0.7],
    ['#140d05', 0.78],
    ['#140d05', 0.24],
    ['#140d05', 0.18],
  ],
  edge: ['#ffae2b', 0.12],
  rim: ['#ffb22e', 0.75],
  shade: 0,
  boxes,
  notes: { curve: [1088, 224], keys: [72, 236, 820] },

  page(c) {
    c.fillStyle = dark;
    c.fillRect(0, 0, SHEET.width, SHEET.height);
    const glow = c.createRadialGradient(760, 460, 0, 760, 460, 980);
    glow.addColorStop(0, 'rgba(255, 170, 40, 0.13)');
    glow.addColorStop(1, 'rgba(255, 170, 40, 0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, SHEET.width, SHEET.height);
  },

  grid(c, { fonts }) {
    // Character cells: 80 columns, of course
    c.lineWidth = 1.5;
    c.strokeStyle = amber(0.2);
    for (let x = 0; x <= 80; x += 2) {
      line(c, [
        [40 + x * 19, 40],
        [40 + x * 19, 892],
      ]);
    }
    for (let y = 40; y <= 892; y += 35.5) {
      line(c, [
        [40, y],
        [1560, y],
      ]);
    }
    for (let i = 0; i <= 80; i += 10) {
      write(c, String(i), 40 + i * 19 + (i === 80 ? -46 : 8), 64, { font: `600 24px ${fonts.mono}`, color: amber() });
    }
  },

  content(c, { content, fonts, images }) {
    const mono = (size: number, weight = 500) => `${weight} ${size}px ${fonts.mono}`;
    const user = content.name.split(/\s+/)[0]?.toLowerCase() || 'guest';
    const command = (text: string, x: number, y: number) => {
      const width = write(c, `${user}@web:~$ `, x, y, { font: mono(26), color: amber(0.62) });
      write(c, text, x + width + 8, y, { font: mono(26, 700), color: bright });
    };
    command('cat headline.txt', 72, 158);
    headline(c, content.headline, boxes.headline, {
      size: 100,
      leading: 1.04,
      tracking: -0.05,
      space: 0.5,
      font: (size) => `800 ${size}px ${fonts.mono}`,
      color: (emphasis) => (emphasis ? dark : amber()),
      mark: ({ x, y, w, h }) => {
        c.fillStyle = amber();
        c.fillRect(x - 6, y + h * 0.04, w + 14, h * 1.02);
      },
    });
    command('cat about.txt', 72, 612);
    paragraph(c, content.intro, boxes.intro, { size: 26, leading: 1.44, font: mono(26), color: amber(0.9) });

    boxes.cards.forEach((card, i) => print(c, images[i], card, { ink: [255, 178, 46], pixel: 4, ...dither }));
    command('ls skills', 960, 836);
    const skills = content.tags.map((tag) => `${tag.toLowerCase().replace(/\s+/g, '-')}/`).join('  ');
    write(c, skills, 960, 880, { font: mono(26, 700), color: amber(), max: 584 });
  },

  components(c, { content, fonts }) {
    const { nav, primary, secondary } = boxes;
    c.fillStyle = amber();
    c.fillRect(nav.x, nav.y, nav.w, nav.h);
    write(c, content.badge, nav.x + 32, nav.y + 31, { font: `700 26px ${fonts.mono}`, color: dark, max: 560 });
    const items = content.nav.slice(0, 4).map((item, i) => `${i + 1}:${item.toLowerCase()}`);
    write(c, items.join('  '), nav.x + nav.w - 24, nav.y + 31, { font: `700 26px ${fonts.mono}`, color: dark, align: 'right', max: 840 });

    c.lineWidth = 2.5;
    c.strokeStyle = amber(0.8);
    boxes.cards.forEach((card, i) => {
      c.strokeRect(card.x - 8, card.y - 8, card.w + 16, card.h + 16);
      const name = fileName(content.images[i], i);
      if (!name) return;
      c.font = `600 21px ${fonts.mono}`;
      const width = Math.min(card.w - 60, c.measureText(name).width);
      c.fillStyle = dark;
      c.fillRect(card.x + 12, card.y - 20, width + 20, 24);
      write(c, name, card.x + 22, card.y - 8, { font: `600 21px ${fonts.mono}`, color: amber(), max: card.w - 60 });
    });

    c.fillStyle = amber();
    boxPath(c, primary);
    c.fill();
    write(c, `> ${content.button}`, primary.x + 24, primary.y + 37, { font: `800 30px ${fonts.mono}`, color: dark, max: primary.w - 44 });
    c.strokeRect(secondary.x + 1.5, secondary.y + 1.5, secondary.w - 3, secondary.h - 3);
    write(c, 'Get in touch', secondary.x + secondary.w / 2, secondary.y + 37, { font: `600 28px ${fonts.mono}`, color: amber(), align: 'center' });
  },
};

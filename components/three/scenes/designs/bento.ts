import { SHEET, arrow, boxPath, cover, headline, paragraph, write, type Box, type Ctx, type Design } from './kit';

const base = '#dde3ec';
const blue = '#2c5cff';
const night = '#0f1628';
const round = 40;

const hero = { x: 56, y: 152, w: 920, h: 432 };
const about = { x: 56, y: 604, w: 540, h: 340 };
const boxes = {
  nav: { x: 56, y: 48, w: 1488, h: 84 },
  headline: { x: 104, y: 206, w: 830, h: 330 },
  intro: { x: 96, y: 704, w: 470, h: 190 },
  primary: { x: 616, y: 604, w: 360, h: 340, radius: round },
  secondary: { x: 1300, y: 60, w: 232, h: 60, radius: 30 },
  cards: [
    { x: 996, y: 152, w: 548, h: 432, radius: round },
    { x: 996, y: 604, w: 264, h: 340, radius: round },
    { x: 1280, y: 604, w: 264, h: 340, radius: round },
  ],
};

const tile = (c: Ctx, box: Box, fill: string | CanvasGradient, radius = round) => {
  c.fillStyle = fill;
  boxPath(c, box, radius);
  c.fill();
};

/** A tray of rounded tiles */
export const bento: Design = {
  name: 'Bento',
  light: '#7ea6ff',
  ink: night,
  accent: blue,
  onAccent: '#ffffff',
  sheets: [
    ['#b9c6dd', 1],
    ['#ccd6e6', 1],
    [base, 1],
    ['#ffffff', 0.06],
    ['#ffffff', 0.05],
  ],
  edge: ['#ffffff', 0.85],
  rim: ['#ffffff', 0.8],
  shade: 0.5,
  boxes,
  notes: { curve: [1106, 256], keys: [104, 262, 800], ink: '#e3eaf6' },

  page(c) {
    c.fillStyle = base;
    c.fillRect(0, 0, SHEET.width, SHEET.height);
  },

  grid(c) {
    c.strokeStyle = 'rgba(44, 92, 255, 0.85)';
    c.fillStyle = 'rgba(44, 92, 255, 0.1)';
    c.lineWidth = 2.5;
    const cell = 1488 / 8;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 8; x++) {
        boxPath(c, { x: 56 + x * cell + 7, y: 48 + y * 210 + 7, w: cell - 14, h: 196 }, 26);
        c.fill();
        c.stroke();
      }
    }
  },

  content(c, { content, fonts, images }) {
    tile(c, boxes.nav, '#ffffff', 42);
    const shine = c.createLinearGradient(hero.x, hero.y, hero.x + hero.w, hero.y + hero.h);
    shine.addColorStop(0, '#3f74ff');
    shine.addColorStop(1, '#1b3fe0');
    tile(c, hero, shine);
    tile(c, about, '#ffffff');

    write(c, content.name, 142, 91, { font: `600 30px ${fonts.sans}`, color: night, max: 420, tracking: -0.4 });
    let x = 640;
    for (const item of content.nav.slice(0, 4)) {
      x += write(c, item, x, 91, { font: `500 27px ${fonts.sans}`, color: 'rgba(15, 22, 40, 0.62)' }) + 54;
    }
    headline(c, content.headline, boxes.headline, {
      size: 124,
      leading: 0.98,
      tracking: -0.045,
      font: (size) => `600 ${size}px ${fonts.sans}`,
      color: (emphasis) => (emphasis ? '#a9c2ff' : '#ffffff'),
    });
    paragraph(c, content.intro, boxes.intro, { size: 26, leading: 1.36, font: `500 26px ${fonts.sans}`, color: 'rgba(15, 22, 40, 0.78)' });
    boxes.cards.forEach((card, i) => cover(c, images[i], card, round, '#c3cddf'));
  },

  components(c, { content, fonts }) {
    const { nav, primary, secondary } = boxes;
    tile(c, { x: nav.x + 14, y: nav.y + 14, w: 56, h: 56 }, blue, 18);
    write(c, content.monogram, nav.x + 42, nav.y + 43, { font: `700 24px ${fonts.sans}`, color: '#ffffff', align: 'center' });
    tile(c, secondary, night, 30);
    write(c, 'Get in touch', secondary.x + secondary.w / 2, secondary.y + 31, { font: `600 27px ${fonts.sans}`, color: '#ffffff', align: 'center' });

    // The main button is a whole tile
    tile(c, primary, night);
    write(c, content.button, primary.x + 38, primary.y + 282, { font: `600 42px ${fonts.sans}`, color: '#ffffff', max: primary.w - 70, tracking: -1.2 });
    c.fillStyle = blue;
    c.beginPath();
    c.arc(primary.x + primary.w - 84, primary.y + 84, 48, 0, Math.PI * 2);
    c.fill();
    arrow(c, primary.x + primary.w - 99, primary.y + 69, 30, '#ffffff', 6);

    c.font = `600 25px ${fonts.sans}`;
    const width = Math.min(400, c.measureText(content.badge).width);
    tile(c, { x: 92, y: 636, w: width + 68, h: 50 }, 'rgba(44, 92, 255, 0.12)', 25);
    c.fillStyle = blue;
    c.beginPath();
    c.arc(120, 661, 7, 0, Math.PI * 2);
    c.fill();
    write(c, content.badge, 140, 662, { font: `600 25px ${fonts.sans}`, color: blue, max: 400 });

    c.strokeStyle = '#ffffff';
    c.lineWidth = 5;
    for (const card of boxes.cards) {
      boxPath(c, card, round);
      c.stroke();
    }
  },
};

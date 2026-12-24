import { SHEET, arrow, cover, headline, paragraph, turned, write, type Card, type Ctx, type Design } from './kit';

const yellow = '#ffd42e';
const pink = '#ff74bd';
const blue = '#3557ff';
const green = '#16c47f';
const black = '#141210';

const boxes = {
  nav: { x: 64, y: 52, w: 1462, h: 92 },
  headline: { x: 64, y: 204, w: 860, h: 404 },
  intro: { x: 64, y: 634, w: 800, h: 116 },
  primary: { x: 64, y: 776, w: 356, h: 90 },
  secondary: { x: 452, y: 776, w: 252, h: 90 },
  cards: [
    { x: 978, y: 214, w: 530, h: 350, turn: 3 },
    { x: 890, y: 590, w: 350, h: 250, turn: -5 },
    { x: 1214, y: 626, w: 316, h: 232, turn: 4 },
  ],
};

/** A block with a thick outline and a hard shadow */
function block(c: Ctx, card: Card, fill: string, depth = 11, outline = 6) {
  turned(c, card, ({ x, y, w, h }) => {
    c.fillStyle = black;
    c.fillRect(x + depth - outline / 2, y + depth - outline / 2, w + outline, h + outline);
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    c.strokeStyle = black;
    c.lineWidth = outline;
    c.lineJoin = 'miter';
    c.strokeRect(x, y, w, h);
  });
}

/** Loud colours, thick outlines, nothing quite straight */
export const pop: Design = {
  name: 'Pop',
  light: '#ff5cb3',
  ink: black,
  accent: blue,
  onAccent: '#ffffff',
  sheets: [
    ['#3f63ff', 1],
    [pink, 1],
    [yellow, 1],
    ['#ffffff', 0.05],
    ['#ffffff', 0.04],
  ],
  edge: [black, 1],
  rim: [black, 1],
  shade: 0.34,
  boxes,
  notes: { curve: [1080, 300], keys: [64, 270, 840], ink: '#fff4f9' },

  page(c) {
    c.fillStyle = yellow;
    c.fillRect(0, 0, SHEET.width, SHEET.height);
  },

  grid(c) {
    c.fillStyle = 'rgba(255, 255, 255, 0.9)';
    c.beginPath();
    for (let y = 64; y < 890; y += 46) {
      for (let x = 64; x < 1550; x += 46) {
        c.moveTo(x + 5, y);
        c.arc(x, y, 5, 0, Math.PI * 2);
      }
    }
    c.fill();
    c.strokeStyle = yellow;
    c.lineWidth = 6;
    c.strokeRect(64, 64, 874, 828);
    c.strokeRect(984, 64, 552, 828);
  },

  content(c, { content, fonts, images }) {
    // A corner of printing dots
    c.fillStyle = 'rgba(20, 18, 16, 0.9)';
    c.beginPath();
    for (let row = 0; row < 12; row++) {
      for (let i = 0; i < 26; i++) {
        const radius = 8.5 - row * 0.42 - i * 0.27;
        if (radius < 0.8) continue;
        const x = 1560 - i * 22 - (row % 2) * 11;
        const y = 960 - row * 19;
        c.moveTo(x + radius, y);
        c.arc(x, y, radius, 0, Math.PI * 2);
      }
    }
    c.fill();

    headline(c, content.headline, boxes.headline, {
      size: 140,
      leading: 0.95,
      tracking: -0.05,
      space: 0.22,
      font: (size) => `900 ${size}px ${fonts.sans}`,
      color: (emphasis) => (emphasis ? '#ffffff' : black),
      mark: ({ x, y, w, h }) => block(c, { x: x - 12, y: y + h * 0.06, w: w + 24, h: h * 0.92, turn: -1.6 }, pink, 9),
    });
    paragraph(c, content.intro, boxes.intro, { size: 28, leading: 1.34, font: `600 28px ${fonts.sans}`, color: black });
    for (const i of [1, 2, 0]) {
      const card = boxes.cards[i];
      if (!images[i]) continue;
      block(c, card, '#ffffff', 13);
      turned(c, card, (box) => cover(c, images[i], { x: box.x + 14, y: box.y + 14, w: box.w - 28, h: box.h - 28 }));
    }
  },

  components(c, { content, fonts }) {
    const { nav, primary, secondary } = boxes;
    block(c, nav, '#ffffff');
    write(c, content.name, nav.x + 30, nav.y + 48, { font: `800 34px ${fonts.sans}`, color: black, max: 440, tracking: -0.8 });
    c.fillStyle = green;
    c.fillRect(nav.x + nav.w - 210, nav.y + 3, 207, nav.h - 6);
    content.nav.slice(0, 4).forEach((item, i) => {
      const x = nav.x + 500 + i * 188;
      c.fillStyle = black;
      c.fillRect(x, nav.y, 5, nav.h);
      write(c, item, x + 96, nav.y + 48, { font: `700 27px ${fonts.sans}`, color: black, align: 'center', max: 170 });
    });
    c.fillStyle = black;
    c.fillRect(nav.x + nav.w - 212, nav.y, 5, nav.h);
    write(c, 'Let’s talk', nav.x + nav.w - 104, nav.y + 48, { font: `800 28px ${fonts.sans}`, color: black, align: 'center' });

    block(c, primary, blue);
    write(c, content.button, primary.x + 32, primary.y + 47, { font: `800 32px ${fonts.sans}`, color: '#ffffff', max: primary.w - 110, tracking: -0.5 });
    arrow(c, primary.x + primary.w - 62, primary.y + 32, 26, '#ffffff', 6);
    block(c, secondary, '#ffffff');
    write(c, 'Get in touch', secondary.x + secondary.w / 2, secondary.y + 47, { font: `800 30px ${fonts.sans}`, color: black, align: 'center', tracking: -0.5 });

    // The badge as a price sticker
    c.save();
    c.translate(1486, 574);
    c.rotate(0.16);
    c.beginPath();
    for (let i = 0; i < 36; i++) {
      const radius = i % 2 ? 100 : 84;
      const angle = (i / 36) * Math.PI * 2;
      if (i) c.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      else c.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    c.closePath();
    c.fillStyle = green;
    c.fill();
    c.strokeStyle = black;
    c.lineWidth = 5;
    c.stroke();
    paragraph(c, content.badge, { x: -66, y: -44, w: 132, h: 96 }, { size: 25, leading: 1.08, font: `800 25px ${fonts.sans}`, color: black, align: 'center' });
    c.restore();
  },
};

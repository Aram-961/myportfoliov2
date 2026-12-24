import { SHEET, arrow, boxPath, cover, headline, line, paragraph, write, type Design } from './kit';

const lime = (a = 1) => `rgba(200, 245, 96, ${a})`;
const bone = (a = 1) => `rgba(237, 237, 234, ${a})`;
const ink = '#0b0b0e';

const boxes = {
  nav: { x: 80, y: 64, w: 1440, h: 88 },
  headline: { x: 80, y: 232, w: 850, h: 330 },
  intro: { x: 80, y: 598, w: 780, h: 122 },
  primary: { x: 80, y: 772, w: 316, h: 88, radius: 44 },
  secondary: { x: 420, y: 772, w: 226, h: 88, radius: 44 },
  cards: [
    { x: 1000, y: 232, w: 520, h: 350, radius: 18 },
    { x: 1000, y: 606, w: 248, h: 254, radius: 18 },
    { x: 1272, y: 606, w: 248, h: 254, radius: 18 },
  ],
};

/** This site's own look: smoked glass, lime light and one word in italics */
export const midnight: Design = {
  name: 'Midnight',
  light: '#c8f560',
  ink: '#ededea',
  accent: '#c8f560',
  onAccent: ink,
  sheets: [
    ['#0d0d10', 0.72],
    ['#0d0d10', 0.6],
    ['#0d0d10', 0.66],
    ['#0d0d10', 0.26],
    ['#0d0d10', 0.18],
  ],
  edge: ['#c8f560', 0],
  rim: ['#ededea', 0.3],
  shade: 0,
  boxes,
  notes: { curve: [1096, 294], keys: [80, 262, 820] },

  page(c) {
    c.fillStyle = '#0d0d10';
    c.fillRect(0, 0, SHEET.width, SHEET.height);
  },

  grid(c, { fonts }) {
    const { x, w } = boxes.nav;
    const gutter = 24;
    const column = (w - gutter * 11) / 12;
    c.lineWidth = 1.5;
    c.strokeStyle = bone(0.07);
    for (let y = 40; y < SHEET.height - 60; y += 40) {
      line(c, [
        [40, y],
        [SHEET.width - 40, y],
      ]);
    }
    for (let i = 0; i < 12; i++) {
      const left = x + i * (column + gutter);
      c.fillStyle = lime(0.085);
      c.fillRect(left, 40, column, 860);
      c.strokeStyle = lime(0.42);
      c.lineWidth = 2;
      for (const edge of [left, left + column]) {
        line(c, [
          [edge, 40],
          [edge, 900],
        ]);
      }
      write(c, String(i + 1), left + column / 2, 70, { font: `500 22px ${fonts.mono}`, color: lime(0.75), align: 'center' });
    }
  },

  content(c, { content, fonts, images }) {
    const { nav } = boxes;
    const middle = nav.y + nav.h / 2;
    write(c, content.name, nav.x + 92, middle, { font: `600 30px ${fonts.sans}`, color: bone(), max: 420 });
    let x = nav.x + 560;
    for (const item of content.nav.slice(0, 4)) {
      x += write(c, item, x, middle, { font: `500 27px ${fonts.sans}`, color: bone(0.72) }) + 58;
    }
    headline(c, content.headline, boxes.headline, {
      size: 118,
      font: (size, emphasis) => (emphasis ? `italic 400 ${size * 1.04}px ${fonts.serif}` : `600 ${size}px ${fonts.sans}`),
      color: (emphasis) => (emphasis ? lime() : bone()),
    });
    paragraph(c, content.intro, boxes.intro, { size: 29, font: `400 29px ${fonts.sans}`, color: bone(0.66) });
    boxes.cards.forEach((card, i) => cover(c, images[i], card, card.radius));
  },

  components(c, { content, fonts }) {
    const { nav, primary, secondary } = boxes;
    const middle = nav.y + nav.h / 2;
    c.strokeStyle = bone(0.32);
    c.fillStyle = bone(0.05);
    c.lineWidth = 2.5;
    boxPath(c, nav, 44);
    c.fill();
    c.stroke();

    c.fillStyle = lime();
    c.beginPath();
    c.arc(nav.x + 46, middle, 28, 0, Math.PI * 2);
    c.fill();
    write(c, content.monogram, nav.x + 46, middle + 1, { font: `700 24px ${fonts.mono}`, color: ink, align: 'center' });

    const talk = { x: nav.x + nav.w - 176, y: nav.y + 14, w: 162, h: 60 };
    c.fillStyle = bone();
    boxPath(c, talk, 30);
    c.fill();
    write(c, 'Let’s talk', talk.x + talk.w / 2, talk.y + 31, { font: `500 26px ${fonts.sans}`, color: ink, align: 'center' });

    c.save();
    c.shadowColor = lime(0.75);
    c.shadowBlur = 46;
    c.fillStyle = lime();
    boxPath(c, primary, 44);
    c.fill();
    c.restore();
    write(c, content.button, primary.x + 38, primary.y + 45, { font: `600 29px ${fonts.sans}`, color: ink, max: primary.w - 104 });
    arrow(c, primary.x + primary.w - 58, primary.y + 33, 21, ink);

    c.strokeStyle = bone(0.5);
    boxPath(c, secondary, 44);
    c.stroke();
    write(c, 'Get in touch', secondary.x + secondary.w / 2, secondary.y + 45, { font: `500 27px ${fonts.sans}`, color: bone(), align: 'center' });

    c.strokeStyle = bone(0.45);
    for (const card of boxes.cards) {
      boxPath(c, card, card.radius);
      c.stroke();
    }

    let x = 676;
    const small = `500 22px ${fonts.mono}`;
    for (const tag of content.tags) {
      const text = tag.toUpperCase();
      c.font = small;
      const width = c.measureText(text).width + 40;
      if (x + width > 975) break;
      c.strokeStyle = bone(0.32);
      boxPath(c, { x, y: 794, w: width, h: 44 }, 22);
      c.stroke();
      write(c, text, x + 20, 817, { font: small, color: bone(0.75) });
      x += width + 14;
    }

    const badge = content.badge || 'Available';
    c.font = `500 24px ${fonts.sans}`;
    const width = Math.min(420, c.measureText(badge).width);
    c.fillStyle = lime(0.14);
    c.strokeStyle = lime(0.5);
    c.lineWidth = 2;
    boxPath(c, { x: 80, y: 176, w: width + 72, h: 42 }, 21);
    c.fill();
    c.stroke();
    c.fillStyle = lime();
    c.beginPath();
    c.arc(104, 197, 7, 0, Math.PI * 2);
    c.fill();
    write(c, badge, 124, 198, { font: `500 24px ${fonts.sans}`, color: lime(), max: 420 });
  },
};

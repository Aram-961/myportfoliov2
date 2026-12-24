import { SHEET, boxPath, cover, headline, line, paragraph, row, write, type Design } from './kit';

const white = (a = 1) => `rgba(255, 255, 255, ${a})`;
const night = '#2a1a5e';

const boxes = {
  nav: { x: 500, y: 52, w: 600, h: 76 },
  headline: { x: 170, y: 232, w: 1260, h: 262 },
  intro: { x: 390, y: 518, w: 820, h: 124 },
  primary: { x: 530, y: 668, w: 300, h: 84, radius: 42 },
  secondary: { x: 850, y: 668, w: 220, h: 84, radius: 42 },
  cards: [
    { x: 490, y: 806, w: 620, h: 400, radius: 26 },
    { x: 372, y: 850, w: 360, h: 300, radius: 22 },
    { x: 868, y: 850, w: 360, h: 300, radius: 22 },
  ],
};

/** The sky just after sunset, with everything on frosted glass */
export const dusk: Design = {
  name: 'Dusk',
  light: '#b79bff',
  ink: '#ffffff',
  accent: '#ffd3a1',
  onAccent: night,
  sheets: [
    ['#2b2a7d', 0.92],
    ['#5a349b', 0.6],
    ['#8d3f9e', 0.62],
    ['#d85a86', 0.3],
    ['#ff9c72', 0.22],
  ],
  edge: ['#d9c6ff', 0.25],
  rim: ['#ffffff', 0.6],
  shade: 0.25,
  boxes,
  notes: { curve: [1130, 560], keys: [230, 300, 900] },

  page(c) {
    const sky = c.createLinearGradient(0, 0, 0, SHEET.height);
    const stops = ['#141a4f', '#33277f', '#75389a', '#c14d8f', '#f7776a', '#ffb27a'];
    stops.forEach((stop, i) => sky.addColorStop([0, 0.26, 0.5, 0.7, 0.87, 1][i], stop));
    c.fillStyle = sky;
    c.fillRect(0, 0, SHEET.width, SHEET.height);
    const sun = c.createRadialGradient(800, 1000, 0, 800, 1000, 760);
    sun.addColorStop(0, 'rgba(255, 226, 168, 0.95)');
    sun.addColorStop(0.3, 'rgba(255, 170, 120, 0.5)');
    sun.addColorStop(1, 'rgba(255, 120, 110, 0)');
    c.fillStyle = sun;
    c.fillRect(0, 0, SHEET.width, SHEET.height);
  },

  grid(c, { fonts }) {
    c.lineWidth = 2;
    for (let i = 1; i <= 7; i++) {
      c.strokeStyle = white(0.5 - i * 0.045);
      c.beginPath();
      c.arc(800, 920, i * 118, Math.PI, Math.PI * 2);
      c.stroke();
    }
    c.strokeStyle = white(0.4);
    for (let i = 1; i < 8; i++) {
      const angle = Math.PI + (i * Math.PI) / 8;
      line(c, [
        [800 + Math.cos(angle) * 118, 920 + Math.sin(angle) * 118],
        [800 + Math.cos(angle) * 826, 920 + Math.sin(angle) * 826],
      ]);
    }
    c.strokeStyle = '#ffd3a1';
    c.lineWidth = 3;
    line(c, [
      [40, 920],
      [1560, 920],
    ]);
    line(c, [
      [800, 40],
      [800, 920],
    ]);
    write(c, '50%', 818, 70, { font: `500 26px ${fonts.mono}`, color: '#ffd3a1' });
  },

  content(c, { content, fonts, images }) {
    write(c, content.name, 84, 91, { font: `600 30px ${fonts.sans}`, color: white(), max: 380 });
    row(c, content.nav.slice(0, 4), boxes.nav, { font: `500 26px ${fonts.sans}`, color: white(0.94), gap: 56 });
    write(c, content.badge, 800, 192, { font: `500 26px ${fonts.sans}`, color: '#ffd3a1', align: 'center', max: 700 });
    headline(c, content.headline, boxes.headline, {
      size: 136,
      leading: 0.98,
      tracking: -0.045,
      align: 'center',
      font: (size, emphasis) => (emphasis ? `italic 400 ${size * 1.06}px ${fonts.serif}` : `500 ${size}px ${fonts.sans}`),
      color: (emphasis) => (emphasis ? '#ffd3a1' : white()),
    });
    paragraph(c, content.intro, boxes.intro, { size: 29, leading: 1.4, font: `400 29px ${fonts.sans}`, color: white(0.88), align: 'center' });
    for (const i of [1, 2, 0]) {
      const card = boxes.cards[i];
      if (i && !images[i]) continue;
      cover(c, images[i], card, card.radius, '#3a2470');
      if (i) {
        c.fillStyle = 'rgba(66, 24, 92, 0.66)';
        boxPath(c, card, card.radius);
        c.fill();
      }
    }
  },

  components(c, { content, fonts }) {
    const { nav, primary, secondary } = boxes;
    c.lineWidth = 2.5;
    c.strokeStyle = white(0.55);
    c.fillStyle = white(0.14);
    for (const glass of [nav, secondary, { x: 1372, y: 52, w: 148, h: 76 }]) {
      boxPath(c, glass, 42);
      c.fill();
      c.stroke();
    }
    write(c, 'Let’s talk', 1446, 91, { font: `500 26px ${fonts.sans}`, color: white(), align: 'center' });
    write(c, 'Get in touch', secondary.x + secondary.w / 2, secondary.y + 43, { font: `500 28px ${fonts.sans}`, color: white(), align: 'center' });
    c.fillStyle = white();
    boxPath(c, primary, 42);
    c.fill();
    write(c, content.button, primary.x + primary.w / 2, primary.y + 43, { font: `600 29px ${fonts.sans}`, color: night, align: 'center', max: primary.w - 48 });
    c.strokeStyle = white(0.5);
    c.lineWidth = 12;
    const [front] = boxes.cards;
    boxPath(c, front, front.radius, 6);
    c.stroke();
  },
};

import { SHEET, arrow, boxPath, headline, line, paragraph, print, write, type Card, type Design } from './kit';

const red = '#ec3a1f';
const white = '#ffffff';
const black = '#150705';

const margin = 72;
const column = 346;
const at = (i: number) => margin + i * (column + 24);

const circle: Card = { x: 886, y: 268, w: 750, h: 750, radius: 375 };
const boxes = {
  nav: { x: margin, y: 72, w: 1456, h: 176 },
  headline: { x: 66, y: 300, w: 1330, h: 420 },
  intro: { x: at(1), y: 96, w: 716, h: 116 },
  primary: { x: at(0), y: 776, w: column, h: 88 },
  secondary: { x: at(1), y: 776, w: 250, h: 88 },
  cards: [circle],
};

/** Red, one typeface, everything on four columns */
export const swiss: Design = {
  name: 'Swiss',
  light: '#ff5436',
  ink: white,
  accent: white,
  onAccent: red,
  sheets: [
    [red, 0.96],
    ['#d5301a', 0.82],
    [red, 0.86],
    ['#ff5a3f', 0.16],
    ['#ff5a3f', 0.1],
  ],
  edge: ['#ff8a70', 0.55],
  rim: ['#ffd9d0', 0.55],
  shade: 0.42,
  boxes,
  notes: { curve: [1096, 330], keys: [72, 400, 860] },

  page(c) {
    c.fillStyle = red;
    c.fillRect(0, 0, SHEET.width, SHEET.height);
  },

  grid(c, { fonts }) {
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const x = at(i);
      c.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      for (let row = 0; row < 5; row++) {
        c.strokeRect(x, 72 + row * 168, column, 144);
      }
      write(c, String.fromCharCode(65 + i), x + 14, 98, { font: `600 26px ${fonts.sans}`, color: white });
    }
    c.strokeStyle = 'rgba(21, 7, 5, 0.6)';
    for (let y = 72; y < 900; y += 28) {
      line(c, [
        [44, y],
        [58, y],
      ]);
    }
  },

  content(c, { content, fonts, images }) {
    // Black ink on red paper. Even the lightest parts keep some, so the circle stays a circle.
    print(c, images[0], circle, { ink: [21, 7, 5], pixel: 4, amount: (light) => 0.22 + 0.66 * (1 - light) ** 2 });
    c.fillStyle = white;
    c.fillRect(margin, 64, 1456, 7);
    write(c, content.name, at(0), 112, { font: `700 29px ${fonts.sans}`, color: white, max: column, tracking: -0.4 });
    write(c, content.badge, at(0), 150, { font: `500 25px ${fonts.sans}`, color: black, max: column });
    paragraph(c, content.intro, boxes.intro, { size: 28, leading: 1.28, font: `500 28px ${fonts.sans}`, color: white });
    content.nav.slice(0, 4).forEach((item, i) => {
      write(c, item, at(3), 112 + i * 38, { font: `600 28px ${fonts.sans}`, color: i ? white : black });
    });
    headline(c, content.headline, boxes.headline, {
      size: 156,
      leading: 0.89,
      tracking: -0.052,
      space: 0.2,
      font: (size, emphasis) => `${emphasis ? 300 : 700} ${size}px ${fonts.sans}`,
      color: () => white,
    });
  },

  components(c, { content, fonts }) {
    const { primary, secondary } = boxes;
    c.fillStyle = black;
    c.fillRect(primary.x, primary.y, primary.w, primary.h);
    write(c, content.button, primary.x + 28, primary.y + 45, { font: `600 31px ${fonts.sans}`, color: white, max: primary.w - 100 });
    arrow(c, primary.x + primary.w - 54, primary.y + 32, 24, white);

    c.fillStyle = white;
    c.fillRect(secondary.x, secondary.y + secondary.h - 6, secondary.w, 6);
    write(c, 'Get in touch', secondary.x, secondary.y + 45, { font: `600 31px ${fonts.sans}`, color: white });
    arrow(c, secondary.x + secondary.w - 26, secondary.y + 32, 22, white, 4, true);

    c.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    c.lineWidth = 2.5;
    boxPath(c, circle, circle.radius, 14);
    c.stroke();
  },
};

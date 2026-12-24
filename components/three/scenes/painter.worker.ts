import type { Art } from './designs/kit';
import { createEasel, loadFonts, type Message, type Reply } from './easel';

const { fonts } = self as unknown as { fonts: FontFaceSet };
const easel = createEasel();
const art = { images: [] } as unknown as Art;

async function handle(message: Message) {
  if (message.kind === 'fonts') {
    art.fonts = message.fonts;
    for (const { family, source, style, weight, unicodeRange } of message.faces) {
      fonts.add(new FontFace(family, source, { style, weight, unicodeRange }));
    }
  } else if (message.kind === 'art') {
    art.content = message.content;
    art.images = message.images;
    await loadFonts(fonts, art.fonts, art.content);
  } else {
    const pixels = easel(art, message.order);
    const reply: Reply = { id: message.id, pixels };
    self.postMessage(reply, { transfer: [pixels.data.buffer] });
  }
}

// One after the other, so nothing is drawn before its fonts are there
let before = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<Message>) => {
  before = before
    .then(() => handle(data))
    .catch((error) => {
      console.warn('Drawing on the page instead', error);
      const reply: Reply = { id: -1, pixels: null };
      self.postMessage(reply);
    });
};

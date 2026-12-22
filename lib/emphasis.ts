export type Segment = { text: string; emphasis: boolean };

/** Splits "plain *emphasised* plain" into segments. A lone asterisk is kept as typed. */
export function parseEmphasis(value: string): Segment[] {
  const parts = value.split(/\*([^*]+)\*/);
  return parts
    .map((text, i) => ({ text, emphasis: i % 2 === 1 }))
    .filter((segment) => segment.text.length > 0);
}

export const stripEmphasis = (value: string) =>
  parseEmphasis(value)
    .map((segment) => segment.text)
    .join('');

/** The same segments as single words, for animating or wrapping them one by one. */
export function emphasisWords(value: string): Segment[] {
  const words: Segment[] = [];
  let glue = false; // the previous segment ended without a space, so the next word joins it
  for (const { text, emphasis } of parseEmphasis(value)) {
    const pieces = text.split(/\s+/);
    pieces.forEach((piece, i) => {
      if (!piece) return;
      const joins = i === 0 && glue && !/^\s/.test(text);
      if (joins && words.length && words[words.length - 1].emphasis === emphasis) {
        words[words.length - 1].text += piece;
      } else if (joins && words.length && /^[.,!?;:…)]+$/.test(piece)) {
        words[words.length - 1].text += piece;
      } else {
        words.push({ text: piece, emphasis });
      }
    });
    glue = !/\s$/.test(text);
  }
  return words;
}

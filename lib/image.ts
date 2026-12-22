const maxWidth = 1920;
const maxRatio = 1.5;

/**
 * Gets a picture ready for uploading: scales big ones down and saves them as WebP.
 * Cards only show the top of a picture, so very tall screenshots are cut there.
 */
export async function prepareImage(file: File): Promise<Blob> {
  // Drawing a GIF would keep only its first frame
  if (file.type === 'image/gif') return file;

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(Math.min(bitmap.height, bitmap.width * maxRatio) * scale);
  const untouched = scale === 1 && bitmap.height <= bitmap.width * maxRatio;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return file;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, bitmap.width * scale, bitmap.height * scale);
  bitmap.close();

  const save = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  let small = await save('image/webp', 0.86);
  // Safari can't write WebP and returns a PNG instead
  if (small?.type !== 'image/webp') small = await save('image/jpeg', 0.88);

  if (!small || (untouched && file.size <= small.size)) return file;
  return small;
}

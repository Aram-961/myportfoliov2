import { createHash } from 'node:crypto';

import type { UploadResult } from '@/lib/admin-api';
import { isSameOrigin, isSignedIn } from '@/lib/auth';
import { getStore, mediaTypes } from '@/lib/content/store';
import { reply } from '@/lib/http';

// Vercel accepts request bodies up to 4.5 MB. The dashboard shrinks large
// images before sending them, so this is only a backstop.
const maxBytes = 4 * 1024 * 1024;

const answer = (result: UploadResult, status = 200) => reply(result, status);
const fail = (status: number, error: string) => answer({ ok: false, error }, status);

/** Reads the type from the file itself; names and headers can be wrong. SVG is left out because it can carry scripts. */
function imageType(file: Buffer) {
  const text = (start: number, end: number) => file.toString('latin1', start, end);
  if (file.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff) return 'jpg';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return 'webp';
  if (text(4, 8) === 'ftyp' && ['avif', 'avis'].includes(text(8, 12))) return 'avif';
  if (text(0, 6) === 'GIF89a' || text(0, 6) === 'GIF87a') return 'gif';
  return null;
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, 'This upload came from another site.');
  if (!(await isSignedIn())) return fail(401, 'You’re signed out. Sign in again to upload.');

  const store = await getStore();
  if (!store) return fail(503, 'Image storage isn’t connected yet.');
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) {
    return fail(413, 'This image is over 4 MB. Try a smaller one.');
  }

  const file = Buffer.from(await request.arrayBuffer());
  if (file.length > maxBytes) return fail(413, 'This image is over 4 MB. Try a smaller one.');
  const type = imageType(file);
  if (!type) return fail(415, 'Use a PNG, JPG, WebP, AVIF or GIF image.');

  const name = `${createHash('sha256').update(file).digest('hex').slice(0, 24)}.${type}`;
  try {
    await store.putMedia(name, file, mediaTypes[type]);
  } catch (error) {
    console.error('Image upload failed', error);
    return fail(502, 'The image couldn’t be saved. Try again.');
  }
  return answer({ ok: true, path: `/media/${name}` });
}

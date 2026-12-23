import type { WebsiteResult } from '@/lib/admin-api';
import { isSameOrigin, isSignedIn } from '@/lib/auth';
import { saveMedia } from '@/lib/content/media';
import { isWebUrl } from '@/lib/content/schema';
import { getStore } from '@/lib/content/store';
import { readJson, reply } from '@/lib/http';
import { WebsiteError, lookAt } from '@/lib/website/look';

// Starting a browser and opening a slow website can take most of this
export const maxDuration = 60;

const answer = (result: WebsiteResult, status = 200) => reply(result, status);
const fail = (status: number, error: string) => answer({ ok: false, error }, status);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, 'This request came from another site.');
  if (!(await isSignedIn())) return fail(401, 'You’re signed out. Sign in again to get a screenshot.');

  const store = await getStore();
  if (!store) return fail(503, 'Image storage isn’t connected yet.');
  const { url } = await readJson(request);
  if (typeof url !== 'string' || !isWebUrl(url)) return fail(400, 'Use a full link, like https://example.com.');

  try {
    const { picture, tools } = await lookAt(url);
    return answer({ ok: true, image: await saveMedia(store, picture, 'webp'), tools });
  } catch (error) {
    if (error instanceof WebsiteError) return fail(422, error.message);
    console.error('Looking at a website failed', error);
    return fail(502, 'The screenshot didn’t work. Try again, or add one yourself.');
  }
}

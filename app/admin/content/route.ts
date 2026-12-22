import { revalidatePath } from 'next/cache';

import type { PublishResult } from '@/lib/admin-api';
import { isSameOrigin, isSignedIn } from '@/lib/auth';
import { validateContent } from '@/lib/content/schema';
import { ContentConflictError, getStore } from '@/lib/content/store';
import { readJson, reply } from '@/lib/http';

const answer = (result: PublishResult, status = 200) => reply(result, status);

/** Publishes: saves the content and refreshes the public page. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return answer({ ok: false, reason: 'failed' }, 403);
  if (!(await isSignedIn())) return answer({ ok: false, reason: 'signed-out' }, 401);

  const body = await readJson(request);
  const result = validateContent(body.content);
  if (!result.ok) return answer({ ok: false, reason: 'invalid', errors: result.errors }, 422);

  const store = await getStore();
  if (!store) return answer({ ok: false, reason: 'no-storage' }, 503);

  const baseVersion = typeof body.baseVersion === 'string' ? body.baseVersion : null;
  try {
    const saved = await store.write(result.content, body.overwrite === true ? undefined : baseVersion);
    revalidatePath('/');
    return answer({ ok: true, version: saved.version, savedAt: saved.savedAt, content: result.content });
  } catch (error) {
    if (error instanceof ContentConflictError) return answer({ ok: false, reason: 'conflict' }, 409);
    console.error('Publishing failed', error);
    return answer({ ok: false, reason: 'failed' }, 502);
  }
}

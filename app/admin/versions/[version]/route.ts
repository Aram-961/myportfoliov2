import type { VersionResult } from '@/lib/admin-api';
import { isSignedIn } from '@/lib/auth';
import { toContent } from '@/lib/content/get';
import { getStore } from '@/lib/content/store';
import { reply } from '@/lib/http';

export const dynamic = 'force-dynamic';

const answer = (result: VersionResult, status = 200) => reply(result, status);

/** The content of one published version. */
export async function GET(_: Request, { params }: { params: Promise<{ version: string }> }) {
  if (!(await isSignedIn())) return answer({ ok: false, reason: 'signed-out' }, 401);
  const { version } = await params;
  const store = await getStore();
  if (!store) return answer({ ok: false, reason: 'no-storage' }, 503);
  try {
    const saved = await store.readVersion(version);
    return saved ? answer({ ok: true, content: toContent(saved) }) : answer({ ok: false, reason: 'failed' }, 404);
  } catch (error) {
    console.error('Reading an earlier version failed', error);
    return answer({ ok: false, reason: 'failed' }, 502);
  }
}

import type { HistoryResult } from '@/lib/admin-api';
import { isSignedIn } from '@/lib/auth';
import { getStore } from '@/lib/content/store';
import { reply } from '@/lib/http';

export const dynamic = 'force-dynamic';

const answer = (result: HistoryResult, status = 200) => reply(result, status);

/** Lists the published versions, newest first. */
export async function GET() {
  if (!(await isSignedIn())) return answer({ ok: false, reason: 'signed-out' }, 401);
  const store = await getStore();
  if (!store) return answer({ ok: false, reason: 'no-storage' }, 503);
  try {
    return answer({ ok: true, versions: await store.listVersions() });
  } catch (error) {
    console.error('Reading the versions failed', error);
    return answer({ ok: false, reason: 'failed' }, 502);
  }
}

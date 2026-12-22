import type { SignInResult } from '@/lib/admin-api';
import {
  checkPassword,
  endSession,
  isSameOrigin,
  lockedForMinutes,
  recordAttempt,
  startSession,
} from '@/lib/auth';
import { readJson, reply } from '@/lib/http';

const answer = (result: SignInResult, status = 200) => reply(result, status);

/** Signs in */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return answer({ ok: false, error: 'This request came from another site.' }, 403);
  const { password } = await readJson(request);

  // Nothing is awaited from here until the attempt is counted, so many
  // guesses sent at once can't slip past the limit.
  const minutes = lockedForMinutes(request);
  if (minutes) {
    const error = `Too many attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
    return answer({ ok: false, error }, 429);
  }
  const ok = checkPassword(password);
  recordAttempt(request, ok);
  if (!ok) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return answer({ ok: false, error: 'That password isn’t right.' }, 401);
  }
  await startSession();
  return answer({ ok: true });
}

/** Signs out */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return answer({ ok: false, error: 'This request came from another site.' }, 403);
  await endSession();
  return answer({ ok: true });
}

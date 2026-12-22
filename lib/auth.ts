import 'server-only';

import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

// One password, kept in the ADMIN_PASSWORD environment variable. The session
// cookie is signed with a key made from it, so changing the password signs
// every device out.

export const MIN_PASSWORD_LENGTH = 12;

const onVercel = Boolean(process.env.VERCEL);
const cookieName = onVercel ? '__Host-portfolio-admin' : 'portfolio-admin';
const sessionSeconds = 60 * 60 * 24 * 14;

const password = () => process.env.ADMIN_PASSWORD ?? '';

export const isPasswordSet = () => password().length >= MIN_PASSWORD_LENGTH;

let cachedKey: { password: string; key: Buffer } | null = null;
function signingKey() {
  if (cachedKey?.password !== password()) {
    cachedKey = { password: password(), key: scryptSync(password(), 'portfolio-admin-session', 32) };
  }
  return cachedKey!.key;
}

const sign = (payload: string) => createHmac('sha256', signingKey()).update(payload).digest('base64url');

// Hashing first gives both sides the same length, so the comparison time says nothing about the password.
const sameText = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export function checkPassword(attempt: unknown) {
  return isPasswordSet() && typeof attempt === 'string' && sameText(attempt, password());
}

export async function startSession() {
  const payload = `${Date.now() + sessionSeconds * 1000}.${randomBytes(9).toString('base64url')}`;
  const jar = await cookies();
  jar.set(cookieName, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: sessionSeconds,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.set(cookieName, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
}

export async function isSignedIn() {
  if (!isPasswordSet()) return false;
  const jar = await cookies();
  const [expires, nonce, signature, extra] = (jar.get(cookieName)?.value ?? '').split('.');
  if (!expires || !nonce || !signature || extra !== undefined) return false;
  return sameText(signature, sign(`${expires}.${nonce}`)) && Number(expires) > Date.now();
}

// The functions below read the request they are given instead of calling
// Next.js's headers(), which has to be awaited. The sign-in route counts on that.

/** Whether a request that changes something was sent by this site itself. */
export function isSameOrigin({ headers }: Request) {
  const origin = headers.get('origin');
  const host = headers.get('x-forwarded-host') ?? headers.get('host');
  try {
    return Boolean(origin && host && new URL(origin).host === host);
  } catch {
    return false;
  }
}

// Slows down password guessing. Each server instance keeps its own count, which is
// enough next to the minimum password length.
const windowMs = 15 * 60 * 1000;
const maxAttempts = 8;
const attempts = new Map<string, { count: number; resetAt: number }>();

function clientKey({ headers }: Request) {
  return headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
}

/** Minutes left until this visitor may try again, or 0. */
export function lockedForMinutes(request: Request) {
  const entry = attempts.get(clientKey(request));
  if (!entry || entry.resetAt < Date.now() || entry.count < maxAttempts) return 0;
  return Math.max(1, Math.ceil((entry.resetAt - Date.now()) / 60_000));
}

export function recordAttempt(request: Request, success: boolean) {
  const key = clientKey(request);
  if (success) {
    attempts.delete(key);
    return;
  }
  const now = Date.now();
  if (attempts.size > 5000) attempts.clear();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) attempts.set(key, { count: 1, resetAt: now + windowMs });
  else entry.count += 1;
}

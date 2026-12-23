import type { ContentErrors, SiteContent } from '@/lib/content/schema';
import type { VersionSummary } from '@/lib/content/store/types';

// What the dashboard asks of the server, and the answers it can get.
// The other half is in the route.ts files under app/admin.

export type SignInResult = { ok: true } | { ok: false; error: string };
export type UploadResult = { ok: true; path: string } | { ok: false; error: string };
export type WebsiteResult = { ok: true; image: string; tools: string[] } | { ok: false; error: string };

type Refused = { ok: false; reason: 'signed-out' | 'no-storage' | 'failed' };
export type HistoryResult = { ok: true; versions: VersionSummary[] } | Refused;
export type VersionResult = { ok: true; content: SiteContent } | Refused;
export type PublishResult =
  | { ok: true; version: string; savedAt: string; content: SiteContent }
  | { ok: false; reason: 'conflict' }
  | { ok: false; reason: 'invalid'; errors: ContentErrors }
  | Refused;

async function ask<Answer>(path: string, init?: RequestInit): Promise<Answer> {
  const response = await fetch(path, { cache: 'no-store', ...init });
  return (await response.json()) as Answer;
}

const post = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const failed = (): Refused => ({ ok: false, reason: 'failed' });

export const signIn = (password: string) =>
  ask<SignInResult>('/admin/session', post({ password })).catch(
    (): SignInResult => ({ ok: false, error: 'Signing in didn’t work. Check your connection and try again.' })
  );

/** Whether it worked */
export const signOut = () =>
  fetch('/admin/session', { method: 'DELETE' }).then(
    (response) => response.ok,
    () => false
  );

/**
 * Puts the content on the site. `baseVersion` is the version being edited;
 * pass `overwrite` to publish even if a newer one exists.
 */
export const publish = (content: SiteContent, baseVersion: string | null, overwrite = false) =>
  ask<PublishResult>('/admin/content', post({ content, baseVersion, overwrite })).catch(
    (): PublishResult => failed()
  );

export const getHistory = () =>
  ask<HistoryResult>('/admin/versions').catch((): HistoryResult => failed());

export const getVersion = (version: string) =>
  ask<VersionResult>(`/admin/versions/${encodeURIComponent(version)}`).catch((): VersionResult => failed());

/** Takes a screenshot of a website and finds out which tools it's built with. */
export const lookAtWebsite = (url: string) =>
  ask<WebsiteResult>('/admin/website', post({ url })).catch(
    (): WebsiteResult => ({
      ok: false,
      error: 'The screenshot didn’t work. Check your connection and try again.',
    })
  );

export const uploadImage = (image: Blob) =>
  ask<UploadResult>('/admin/upload', { method: 'POST', body: image }).catch(
    (): UploadResult => ({
      ok: false,
      error: 'The image couldn’t be uploaded. Check your connection and try again.',
    })
  );

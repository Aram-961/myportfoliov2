import 'server-only';

import type { ContentStore } from './types';

export * from './types';

/**
 * Where published content is kept.
 * - On Vercel: the connected Blob store, or null while none is connected (the site
 *   then shows the starting content and the dashboard explains what to do).
 * - Anywhere else: files in .data/. Set CONTENT_STORE=blob to use the Blob store instead.
 */
export async function getStore(): Promise<ContentStore | null> {
  const onVercel = Boolean(process.env.VERCEL);
  const hasBlob = Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

  if (onVercel || process.env.CONTENT_STORE === 'blob') {
    return hasBlob ? (await import('./blob')).blobStore : null;
  }
  return (await import('./file')).fileStore;
}

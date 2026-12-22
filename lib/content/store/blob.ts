import { BlobNotFoundError, BlobPreconditionFailedError, del, get, list, put } from '@vercel/blob';

import {
  ContentConflictError,
  HISTORY_LIMIT,
  newVersion,
  parseSaved,
  versionDate,
  versionPattern,
  type ContentStore,
  type SavedContent,
} from './types';

// Used on Vercel. The store is private: content and images are only reachable
// through this site.
//
// Preview deployments write to their own folder and fall back to the live
// content for reading, so publishing from a preview can't change the live site.
//
// The library stays at exactly 3.0.0 for now. From 3.0.1 on it uses the built-in
// fetch, whose answers Next.js keeps between builds, so a new deployment could
// show content from before the last publish.
const isLive = process.env.VERCEL_ENV !== 'preview';
const folder = isLive ? 'live' : 'preview';
const currentPath = (from: string) => `${from}/current.json`;
const historyPath = (version: string) => `${folder}/history/${version}.json`;
const mediaPath = (name: string) => `media/${name}`;

type Stored = { saved: SavedContent; etag: string };

/** The library keeps retrying for many minutes when the store is down. This gives up sooner. */
async function within<T>(seconds: number, run: (abortSignal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`The Blob store didn't answer within ${seconds} seconds.`));
      controller.abort();
    }, seconds * 1000);
  });
  try {
    return await Promise.race([run(controller.signal), tooLate]);
  } finally {
    clearTimeout(timer);
  }
}

const isConflict = (error: unknown) =>
  error instanceof BlobPreconditionFailedError ||
  (error instanceof Error && /already exists/i.test(error.message));

async function readJson(pathname: string): Promise<Stored | null> {
  try {
    return await within(10, async (abortSignal) => {
      const file = await get(pathname, { access: 'private', useCache: false, abortSignal });
      if (!file || file.statusCode !== 200) return null;
      // Compressed answers carry a weak ETag (W/"…"), and writing only accepts the strong form.
      const etag = file.blob.etag.replace(/^W\//, '');
      return { saved: parseSaved(await new Response(file.stream).text()), etag };
    });
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  }
}

async function historyBlobs() {
  const { blobs } = await within(10, (abortSignal) =>
    list({ prefix: `${folder}/history/`, limit: 1000, abortSignal })
  );
  return blobs
    .map((blob) => ({ pathname: blob.pathname, version: blob.pathname.replace(/^.*\/|\.json$/g, '') }))
    .filter((blob) => versionPattern.test(blob.version))
    .sort((a, b) => (a.version < b.version ? 1 : -1));
}

export const blobStore: ContentStore = {
  kind: 'blob',

  async readCurrent() {
    const own = await readJson(currentPath(folder));
    if (own || isLive) return own?.saved ?? null;
    return (await readJson(currentPath('live')))?.saved ?? null;
  },

  async write(content, expected) {
    const own = await readJson(currentPath(folder));
    const current = own?.saved ?? (await blobStore.readCurrent());
    if (expected !== undefined && (current?.version ?? null) !== expected) {
      throw new ContentConflictError();
    }

    const version = newVersion();
    const saved = { version, savedAt: versionDate(version), content };
    const body = JSON.stringify(saved);
    const options = { access: 'private', contentType: 'application/json', cacheControlMaxAge: 60 } as const;

    await within(10, (abortSignal) => put(historyPath(version), body, { ...options, abortSignal }));
    try {
      // The ETag makes this a compare-and-swap, so two people can't silently overwrite each other.
      await within(10, (abortSignal) =>
        put(currentPath(folder), body, {
          ...options,
          abortSignal,
          allowOverwrite: Boolean(own) || expected === undefined,
          ...(own && expected !== undefined ? { ifMatch: own.etag } : {}),
        })
      );
    } catch (error) {
      await within(5, (abortSignal) => del(historyPath(version), { abortSignal })).catch(() => {});
      if (isConflict(error)) throw new ContentConflictError();
      throw error;
    }

    // Tidying up old versions must never fail a publish that already went through.
    try {
      const old = (await historyBlobs()).slice(HISTORY_LIMIT).map((blob) => blob.pathname);
      if (old.length) await within(5, (abortSignal) => del(old, { abortSignal }));
    } catch (error) {
      console.error('Could not remove old versions', error);
    }
    return saved;
  },

  async listVersions() {
    return (await historyBlobs()).map(({ version }) => ({ version, savedAt: versionDate(version) }));
  },

  async readVersion(version) {
    if (!versionPattern.test(version)) return null;
    return (await readJson(historyPath(version)))?.saved ?? null;
  },

  async putMedia(name, body, contentType) {
    // Names are content hashes, so writing the same image twice is harmless.
    await within(30, (abortSignal) =>
      put(mediaPath(name), body, { access: 'private', contentType, allowOverwrite: true, abortSignal })
    );
  },

  async getMedia(name) {
    const read = async (useCache: boolean) => {
      try {
        const file = await within(10, (abortSignal) =>
          get(mediaPath(name), { access: 'private', useCache, abortSignal })
        );
        if (!file || file.statusCode !== 200) return null;
        return { contentType: file.blob.contentType, body: file.stream };
      } catch (error) {
        if (error instanceof BlobNotFoundError) return null;
        throw error;
      }
    };
    // The cache can remember for a while that a file was missing, so ask the store itself before giving up.
    return (await read(true)) ?? (await read(false));
  },
};

import 'server-only';

import { createHash } from 'node:crypto';

import { mediaTypes, type ContentStore } from './store';

/** Saves a picture and returns its path. The name comes from what's in it, so the same picture is only kept once. */
export async function saveMedia(store: ContentStore, file: Buffer, type: string) {
  const name = `${createHash('sha256').update(file).digest('hex').slice(0, 24)}.${type}`;
  await store.putMedia(name, file, mediaTypes[type]);
  return `/media/${name}`;
}

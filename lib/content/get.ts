import 'server-only';

import { cache } from 'react';

import { defaultContent } from '@/data';
import { withDefaults } from './defaults';
import { validateContent, type SiteContent } from './schema';
import { getStore, type SavedContent } from './store';

export type PublishedContent = {
  content: SiteContent;
  /** null until something has been published from the dashboard */
  version: string | null;
  savedAt: string | null;
};

export function toContent(saved: SavedContent): SiteContent {
  const result = validateContent(withDefaults(saved.content));
  if (!result.ok) {
    throw new Error(`Saved content ${saved.version} is not valid: ${JSON.stringify(result.errors)}`);
  }
  return result.content;
}

async function readWithRetry(read: () => Promise<SavedContent | null>) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await read();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    }
  }
}

/**
 * The content the site shows. If the store can't be read this throws on purpose:
 * Next.js then keeps serving the last good page instead of the old starting content.
 */
export const getPublished = cache(async (): Promise<PublishedContent> => {
  const store = await getStore();
  const saved = store && (await readWithRetry(() => store.readCurrent()));
  if (!saved) return { content: defaultContent, version: null, savedAt: null };
  return { content: toContent(saved), version: saved.version, savedAt: saved.savedAt };
});

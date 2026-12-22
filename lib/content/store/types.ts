import type { SiteContent } from '../schema';

export type SavedContent = { version: string; savedAt: string; content: unknown };
export type VersionSummary = { version: string; savedAt: string };
export type MediaFile = { contentType: string; body: ReadableStream<Uint8Array> | Uint8Array };

/** Someone (another tab or device) published since this copy was loaded. */
export class ContentConflictError extends Error {
  constructor() {
    super('The content changed since it was loaded.');
    this.name = 'ContentConflictError';
  }
}

export interface ContentStore {
  kind: 'blob' | 'file';
  readCurrent(): Promise<SavedContent | null>;
  /**
   * Saves a new version and makes it the live one.
   * `expected` is the version the edit started from (null when nothing was saved yet);
   * leave it undefined to overwrite whatever is there.
   */
  write(content: SiteContent, expected?: string | null): Promise<SavedContent>;
  listVersions(): Promise<VersionSummary[]>;
  readVersion(version: string): Promise<SavedContent | null>;
  putMedia(name: string, body: Buffer, contentType: string): Promise<void>;
  getMedia(name: string): Promise<MediaFile | null>;
}

export const HISTORY_LIMIT = 40;

// Version ids are UTC timestamps plus a short random tail, so they sort by age.
export const versionPattern = /^\d{8}T\d{9}Z-[a-f0-9]{6}$/;

export function newVersion(now = new Date()) {
  const stamp = now.toISOString().replace(/[-:.]/g, '');
  const tail = Array.from(crypto.getRandomValues(new Uint8Array(3)), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  return `${stamp}-${tail}`;
}

export function versionDate(version: string) {
  const m = version.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z/);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}.${m[7]}Z` : new Date(0).toISOString();
}

export function parseSaved(json: string): SavedContent {
  const data = JSON.parse(json) as SavedContent;
  if (!data || typeof data.version !== 'string' || !data.content) {
    throw new Error('Saved content is not readable.');
  }
  return data;
}

export const mediaTypes: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
};

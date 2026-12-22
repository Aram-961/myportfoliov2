import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  ContentConflictError,
  HISTORY_LIMIT,
  mediaTypes,
  newVersion,
  parseSaved,
  versionDate,
  versionPattern,
  type ContentStore,
} from './types';

// Used on your own computer. Everything goes into .data/, which Git ignores,
// so trying things out locally never touches the live site.
const root = path.join(process.cwd(), '.data');
const currentFile = path.join(root, 'current.json');
const historyDir = path.join(root, 'history');
const mediaDir = path.join(root, 'media');

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT';

async function readOrNull(file: string) {
  try {
    return await readFile(file);
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

async function writeAtomic(file: string, body: string | Buffer) {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${newVersion()}.tmp`;
  await writeFile(temp, body);
  await rename(temp, file);
}

async function historyNames() {
  try {
    return (await readdir(historyDir))
      .map((name) => name.replace(/\.json$/, ''))
      .filter((name) => versionPattern.test(name))
      .sort()
      .reverse();
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
}

export const fileStore: ContentStore = {
  kind: 'file',

  async readCurrent() {
    const body = await readOrNull(currentFile);
    return body ? parseSaved(body.toString('utf8')) : null;
  },

  async write(content, expected) {
    const current = await fileStore.readCurrent();
    if (expected !== undefined && (current?.version ?? null) !== expected) {
      throw new ContentConflictError();
    }
    const version = newVersion();
    const saved = { version, savedAt: versionDate(version), content };
    const body = JSON.stringify(saved, null, 2);
    await writeAtomic(path.join(historyDir, `${version}.json`), body);
    await writeAtomic(currentFile, body);

    const old = (await historyNames()).slice(HISTORY_LIMIT);
    await Promise.all(old.map((name) => unlink(path.join(historyDir, `${name}.json`)).catch(() => {})));
    return saved;
  },

  async listVersions() {
    return (await historyNames()).map((version) => ({ version, savedAt: versionDate(version) }));
  },

  async readVersion(version) {
    if (!versionPattern.test(version)) return null;
    const body = await readOrNull(path.join(historyDir, `${version}.json`));
    return body ? parseSaved(body.toString('utf8')) : null;
  },

  async putMedia(name, body) {
    await writeAtomic(path.join(mediaDir, name), body);
  },

  async getMedia(name) {
    const body = await readOrNull(path.join(mediaDir, name));
    if (!body) return null;
    const contentType = mediaTypes[name.split('.').pop() ?? ''] ?? 'application/octet-stream';
    return { contentType, body: new Uint8Array(body) };
  },
};

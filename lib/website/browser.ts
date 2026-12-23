import 'server-only';

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Readable, Writable } from 'node:stream';

// Starts a browser without a window and steers it through a pipe, with commands of
// the Chrome DevTools Protocol: https://chromedevtools.github.io/devtools-protocol
// Puppeteer does the same, but brings dozens of packages for the few commands used here.

/** Where Chrome and Edge usually are. On Vercel there's neither, so a package brings one along. */
const installed = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

let unpacking: Promise<string> | undefined;

async function findBrowser() {
  if (process.env.VERCEL) {
    const { default: chromium } = await import('@sparticuz/chromium');
    // Two screenshots at once have to wait for the same file
    unpacking ??= chromium.executablePath().finally(() => (unpacking = undefined));
    // These two would let the website read answers from other addresses
    const unsafe = ['--disable-web-security', '--allow-running-insecure-content'];
    return {
      file: await unpacking,
      // Vercel has no graphics card. Without the last one, a page with a moving slider can take half a minute
      // to draw. 3D scenes show up either way.
      flags: [...chromium.args.filter((flag) => !unsafe.includes(flag)), '--disable-gpu-compositing'],
    };
  }
  const file = installed.find((candidate) => existsSync(candidate));
  if (!file) throw new Error('Neither Chrome nor Edge was found on this computer.');
  // Without a window, 3D pages only show up with the second one
  return { file, flags: ['--headless', '--enable-unsafe-swiftshader', '--no-first-run'] };
}

// Websites have no business on this machine or in its network
const privateAddresses = [
  'localhost',
  '*.localhost',
  '0.*',
  '10.*',
  '127.*',
  '169.254.*',
  '192.168.*',
  ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*`),
  '*:*:*', // IPv6 written as a number
];

/** Only what a browser needs to start. The password and the storage key stay out of its reach. */
const environment = () =>
  Object.fromEntries(
    ['PATH', 'HOME', 'LANG', 'LD_LIBRARY_PATH', 'FONTCONFIG_PATH', 'SystemRoot', 'TEMP', 'TMP', 'LOCALAPPDATA', 'ProgramFiles']
      .filter((name) => process.env[name])
      .map((name) => [name, process.env[name]])
  ) as NodeJS.ProcessEnv;

type Values = Record<string, unknown>;
type Message = { id?: number; sessionId?: string; method?: string; params?: Values; result?: Values; error?: { message: string } };

export type Page = {
  send: <Result = Values>(method: string, params?: Values) => Promise<Result>;
  on: <Event = Values>(method: string, handler: (event: Event) => void) => void;
};

/** Opens an empty page. Always call `close` when done, or the browser keeps running. */
export async function openPage(): Promise<{ page: Page; close: () => Promise<void> }> {
  const { file, flags } = await findBrowser();
  const profile = await mkdtemp(path.join(tmpdir(), 'website-'));
  const browser = spawn(
    /* turbopackIgnore: true */ file,
    [
      ...flags,
      '--hide-scrollbars',
      '--mute-audio',
      `--user-data-dir=${profile}`,
      `--host-resolver-rules=${privateAddresses.map((address) => `MAP ${address} ~NOTFOUND`).join(', ')}`,
      '--remote-debugging-pipe',
      'about:blank',
    ],
    { env: environment(), stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true }
  );
  const [toBrowser, fromBrowser] = [browser.stdio[3] as Writable, browser.stdio[4] as Readable];

  let lastId = 0;
  const waiting = new Map<number, { resolve: (result: never) => void; reject: (error: Error) => void }>();
  const handlers = new Map<string, ((event: never) => void)[]>();
  const gone = new Promise<void>((resolve) => {
    const end = (error?: Error) => {
      for (const { reject } of waiting.values()) reject(error ?? new Error('The browser closed.'));
      waiting.clear();
      resolve();
    };
    browser.once('exit', () => end());
    browser.once('error', end);
    toBrowser.on('error', () => {}); // it closed in the middle of a command; "exit" follows
  });

  // Messages end with a zero character and can arrive in pieces
  let pieces: string[] = [];
  fromBrowser.setEncoding('utf8').on('data', (piece: string) => {
    pieces.push(piece);
    if (!piece.includes('\0')) return;
    const messages = pieces.join('').split('\0');
    pieces = [messages.pop() ?? ''];
    for (const text of messages) {
      const { id, method, params, result, error } = JSON.parse(text) as Message;
      if (method) for (const handler of handlers.get(method) ?? []) handler(params as never);
      const command = id === undefined ? undefined : waiting.get(id);
      if (!command) continue;
      waiting.delete(id!);
      if (error) command.reject(new Error(error.message));
      else command.resolve(result as never);
    }
  });

  const command = <Result>(method: string, params: Values = {}, sessionId?: string) =>
    new Promise<Result>((resolve, reject) => {
      if (browser.exitCode !== null) return reject(new Error('The browser closed.'));
      waiting.set(++lastId, { resolve, reject });
      toBrowser.write(`${JSON.stringify({ id: lastId, method, params, sessionId })}\0`);
    });

  const close = async () => {
    const wait = (ms: number) => Promise.race([gone, new Promise((resolve) => setTimeout(resolve, ms))]);
    void command('Browser.close').catch(() => {});
    await wait(1500);
    if (browser.exitCode === null) browser.kill('SIGKILL');
    await wait(1500);
    // Windows lets go of the files a moment later
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  };

  try {
    const { targetId } = await command<{ targetId: string }>('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await command<{ sessionId: string }>('Target.attachToTarget', { targetId, flatten: true });
    return {
      page: {
        send: (method, params) => command(method, params, sessionId),
        on: (method, handler) => void handlers.set(method, [...(handlers.get(method) ?? []), handler]),
      },
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
}

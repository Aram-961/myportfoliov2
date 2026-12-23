import 'server-only';

import { lookup } from 'node:dns/promises';
import { BlockList, isIPv6 } from 'node:net';

import { openPage, type Page } from './browser';
import { findTools } from './tools';

/** Something the person at the dashboard can act on */
export class WebsiteError extends Error {}

// Shaped like the picture on a card, and wide enough for the desktop version
const size = { width: 1360, height: 960 };

const reserved = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]] as const) {
  reserved.addSubnet(net, bits);
}
for (const [net, bits] of [['::', 127], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as const) {
  reserved.addSubnet(net, bits, 'ipv6');
}

/** Makes sure a link leads to the open internet and not into the network this runs in. */
async function checkIsPublic(hostname: string) {
  const found = await lookup(hostname.replace(/^\[|\]$/g, ''), { all: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOTFOUND') return [];
    throw error;
  });
  if (!found.length) throw new WebsiteError('There’s no website at this address. Check the link.');
  if (found.some(({ address }) => reserved.check(address, isIPv6(address) ? 'ipv6' : 'ipv4'))) {
    throw new WebsiteError('Use a link that everyone can open.');
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(ready: () => boolean, ms: number) {
  for (const end = Date.now() + ms; !ready() && Date.now() < end; ) await sleep(100);
}

// These two run inside the website

/** Waits while something large moves or fades, like a slide that's just changing. Gives up after 3 seconds. */
const holdStill = `(async () => {
  const visible = (from, length, end) => Math.max(0, Math.min(end, from + length) - Math.max(0, from));
  const large = () => [...document.querySelectorAll('body *')].flatMap((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    const area = visible(x, width, innerWidth) * visible(y, height, innerHeight);
    if (area < innerWidth * innerHeight / 4) return [];
    return [Math.round(x), Math.round(y), Number(getComputedStyle(element).opacity).toFixed(2)];
  }).join();
  let before = '';
  for (let i = 0; i < 15; i++) {
    const now = large();
    if (now === before) return;
    before = now;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
})()`;

const readPage = `(() => {
  const names = new Set(Object.getOwnPropertyNames(window));
  for (const element of [...document.querySelectorAll('*')].slice(0, 400)) {
    for (const name of Object.getOwnPropertyNames(element)) names.add(name);
  }
  return {
    names: [...names].join(' '),
    html: document.documentElement.outerHTML,
    styles: [...document.querySelectorAll('style')].map((style) => style.textContent).join('\\n'),
  };
})()`;

type Answer = { url: string; status: number; headers: Record<string, string> };

async function visit(page: Page, address: string) {
  let loaded = false;
  let lastRequest = Date.now();
  let main: Answer | undefined;
  const addresses = new Set<string>();
  const running = new Set<string>();
  const files = new Map<string, 'Script' | 'Stylesheet'>();

  page.on('Page.loadEventFired', () => (loaded = true));
  page.on<{ requestId: string; request: { url: string } }>('Network.requestWillBeSent', ({ requestId, request }) => {
    lastRequest = Date.now();
    running.add(requestId);
    addresses.add(request.url.slice(0, 300));
  });
  page.on<{ requestId: string; type: string; response: Answer }>('Network.responseReceived', ({ requestId, type, response }) => {
    if (type === 'Document') main ??= response;
    if (type === 'Script' || type === 'Stylesheet') files.set(requestId, type);
  });
  const finished = ({ requestId }: { requestId: string }) => void running.delete(requestId);
  page.on('Network.loadingFinished', finished);
  page.on('Network.loadingFailed', finished);
  page.on('Page.javascriptDialogOpening', () => void page.send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {}));

  await Promise.all([
    page.send('Page.enable'),
    page.send('Network.enable'),
    page.send('Emulation.setDeviceMetricsOverride', { ...size, deviceScaleFactor: 1, mobile: false }),
  ]);
  const { errorText } = await page.send<{ errorText?: string }>('Page.navigate', { url: address });
  if (errorText) throw new WebsiteError('This website couldn’t be opened. Check the link.');

  await until(() => loaded, 20_000);
  const status = main?.status ?? 0;
  if ([401, 403, 429, 503].includes(status)) {
    throw new WebsiteError('This website doesn’t let automatic visitors in. Add a screenshot yourself.');
  }
  if (status >= 400) throw new WebsiteError(`This link leads to an error page (${status}). Check it and try again.`);

  // Late content, then the animations many pages open with
  await until(() => running.size === 0 && Date.now() - lastRequest > 500, 6_000);
  await sleep(2_500);
  await page.send('Runtime.evaluate', { expression: holdStill, awaitPromise: true });

  const [{ data }, { result }, { cookies }, ...bodies] = await Promise.all([
    page.send<{ data: string }>('Page.captureScreenshot', { format: 'webp', quality: 86 }),
    page.send<{ result: { value: { names: string; html: string; styles: string } } }>('Runtime.evaluate', {
      expression: readPage,
      returnByValue: true,
    }),
    page.send<{ cookies: { name: string }[] }>('Network.getCookies'),
    ...Array.from(files, async ([requestId, type]) => {
      const none = { body: '' };
      const { body } = await page.send<{ body: string }>('Network.getResponseBody', { requestId }).catch(() => none);
      return { type, body };
    }),
  ]);
  const textOf = (type: string) => bodies.filter((file) => file.type === type).map((file) => file.body).join('\n');

  return {
    picture: Buffer.from(data, 'base64'),
    tools: findTools({
      ...result.value,
      loaded: Array.from(addresses).join('\n'),
      headers: Object.entries(main?.headers ?? {}).map(([name, value]) => `${name}: ${value}`).join('\n'),
      cookies: cookies.map(({ name }) => name).join('\n'),
      styles: `${result.value.styles}\n${textOf('Stylesheet')}`,
      scripts: textOf('Script'),
    }),
  };
}

/** Opens a website the way a visitor would, takes a picture of the top of it and works out what it's built with. */
export async function lookAt(address: string) {
  await checkIsPublic(new URL(address).hostname);
  const { page, close } = await openPage();
  let timer: NodeJS.Timeout | undefined;
  const tooSlow = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new WebsiteError('This website took too long to open. Try again, or add a screenshot yourself.')),
      40_000
    );
  });
  try {
    return await Promise.race([visit(page, address), tooSlow]);
  } finally {
    clearTimeout(timer);
    await close();
  }
}

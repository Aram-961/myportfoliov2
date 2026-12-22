import { mediaNamePattern } from '@/lib/content/schema';
import { getStore } from '@/lib/content/store';

const notFound = () =>
  new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

// Serves images uploaded in the dashboard. A name never changes its contents, so caches can keep it for good.
export async function GET(_: Request, { params }: { params: { name: string } }) {
  if (!mediaNamePattern.test(params.name)) return notFound();
  const store = await getStore();
  const file = await store?.getMedia(params.name);
  if (!file) return notFound();

  return new Response(file.body, {
    headers: {
      'Content-Type': file.contentType,
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}

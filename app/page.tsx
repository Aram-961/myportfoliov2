import type { Metadata } from 'next';

import Site from '@/components/Site';
import { getPublished } from '@/lib/content/get';

// The page is static. Publishing from the dashboard refreshes it right away;
// this is only a safety net in case that refresh gets lost.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getPublished();
  const title = content.seo.title || `${content.profile.name} · ${content.profile.role}`;
  const description = content.seo.description || content.hero.intro;
  return { title, description, openGraph: { title, description, type: 'website' } };
}

export default async function Home() {
  const { content } = await getPublished();
  return <Site content={content} />;
}

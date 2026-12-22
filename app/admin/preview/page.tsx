import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import PreviewPage from '@/components/admin/PreviewPage';
import { isSignedIn } from '@/lib/auth';
import { getPublished } from '@/lib/content/get';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Preview', robots: { index: false, follow: false } };

/** The site as it would look with the changes in the dashboard, which shows this in a frame. */
export default async function Preview() {
  if (!(await isSignedIn())) redirect('/admin');
  const { content } = await getPublished();
  return <PreviewPage initial={content} />;
}

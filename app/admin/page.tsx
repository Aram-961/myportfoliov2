import { Suspense } from 'react';
import type { Metadata } from 'next';

import Dashboard from '@/components/admin/Dashboard';
import Gate from '@/components/admin/Gate';
import LoginForm from '@/components/admin/LoginForm';
import { MIN_PASSWORD_LENGTH, isPasswordSet, isSignedIn } from '@/lib/auth';
import { getPublished } from '@/lib/content/get';
import { getStore } from '@/lib/content/store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Dashboard', robots: { index: false, follow: false } };

function Setup() {
  return (
    <Gate title='Set a password first'>
      <p className='mt-3 text-bone-muted'>
        The dashboard stays locked until this site has a password of at least {MIN_PASSWORD_LENGTH} characters.
      </p>
      <ol className='mt-6 list-decimal space-y-3 pl-5 text-[15px] marker:text-bone-dim'>
        <li>
          In Vercel, open the project and go to Settings, then Environment Variables. On your own computer, open
          the file <code className='font-mono text-[13px] text-accent'>.env.local</code> instead.
        </li>
        <li>
          Add <code className='font-mono text-[13px] text-accent'>ADMIN_PASSWORD</code> with the password you want.
        </li>
        <li>Redeploy, or restart the server on your computer, and reload this page.</li>
      </ol>
    </Gate>
  );
}

export default async function AdminPage() {
  if (!isPasswordSet()) return <Setup />;
  if (!(await isSignedIn())) {
    return (
      <Gate title='Sign in to edit your site'>
        <LoginForm />
      </Gate>
    );
  }

  const [published, store] = await Promise.all([getPublished(), getStore()]);
  return (
    <Suspense>
      <Dashboard
        published={published}
        hasStorage={store !== null}
        isPreviewDeployment={process.env.VERCEL_ENV === 'preview'}
      />
    </Suspense>
  );
}

import type { ReactNode } from 'react';

/** The small centred page used for signing in, first setup and errors. */
export default function Gate({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className='grid min-h-dvh place-items-center px-5 py-16'>
      <div className='w-full max-w-sm'>
        <h1 className='text-3xl font-semibold tracking-tight'>{title}</h1>
        {children}
        <p className='mt-10 border-t border-white/[0.08] pt-4 text-sm'>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- <Link> can show the page as it was before the last publish */}
          <a href='/' className='text-bone-muted transition hover:text-bone'>
            Back to the site
          </a>
        </p>
      </div>
    </main>
  );
}

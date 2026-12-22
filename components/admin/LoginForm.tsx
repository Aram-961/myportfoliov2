'use client';

import { useRef, useState, useSyncExternalStore, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

import { signIn } from '@/lib/admin-api';
import { cn } from '@/lib/utils';
import { inputStyle } from './fields';

const neverChanges = () => () => {};

export default function LoginForm() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  // False in the server's HTML and true once this script runs, so the button waits for it
  const ready = useSyncExternalStore(neverChanges, () => true, () => false);
  const [sending, setSending] = useState(false);
  const [opening, startOpening] = useTransition();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const busy = sending || opening;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setSending(true);
    setError('');
    const answer = await signIn(input.current?.value ?? '');
    setSending(false);
    if (answer.ok) {
      // The server now answers this same page with the dashboard
      startOpening(() => router.refresh());
    } else {
      setError(answer.error);
      input.current?.select();
    }
  };

  return (
    // "post" keeps the password out of the address bar if the form is ever sent without the script
    <form method='post' onSubmit={submit} className='mt-7'>
      {/* Gives password managers a name to save the password under */}
      <input type='text' name='username' autoComplete='username' defaultValue='admin' readOnly tabIndex={-1} aria-hidden className='hidden' />
      <label htmlFor='password' className='mb-1.5 block text-sm font-medium'>
        Password
      </label>
      <div className='relative'>
        <input
          ref={input}
          id='password'
          name='password'
          type={visible ? 'text' : 'password'}
          autoComplete='current-password'
          autoFocus
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'password-error' : undefined}
          className={cn(inputStyle, 'pr-12')}
        />
        <button
          type='button'
          onClick={() => setVisible((on) => !on)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className='absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-bone-muted transition hover:text-bone'
        >
          {visible ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
        </button>
      </div>
      {error && (
        <p id='password-error' role='alert' className='mt-2 text-sm text-danger'>
          {error}
        </p>
      )}
      <button
        type='submit'
        disabled={!ready || busy}
        className={cn(
          'mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 text-[15px] font-semibold text-ink transition hover:brightness-110',
          busy && 'opacity-60'
        )}
      >
        {busy && <Loader2 size={15} className='animate-spin' aria-hidden />}
        {busy ? 'Signing in' : 'Sign in'}
      </button>
    </form>
  );
}

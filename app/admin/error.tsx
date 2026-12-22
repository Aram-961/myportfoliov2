'use client';

import Gate from '@/components/admin/Gate';
import { quietButton } from '@/components/admin/fields';

export default function AdminError() {
  return (
    <Gate title='The dashboard couldn’t load'>
      <p className='mt-3 text-bone-muted'>
        The saved content couldn’t be read. Your site keeps showing its last good version, and unpublished changes
        are still in this browser.
      </p>
      <button type='button' onClick={() => window.location.reload()} className={`${quietButton} mt-6`}>
        Try again
      </button>
    </Gate>
  );
}

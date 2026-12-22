'use client';

import { useEffect } from 'react';

/** Tells the stylesheet that scripts are running (see "Entrances" in globals.css). */
export default function Ready() {
  useEffect(() => {
    document.documentElement.setAttribute('data-ready', '');
  }, []);
  return null;
}

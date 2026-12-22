import type { SiteContent } from './content/schema';

// Messages between the dashboard and the preview frame inside it.

/** A place on the page: a section's id ('top', 'work', …) and optionally one entry in it */
export type Place = { section: string; item?: string };

export type ToPreview = { type: 'preview:content'; content: SiteContent } | ({ type: 'preview:show' } & Place);
export type FromPreview = { type: 'preview:ready' } | ({ type: 'preview:select' } & Place);

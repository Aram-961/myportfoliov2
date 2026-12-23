'use client';

import { createContext, useContext } from 'react';

import type { ContentPath } from '@/lib/content/path';
import type { SiteContent } from '@/lib/content/schema';
import type { SectionId } from '@/lib/site';
import type { useWebsites } from './useWebsites';

export type PanelId = 'intro' | SectionId | 'settings' | 'history';

export type Notice = { text: string; action?: { label: string; run: () => void } };

type Editor = {
  draft: SiteContent;
  set: (path: ContentPath, value: unknown) => void;
  /** The message to show at a field, if it should show one yet */
  errorAt: (path: ContentPath) => string | undefined;
  /** Whether anything inside a list entry shows a message */
  hasErrorIn: (path: ContentPath) => boolean;
  /** Marks a field as visited, so its message may appear */
  touch: (path: ContentPath) => void;
  /** The list item that is unfolded */
  open: string | null;
  setOpen: (id: string | null) => void;
  notify: (notice: Notice) => void;
  /** Fills in projects from their links */
  websites: ReturnType<typeof useWebsites>;
};

export const EditorContext = createContext<Editor | null>(null);

export function useEditor() {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error('useEditor needs the dashboard around it');
  return editor;
}

/** Ids for new projects, jobs and so on. They only have to be unique within the content. */
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => byte.toString(16).padStart(2, '0')).join('');

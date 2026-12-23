'use client';

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

import { lookAtWebsite } from '@/lib/admin-api';
import type { Project, SiteContent } from '@/lib/content/schema';
import type { Notice } from './editor';

type Look = {
  url: string;
  state: 'busy' | 'done' | 'failed';
  text: string;
  again: boolean;
  /** What came from the website. Another link replaces it, unless someone changed it by hand. */
  added: { image: string; tags: string[] };
};

const mostTags = 10;

/** The same tool can be written in several ways: Next.js and NextJS, Tailwind and Tailwind CSS. */
const plain = (tag: string) => tag.toLowerCase().replace(/[\s.-]|js\b|css\b/g, '');

/**
 * Fills in projects from their websites: a screenshot and the tools they're built with.
 * This lives in the dashboard itself, so it goes on while another project or section is open.
 */
export function useWebsites(
  draft: SiteContent,
  setDraft: Dispatch<SetStateAction<SiteContent>>,
  notify: (notice: Notice) => void
) {
  const [looks, setLooks] = useState<Record<string, Look | undefined>>({});
  const latest = useRef(draft);
  useEffect(() => {
    latest.current = draft;
  }, [draft]);

  /** How it went with the link that's there now */
  const lookOf = ({ id, url }: Project) => (looks[id]?.url === url.trim() ? looks[id] : undefined);

  const change = (id: string, values: Pick<Project, 'image' | 'tags'>) =>
    setDraft((current) => {
      const projects = current.work.projects.map((item) => (item.id === id ? { ...item, ...values } : item));
      return { ...current, work: { ...current.work, projects } };
    });

  /** Fills in what's still empty. With `again`, it takes a new screenshot and adds the tools that are missing. */
  const fillIn = async (project: Project, again = false) => {
    const { id, url } = project;
    const added = looks[id]?.added ?? { image: '', tags: [] };
    const wantsImage = again || !project.image || project.image === added.image;
    const wantsTags = again || !project.tags.length || added.tags.length > 0;
    if (!wantsImage && !wantsTags) return;

    const name = new URL(url).hostname.replace(/^www\./, '');
    const text = `Looking at ${name}. This takes 10 to 20 seconds.`;
    const started: Look = { url, state: 'busy', text, again, added };
    const settle = (look: Partial<Look>) =>
      setLooks((all) => (all[id] === started ? { ...all, [id]: { ...started, ...look } } : all));
    setLooks((all) => ({ ...all, [id]: started }));

    const answer = await lookAtWebsite(url);
    if (!answer.ok) return settle({ state: 'failed', text: answer.error });

    // Meanwhile the project may be gone or have another link, and someone may have filled something in
    const now = latest.current.work.projects.find((item) => item.id === id);
    if (now?.url.trim() !== url) return settle({ state: 'done', text: '' });

    const image = wantsImage && now.image === project.image ? answer.image : now.image;
    const own = again ? now.tags : now.tags.filter((tag) => !added.tags.includes(tag));
    const known = new Set(own.map(plain));
    const missing = answer.tools.filter((tool) => !known.has(plain(tool)));
    const tags = wantsTags ? [...own, ...missing].slice(0, mostTags) : now.tags;
    change(id, { image, tags });

    const isNew = (tag: string) => !now.tags.includes(tag);
    const tools = tags.filter(isNew).length;
    const news = [image !== now.image && 'the screenshot', tools > 0 && `${tools} ${tools === 1 ? 'tool' : 'tools'}`];
    const outcome = news.some(Boolean)
      ? `Added ${news.filter(Boolean).join(' and ')} from ${name}.`
      : `Nothing new on ${name}.`;
    settle({
      state: 'done',
      text: outcome,
      added: {
        image: image === now.image ? added.image : image,
        tags: tags.filter((tag) => isNew(tag) || added.tags.includes(tag)),
      },
    });
    if (again) {
      const undo = () => change(id, { image: now.image, tags: now.tags });
      notify({ text: outcome, action: { label: 'Undo', run: undo } });
    }
  };

  return { lookOf, fillIn };
}

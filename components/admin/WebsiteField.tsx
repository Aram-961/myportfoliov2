'use client';

import { useRef } from 'react';
import { Loader2, RotateCw, Wand2 } from 'lucide-react';

import type { ContentPath } from '@/lib/content/path';
import { isWebUrl, type Project } from '@/lib/content/schema';
import { useEditor } from './editor';
import { Field, inputStyle } from './fields';

/** People leave out the beginning of a link. */
function fullLink(text: string) {
  const link = text.trim();
  return !/^\w+:|@/.test(link) && isWebUrl(`https://${link}`) ? `https://${link}` : link;
}

/** The link of a project. Once it's entered, the screenshot and the tools fill in on their own. */
export default function WebsiteField({ path, project }: { path: ContentPath; project: Project }) {
  const { set, touch, websites } = useEditor();
  const before = useRef(project.url);
  const look = websites.lookOf(project);
  const isBusy = look?.state === 'busy';
  const failed = look?.state === 'failed';

  const enter = (text: string) => {
    const url = fullLink(text);
    if (url !== project.url) set(path, url);
    if (url === before.current) return;
    before.current = url;
    if (isWebUrl(url)) void websites.fillIn({ ...project, url });
  };

  return (
    <Field
      path={path}
      label='Link'
      hint={
        <span role='status'>
          {isBusy && <Loader2 size={13} className='mr-1.5 inline animate-spin align-[-2px]' aria-hidden />}
          <span className={failed ? 'text-danger' : undefined}>
            {look?.text ||
              'The screenshot and the tools fill in from here. Leave this empty if there’s nothing to visit.'}
          </span>
        </span>
      }
      corner={
        isWebUrl(project.url.trim()) && (
          <button
            type='button'
            disabled={isBusy}
            onClick={() => void websites.fillIn({ ...project, url: project.url.trim() }, failed ? look.again : true)}
            title={failed ? undefined : 'Takes a new screenshot and adds the tools that are missing'}
            className='-my-1 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-bone-muted transition hover:bg-white/[0.06] hover:text-bone disabled:pointer-events-none disabled:opacity-50'
          >
            {failed ? <RotateCw size={14} aria-hidden /> : <Wand2 size={14} aria-hidden />}
            {failed ? 'Try again' : 'Fill in from website'}
          </button>
        )
      }
    >
      {(props) => (
        <input
          {...props}
          type='url'
          placeholder='https://example.com'
          value={project.url}
          onChange={(event) => set(path, event.target.value)}
          onPaste={({ currentTarget }) => setTimeout(() => enter(currentTarget.value))}
          onKeyDown={(event) => event.key === 'Enter' && enter(event.currentTarget.value)}
          onBlur={(event) => {
            enter(event.target.value);
            touch(path);
          }}
          className={inputStyle}
        />
      )}
    </Field>
  );
}

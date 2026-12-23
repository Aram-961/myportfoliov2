'use client';

import { use, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react';
import { browser } from 'react-dom';
import {
  ArrowUpRight,
  Eye,
  History,
  Loader2,
  LogOut,
  PenLine,
  Settings2,
  TriangleAlert,
  UserRound,
  X,
} from 'lucide-react';

import { publish, signOut } from '@/lib/admin-api';
import { clearDraft, readDraft, writeDraft } from '@/lib/content/draft';
import type { PublishedContent } from '@/lib/content/get';
import { getIn, setIn, type ContentPath } from '@/lib/content/path';
import { validateContent, type ContentErrors, type SiteContent } from '@/lib/content/schema';
import type { Place } from '@/lib/preview';
import { initials, visibleSections } from '@/lib/site';
import { cn } from '@/lib/utils';
import { EditorContext, type Notice, type PanelId } from './editor';
import { plainButton, quietButton } from './fields';
import { PanelView } from './panels';
import Preview from './Preview';
import { useWebsites } from './useWebsites';

const panels: { id: PanelId; name: string; keys: (keyof SiteContent)[] }[] = [
  { id: 'intro', name: 'Intro', keys: ['profile', 'hero'] },
  { id: 'about', name: 'About', keys: ['about'] },
  { id: 'work', name: 'Projects', keys: ['work'] },
  { id: 'experience', name: 'Experience', keys: ['experience'] },
  { id: 'process', name: 'Process', keys: ['process'] },
  { id: 'contact', name: 'Contact', keys: ['contact'] },
  { id: 'settings', name: 'Settings', keys: ['seo', 'effects'] },
  { id: 'history', name: 'Versions', keys: [] },
];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const panelOf = (path: string) => panels.find((panel) => panel.keys.some((key) => key === path.split('.')[0]))?.id;
/** Changes from an earlier visit that never went live */
function unpublished({ content }: PublishedContent) {
  const stored = readDraft();
  return stored && !same(stored.content, content) ? stored : null;
}
/** Projects, jobs, steps and strengths fold; "work.projects.2.title" belongs to the third project */
const entryOf = (path: string) => path.match(/^\w+\.\w+\.\d+/)?.[0];

function focusField(path: string) {
  for (let at = path; at; at = at.split('.').slice(0, -1).join('.')) {
    const element = document.getElementById(at);
    if (!element) continue;
    element.scrollIntoView({ block: 'center' });
    element.focus({ preventScroll: true });
    return;
  }
}

function Banner({ tone = 'plain', children }: { tone?: 'plain' | 'warning'; children: ReactNode }) {
  return (
    <div
      role={tone === 'warning' ? 'alert' : undefined}
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.08] px-4 py-3 text-sm lg:px-5',
        tone === 'warning' ? 'bg-danger/[0.1]' : 'bg-white/[0.04]'
      )}
    >
      {tone === 'warning' && <TriangleAlert size={16} className='shrink-0 text-danger' aria-hidden />}
      {children}
    </div>
  );
}

export default function Dashboard({
  published,
  hasStorage,
  isPreviewDeployment,
}: {
  published: PublishedContent;
  hasStorage: boolean;
  isPreviewDeployment: boolean;
}) {
  // The server can't see the draft in this browser, so it leaves the dashboard to the browser
  use(browser('The draft is in localStorage.'));

  const [restored] = useState(() => unpublished(published));
  const [live, setLive] = useState(published);
  const [draft, setDraft] = useState(restored ? restored.content : published.content);
  /** The published version the draft started from */
  const [base, setBase] = useState(restored ? restored.base : published.version);
  const [keeping, setKeeping] = useState(true);

  const [panel, setPanel] = useState<PanelId>('intro');
  const [open, setOpenItem] = useState<string | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [wide, setWide] = useState(false);

  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<'signed-out' | 'conflict' | 'failed' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(
    restored && { text: 'Your unpublished changes from last time are back.' }
  );
  const form = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLElement>(null);

  const changed = useMemo(() => !same(draft, live.content), [draft, live]);

  // --- Keeping the draft in this browser

  const keep = () => {
    if (!keeping) return;
    if (changed) writeDraft({ base, content: draft });
    else clearDraft();
  };
  const keepLatest = useEffectEvent(keep);
  useEffect(() => {
    const id = setTimeout(keepLatest, 300);
    return () => clearTimeout(id);
  }, [draft, base, changed]);
  useEffect(() => {
    const flush = () => keepLatest();
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  // --- Messages

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), notice.action ? 10_000 : 5_000);
    return () => clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        keepLatest();
        setNotice({ text: 'Your changes are kept in this browser. Publish to put them on your site.' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1280px)');
    const update = () => setWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  // On phones the menu scrolls sideways
  useEffect(() => {
    menu.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [panel]);

  // --- Editing

  const errors = useMemo<ContentErrors>(() => {
    const result = validateContent(draft);
    return result.ok ? {} : result.errors;
  }, [draft]);
  const shownErrors = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(errors).filter(
          ([path]) => showAll || Array.from(touched).some((seen) => path === seen || path.startsWith(`${seen}.`))
        )
      ),
    [errors, showAll, touched]
  );

  const set = useCallback((path: ContentPath, value: unknown) => {
    setDraft((current) => setIn(current, path, value));
    if (Array.isArray(value)) {
      // Entries may have moved, so marks that go by position no longer fit
      setTouched((seen) => new Set(Array.from(seen).filter((item) => !item.startsWith(`${path}.`))));
    }
  }, []);
  const touch = useCallback(
    (path: ContentPath) => setTouched((seen) => (seen.has(path) ? seen : new Set(seen).add(path))),
    []
  );
  const setOpen = useCallback(
    (id: string | null) => {
      setOpenItem(id);
      if (id && panel !== 'intro') setPlace({ section: panel, item: id });
    },
    [panel]
  );

  const websites = useWebsites(draft, setDraft, setNotice);

  const editor = {
    draft,
    set,
    errorAt: (path: string) => shownErrors[path] as string | undefined,
    hasErrorIn: (path: string) => Object.keys(shownErrors).some((key) => key.startsWith(`${path}.`)),
    touch,
    open,
    setOpen,
    notify: setNotice,
    websites,
  };

  const go = (next: PanelId, options: { item?: string; scrollPreview?: boolean } = {}) => {
    setPanel(next);
    setOpenItem(options.item ?? null);
    setPreviewing(false);
    form.current?.scrollTo(0, 0);
    if (options.scrollPreview !== false && next !== 'settings' && next !== 'history') {
      setPlace({ section: next === 'intro' ? 'top' : next, item: options.item });
    }
    if (options.item) {
      requestAnimationFrame(() =>
        document.getElementById(`item-${options.item}`)?.scrollIntoView({ block: 'nearest' })
      );
    }
  };

  // --- Publishing

  const publishDraft = async (overwrite = false) => {
    const result = validateContent(draft);
    if (!result.ok) {
      const paths = Object.keys(result.errors);
      const first = paths[0];
      const entry = entryOf(first);
      const item = entry ? (getIn(draft, entry) as { id?: string } | undefined)?.id : undefined;
      setShowAll(true);
      go(panelOf(first) ?? 'intro', { item });
      setNotice({
        text: paths.length === 1 ? 'One field needs a fix before this can go live.' : `${paths.length} fields need a fix before this can go live.`,
      });
      setTimeout(() => focusField(first), 50);
      return;
    }
    if (draft.work.projects.some((project) => websites.lookOf(project)?.state === 'busy')) {
      setNotice({ text: 'A screenshot is still on its way. Publish again in a few seconds.' });
      return;
    }

    setBusy(true);
    setProblem(null);
    const sent = draft;
    const answer = await publish(result.content, base, overwrite);
    setBusy(false);

    if (answer.ok) {
      // Builds the new page right now instead of when the next visitor comes
      void fetch('/', { cache: 'no-store' }).catch(() => {});
      setLive({ content: answer.content, version: answer.version, savedAt: answer.savedAt });
      setBase(answer.version);
      // Typing goes on while publishing; keep what was added since
      setDraft((current) => (current === sent ? answer.content : current));
      setTouched(new Set());
      setShowAll(false);
      setNotice({
        text: isPreviewDeployment ? 'Published to this preview.' : 'Published. Your site is up to date.',
        action: { label: 'View site', run: () => window.open('/', '_blank', 'noopener') },
      });
    } else if (answer.reason === 'invalid') {
      setShowAll(true);
      setNotice({ text: 'Some fields need a fix before this can go live.' });
    } else {
      setProblem(answer.reason === 'no-storage' ? 'failed' : answer.reason);
    }
  };

  const replaceDraft = (content: SiteContent, text: string) => {
    const before = { draft, base };
    setDraft(content);
    setBase(live.version);
    setTouched(new Set());
    setShowAll(false);
    setProblem(null);
    setNotice({
      text,
      action: {
        label: 'Undo',
        run: () => {
          setDraft(before.draft);
          setBase(before.base);
        },
      },
    });
  };

  const discard = () => replaceDraft(live.content, 'Changes discarded.');

  const leave = async () => {
    keep();
    if (await signOut()) window.location.reload();
    else setNotice({ text: 'Signing out didn’t work. Check your connection and try again.' });
  };

  const sections = visibleSections(draft);
  const status = changed
    ? 'Unpublished changes'
    : live.savedAt
      ? `Published ${new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(live.savedAt))}`
      : 'Nothing published yet';

  return (
    <EditorContext.Provider value={editor}>
      <div className='flex h-dvh flex-col overflow-hidden bg-ink text-bone'>
        <header className='flex h-14 shrink-0 items-center gap-3 border-b border-white/[0.08] px-3 lg:px-5'>
          <span className='grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent font-mono text-[11px] font-bold text-ink'>
            {initials(draft.profile.name) || '?'}
          </span>
          <p role='status' className='flex min-w-0 items-center gap-2 text-sm text-bone-muted'>
            <span
              aria-hidden
              className={cn('h-1.5 w-1.5 shrink-0 rounded-full', changed ? 'bg-accent' : 'bg-white/25')}
            />
            <span className='truncate'>{status}</span>
          </p>
          <div className='ml-auto flex shrink-0 items-center gap-1.5'>
            <a
              href='/'
              target='_blank'
              rel='noopener'
              className={cn(plainButton, 'max-md:hidden')}
            >
              View site <ArrowUpRight size={14} aria-hidden />
            </a>
            {changed && (
              <button
                type='button'
                onClick={discard}
                className={cn(plainButton, 'max-sm:hidden')}
              >
                Discard
              </button>
            )}
            {!wide && (
              <button
                type='button'
                onClick={() => setPreviewing((on) => !on)}
                className={quietButton}
              >
                {previewing ? <PenLine size={15} aria-hidden /> : <Eye size={15} aria-hidden />}
                <span className='max-sm:sr-only'>{previewing ? 'Edit' : 'Preview'}</span>
              </button>
            )}
            <button
              type='button'
              disabled={!changed || busy || !hasStorage}
              onClick={() => void publishDraft()}
              className='inline-flex min-w-[5.5rem] items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-110 disabled:pointer-events-none disabled:bg-white/[0.09] disabled:text-bone-dim'
            >
              {busy && <Loader2 size={14} className='animate-spin' aria-hidden />}
              {busy ? 'Publishing' : 'Publish'}
            </button>
          </div>
        </header>

        {!hasStorage && (
          <Banner tone='warning'>
            <p className='max-w-4xl flex-1'>
              Publishing is off because this site has no storage yet. In Vercel, open the project’s Storage tab,
              create a private Blob store, connect it to this project, then redeploy. Until then your changes stay
              in this browser.
            </p>
          </Banner>
        )}
        {hasStorage && isPreviewDeployment && (
          <Banner>
            <p>This is a preview deployment. Publishing here changes only the preview, not your live site.</p>
          </Banner>
        )}
        {problem === 'signed-out' && (
          <Banner tone='warning'>
            <p className='flex-1'>You’re signed out. Your changes are kept in this browser.</p>
            <button
              type='button'
              className={quietButton}
              onClick={() => {
                keep();
                window.location.reload();
              }}
            >
              Sign in again
            </button>
          </Banner>
        )}
        {problem === 'conflict' && (
          <Banner tone='warning'>
            <p className='min-w-64 flex-1'>
              Your site was updated from another tab or device after you started these changes.
            </p>
            <button type='button' disabled={busy} className={quietButton} onClick={() => void publishDraft(true)}>
              Publish mine over it
            </button>
            <button
              type='button'
              className={plainButton}
              onClick={() => {
                setKeeping(false); // or the draft would be kept again while the page reloads
                clearDraft();
                window.location.reload();
              }}
            >
              Drop mine and load the site
            </button>
          </Banner>
        )}
        {problem === 'failed' && (
          <Banner tone='warning'>
            <p className='flex-1'>
              Publishing didn’t work, and your site is unchanged. Your changes are kept in this browser.
            </p>
            <button type='button' disabled={busy} className={quietButton} onClick={() => void publishDraft()}>
              Try again
            </button>
          </Banner>
        )}

        <div className='flex min-h-0 flex-1 max-lg:flex-col'>
          <nav
            ref={menu}
            aria-label='Sections'
            className='shrink-0 border-white/[0.08] max-lg:overflow-x-auto max-lg:border-b lg:flex lg:w-52 lg:flex-col lg:border-r'
          >
            <ul className='flex gap-0.5 p-2 lg:flex-1 lg:flex-col lg:p-3'>
              {panels.map(({ id, name, keys }) => {
                const position = sections.findIndex((section) => section.id === id);
                const hidden = position < 0 && ['work', 'experience', 'process'].includes(id);
                const edited = keys.some((key) => !same(draft[key], live.content[key]));
                const broken = Object.keys(shownErrors).some((path) => panelOf(path) === id);
                return (
                  <li key={id} className={cn(id === 'settings' && 'lg:mt-3 lg:border-t lg:border-white/[0.08] lg:pt-3')}>
                    <button
                      type='button'
                      onClick={() => go(id)}
                      aria-current={panel === id ? 'page' : undefined}
                      className={cn(
                        'flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-[15px] transition',
                        panel === id ? 'bg-white/[0.09] text-bone' : 'text-bone-muted hover:bg-white/[0.05] hover:text-bone'
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'grid w-5 shrink-0 place-items-center font-mono text-[11px] max-lg:hidden',
                          panel === id ? 'text-accent' : 'text-bone-dim'
                        )}
                      >
                        {id === 'intro' ? (
                          <UserRound size={14} />
                        ) : id === 'settings' ? (
                          <Settings2 size={14} />
                        ) : id === 'history' ? (
                          <History size={14} />
                        ) : hidden ? (
                          '–'
                        ) : (
                          String(position + 1).padStart(2, '0')
                        )}
                      </span>
                      {name}
                      {hidden && <span className='text-xs text-bone-dim'>hidden</span>}
                      {(broken || edited) && (
                        <span
                          title={broken ? 'Needs a fix' : 'Has unpublished changes'}
                          className={cn('ml-auto h-1.5 w-1.5 shrink-0 rounded-full', broken ? 'bg-danger' : 'bg-accent')}
                        >
                          <span className='sr-only'>{broken ? 'needs a fix' : 'has unpublished changes'}</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className='border-t border-white/[0.08] p-3 max-lg:hidden'>
              <button type='button' onClick={() => void leave()} className={cn(plainButton, 'w-full justify-start gap-3')}>
                <LogOut size={14} aria-hidden /> Sign out
              </button>
            </div>
          </nav>

          <main
            ref={form}
            className={cn(
              'min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain xl:max-w-[34rem] xl:border-r xl:border-white/[0.08]',
              previewing && !wide && 'hidden'
            )}
          >
            <div key={panel} className='mx-auto max-w-2xl px-4 pb-28 pt-7 lg:px-7'>
              <PanelView
                panel={panel}
                liveVersion={live.version}
                onRestore={(content, savedAt) =>
                  replaceDraft(
                    content,
                    `Opened the version from ${new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(savedAt))}. Publish to put it on your site.`
                  )
                }
              />
              <div className='mt-12 flex justify-between border-t border-white/[0.08] pt-5 lg:hidden'>
                <button type='button' onClick={() => void leave()} className={plainButton}>
                  <LogOut size={14} aria-hidden /> Sign out
                </button>
                {changed && (
                  <button type='button' onClick={discard} className={cn(plainButton, 'sm:hidden')}>
                    Discard changes
                  </button>
                )}
              </div>
            </div>
          </main>

          {(wide || previewing) && (
            <aside aria-label='Preview' className='min-h-0 min-w-0 flex-1 bg-ink-900'>
              <Preview
                content={draft}
                place={place}
                onSelect={({ section, item }) => go(section === 'top' ? 'intro' : (section as PanelId), { item, scrollPreview: false })}
              />
            </aside>
          )}
        </div>

        <div
          role='status'
          className='pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 sm:justify-start lg:pl-56'
        >
          {notice && (
            <div className='notice pointer-events-auto flex max-w-lg items-center gap-3 rounded-xl border border-white/[0.14] bg-ink-600 py-2.5 pl-4 pr-2 text-sm shadow-2xl'>
              <span>{notice.text}</span>
              {notice.action && (
                <button
                  type='button'
                  onClick={() => {
                    const run = notice.action?.run;
                    setNotice(null);
                    run?.();
                  }}
                  className='shrink-0 rounded-md px-2.5 py-1.5 font-semibold text-accent transition hover:bg-white/10'
                >
                  {notice.action.label}
                </button>
              )}
              <button
                type='button'
                onClick={() => setNotice(null)}
                aria-label='Dismiss'
                className='grid h-8 w-8 shrink-0 place-items-center rounded-md text-bone-muted transition hover:bg-white/10 hover:text-bone'
              >
                <X size={14} aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
    </EditorContext.Provider>
  );
}

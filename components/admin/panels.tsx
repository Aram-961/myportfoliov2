'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ImageOff, Loader2, RotateCcw } from 'lucide-react';

import { LinkIcon, valueIconMap } from '@/components/icons';
import { getHistory, getVersion, type HistoryResult } from '@/lib/admin-api';
import type { ContentPath } from '@/lib/content/path';
import type { Job, ProcessStep, Project, SiteContent, SocialLink, ValueItem } from '@/lib/content/schema';
import { useEditor, type PanelId } from './editor';
import {
  HeadingField,
  IconField,
  ImageField,
  SelectField,
  SwitchField,
  TagsField,
  TextArea,
  TextField,
  quietButton,
} from './fields';
import MapField from './MapField';
import SortableList from './SortableList';
import WebsiteField from './WebsiteField';

const at = (path: string) => path as ContentPath;

function Panel({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className='space-y-9'>
      <header>
        <h1 className='text-2xl font-semibold tracking-tight'>{title}</h1>
        <p className='mt-1 text-[15px] text-bone-muted'>{intro}</p>
      </header>
      {children}
    </div>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className='border-t border-white/[0.08] pt-6'>
      <h2 className='text-base font-semibold'>{title}</h2>
      {hint && <p className='mt-0.5 text-[13px] leading-snug text-bone-muted'>{hint}</p>}
      <div className='mt-4 space-y-5'>{children}</div>
    </section>
  );
}

/** Every time zone this browser knows */
function useTimeZones(current: string) {
  const [known] = useState(() => ('supportedValuesOf' in Intl ? Intl.supportedValuesOf('timeZone') : []));
  const all = known.includes(current) ? known : [current, ...known];
  return all.map((value) => ({ value, label: value.replaceAll('_', ' ') }));
}

function IntroPanel() {
  const { draft } = useEditor();
  const zones = useTimeZones(draft.profile.timezone);
  return (
    <Panel title='Intro' intro='The first thing people see on your site.'>
      <div className='space-y-5'>
        <div className='grid gap-5 sm:grid-cols-2'>
          <TextField path='profile.name' label='Name' />
          <TextField path='profile.role' label='Job title' />
        </div>
        <HeadingField path='hero.headline' label='Headline' />
        <TextArea
          path='hero.intro'
          label='Introduction'
          hint={`Shown right after “I’m ${draft.profile.name || 'your name'}.”`}
        />
      </div>
      <Group title='Availability'>
        <SwitchField path='profile.available' label='Show that you’re available' hint='Turn this off while you’re booked.' />
        {draft.profile.available && <TextField path='profile.availableText' label='Text' />}
      </Group>
      <Group title='Location'>
        <div className='grid gap-5 sm:grid-cols-2'>
          <TextField path='profile.location' label='City and country' placeholder='Beirut, Lebanon' />
          <SelectField path='profile.timezone' label='Time zone' options={zones} />
        </div>
        <MapField />
      </Group>
    </Panel>
  );
}

function AboutPanel() {
  return (
    <Panel title='About' intro='Who you are and what you work with.'>
      <HeadingField path='about.heading' label='Heading' />
      <Group title='Text'>
        <SortableList<{ id: string; text: string }>
          path='about.paragraphs'
          noun='paragraph'
          max={6}
          flat
          blank={{ text: '' }}
          nameOf={(item) => item.text.slice(0, 40)}
        >
          {(path) => <TextArea path={at(`${path}.text`)} label='Paragraph' />}
        </SortableList>
      </Group>
      <Group title='Toolkit'>
        <TagsField
          path='about.stack'
          label='Skills'
          noun='a skill'
          hint='Press Enter after each one. These also scroll by under your intro, and the first three appear on the 3D layers.'
        />
      </Group>
      <Group title='Strengths' hint='Short points beside your toolkit.'>
        <SortableList<ValueItem>
          path='about.values'
          noun='strength'
          max={6}
          blank={{ icon: 'sparkles', title: '', description: '' }}
          nameOf={(item) => item.title}
          detailOf={(item) => item.description}
          leading={(item) => {
            const Icon = valueIconMap[item.icon];
            return <Icon size={18} className='text-accent' aria-hidden />;
          }}
        >
          {(path) => (
            <>
              <IconField path={at(`${path}.icon`)} />
              <TextField path={at(`${path}.title`)} label='Title' />
              <TextArea path={at(`${path}.description`)} label='Description' rows={2} />
            </>
          )}
        </SortableList>
      </Group>
    </Panel>
  );
}

function WorkPanel() {
  const { lookOf } = useEditor().websites;
  const isBusy = (item: Project) => lookOf(item)?.state === 'busy';
  return (
    <Panel title='Projects' intro='Drag to change the order. The first three also appear on the 3D layers.'>
      <HeadingField path='work.heading' label='Heading' />
      <SortableList<Project>
        path='work.projects'
        noun='project'
        max={40}
        addTo='start'
        blank={{ visible: true, title: '', category: '', year: '', description: '', image: '', tags: [], url: '' }}
        nameOf={(item) => item.title}
        detailOf={(item) => [item.category, item.year].filter(Boolean).join(' · ')}
        empty='No projects yet. The section stays off your site until you add one.'
        leading={(item) => (
          <span className='grid h-10 w-14 place-items-center overflow-hidden rounded-md bg-ink-700 text-bone-dim'>
            {item.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- tiny thumbnails of files the page already uses
              <img src={item.image} alt='' className='h-full w-full object-cover object-left-top' />
            ) : isBusy(item) ? (
              <Loader2 size={14} className='animate-spin' aria-hidden />
            ) : (
              <ImageOff size={14} aria-hidden />
            )}
          </span>
        )}
      >
        {(path, item) => (
          <>
            <WebsiteField path={at(`${path}.url`)} project={item} />
            <ImageField
              path={at(`${path}.image`)}
              label='Screenshot'
              waiting={isBusy(item) ? 'Taking a screenshot' : undefined}
              hint='Wide screenshots work best. The card shows the top left of the image.'
            />
            <TextField path={at(`${path}.title`)} label='Name' />
            <div className='grid gap-5 sm:grid-cols-[2fr_1fr]'>
              <TextField path={at(`${path}.category`)} label='Type of project' placeholder='E-commerce · Furniture' />
              <TextField path={at(`${path}.year`)} label='Year' placeholder={String(new Date().getFullYear())} />
            </div>
            <TextArea path={at(`${path}.description`)} label='Description' />
            <TagsField
              path={at(`${path}.tags`)}
              label='Built with'
              noun='a tool'
              hint='Some tools can’t be seen from outside, like TypeScript or a database. Add those yourself.'
            />
          </>
        )}
      </SortableList>
    </Panel>
  );
}

function ExperiencePanel() {
  return (
    <Panel title='Experience' intro='Where you’ve worked, newest first.'>
      <HeadingField path='experience.heading' label='Heading' />
      <SortableList<Job>
        path='experience.jobs'
        noun='job'
        max={40}
        addTo='start'
        blank={{ visible: true, role: '', company: '', period: '', location: '', description: '', tags: [] }}
        nameOf={(item) => item.company}
        detailOf={(item) => [item.role, item.period].filter(Boolean).join(' · ')}
        empty='No jobs yet. The section stays off your site until you add one.'
      >
        {(path) => (
          <>
            <div className='grid gap-5 sm:grid-cols-2'>
              <TextField path={at(`${path}.company`)} label='Company' />
              <TextField path={at(`${path}.role`)} label='Your role' />
              <TextField path={at(`${path}.period`)} label='Dates' placeholder='2023 – Now' />
              <TextField path={at(`${path}.location`)} label='Location' placeholder='Remote' />
            </div>
            <TextArea path={at(`${path}.description`)} label='What you did' />
            <TagsField path={at(`${path}.tags`)} label='Tags' noun='a tag' />
          </>
        )}
      </SortableList>
    </Panel>
  );
}

function ProcessPanel() {
  return (
    <Panel title='Process' intro='The steps that build up the 3D page while people scroll.'>
      <HeadingField path='process.heading' label='Heading' />
      <SortableList<ProcessStep>
        path='process.steps'
        noun='step'
        max={6}
        blank={{ title: '', description: '' }}
        nameOf={(item) => item.title}
        detailOf={(item) => item.description}
        empty='No steps yet. The section stays off your site until you add one.'
      >
        {(path) => (
          <>
            <TextField path={at(`${path}.title`)} label='Title' />
            <TextArea path={at(`${path}.description`)} label='Description' />
          </>
        )}
      </SortableList>
    </Panel>
  );
}

function ContactPanel() {
  return (
    <Panel title='Contact' intro='The last section, and where the “Get in touch” buttons lead.'>
      <div className='space-y-5'>
        <HeadingField path='contact.heading' label='Heading' />
        <div className='grid gap-5 sm:grid-cols-2'>
          <TextField path='contact.email' type='email' label='Email' />
          <TextField path='contact.buttonText' label='Button text' />
        </div>
      </div>
      <Group title='Links' hint='Shown as icons at the bottom of the page. The icon follows from the address.'>
        <SortableList<SocialLink>
          path='contact.links'
          noun='link'
          max={8}
          flat
          blank={{ label: '', url: '' }}
          nameOf={(item) => item.label}
          empty='No links yet.'
        >
          {(path, item) => (
            <div className='grid gap-3 sm:grid-cols-[1fr_2.4fr]'>
              <TextField path={at(`${path}.label`)} label='Name' placeholder='GitHub' />
              <TextField
                path={at(`${path}.url`)}
                type='url'
                label='Address'
                placeholder='https://github.com/you'
                icon={<LinkIcon url={item.url} size={15} />}
              />
            </div>
          )}
        </SortableList>
      </Group>
    </Panel>
  );
}

function SettingsPanel() {
  const { draft } = useEditor();
  const title = draft.seo.title || `${draft.profile.name} · ${draft.profile.role}`;
  const description = draft.seo.description || draft.hero.intro;
  return (
    <Panel title='Settings' intro='How your site looks in search results, and its effects.'>
      <Group title='Search and sharing'>
        <TextField path='seo.title' label='Page title' placeholder={`${draft.profile.name} · ${draft.profile.role}`} />
        <TextArea path='seo.description' label='Description' rows={2} placeholder={draft.hero.intro} hint='Leave either one empty to use your intro.' />
        <div className='rounded-lg border border-white/[0.09] bg-ink-800 p-4'>
          <p className='text-[13px] text-bone-muted'>In search results</p>
          <p className='mt-2 truncate text-lg text-[#a8c7fa]'>{title}</p>
          <p className='mt-0.5 line-clamp-2 text-sm text-bone-muted'>{description}</p>
        </div>
      </Group>
      <Group title='Effects' hint='People who ask their device for less motion always get a still version.'>
        <SwitchField path='effects.layers' label='3D layers' hint='Your page taken apart above its servers, in the intro and in Process. In the intro it keeps changing its design.' />
        <SwitchField path='effects.globe' label='Globe' hint='Shows your location in About, lit by where the sun is right now.' />
        <SwitchField path='effects.liquid' label='Liquid screenshots' hint='Project images ripple under the mouse.' />
      </Group>
    </Panel>
  );
}

function HistoryPanel({
  liveVersion,
  onRestore,
}: {
  liveVersion: string | null;
  onRestore: (content: SiteContent, savedAt: string) => void;
}) {
  const [history, setHistory] = useState<HistoryResult | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const { notify } = useEditor();

  useEffect(() => {
    let current = true;
    void getHistory().then((result) => current && setHistory(result));
    return () => {
      current = false;
    };
  }, [liveVersion]);

  const restore = async (version: string, savedAt: string) => {
    setLoading(version);
    const result = await getVersion(version);
    setLoading(null);
    if (result.ok) onRestore(result.content, savedAt);
    else notify({ text: 'That version couldn’t be opened. Try again.' });
  };

  const day = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const time = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

  return (
    <Panel
      title='Versions'
      intro='Every publish is kept, up to the last 40. Opening one loads it into the editor; your site changes only when you publish.'
    >
      {!history ? (
        <p role='status' className='text-sm text-bone-muted'>
          Loading versions
        </p>
      ) : !history.ok ? (
        <p className='text-sm text-danger'>
          {history.reason === 'signed-out' ? (
            <>
              You’re signed out.{' '}
              <a href='/admin' className='underline'>
                Sign in again
              </a>{' '}
              to see your versions.
            </>
          ) : history.reason === 'no-storage' ? (
            'Versions appear here once storage is connected.'
          ) : (
            'The versions couldn’t be loaded. Reload the page to try again.'
          )}
        </p>
      ) : history.versions.length === 0 ? (
        <p className='rounded-xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-bone-muted'>
          Nothing published yet. Your first publish will show up here.
        </p>
      ) : (
        <ol className='divide-y divide-white/[0.08] border-y border-white/[0.08]'>
          {history.versions.map(({ version, savedAt }) => {
            const date = new Date(savedAt);
            return (
              <li key={version} className='flex items-center justify-between gap-4 py-3'>
                <p className='text-[15px]'>
                  {day.format(date)} <span className='text-bone-muted'>at {time.format(date)}</span>
                </p>
                {version === liveVersion ? (
                  <span className='text-sm text-accent'>On your site now</span>
                ) : (
                  <button
                    type='button'
                    disabled={loading !== null}
                    onClick={() => void restore(version, savedAt)}
                    className={quietButton}
                  >
                    <RotateCcw size={14} aria-hidden /> {loading === version ? 'Opening' : 'Open'}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}

export function PanelView({
  panel,
  liveVersion,
  onRestore,
}: {
  panel: PanelId;
  liveVersion: string | null;
  onRestore: (content: SiteContent, savedAt: string) => void;
}) {
  switch (panel) {
    case 'intro':
      return <IntroPanel />;
    case 'about':
      return <AboutPanel />;
    case 'work':
      return <WorkPanel />;
    case 'experience':
      return <ExperiencePanel />;
    case 'process':
      return <ProcessPanel />;
    case 'contact':
      return <ContactPanel />;
    case 'settings':
      return <SettingsPanel />;
    case 'history':
      return <HistoryPanel liveVersion={liveVersion} onRestore={onRestore} />;
  }
}

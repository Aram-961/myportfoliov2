import { z } from 'zod';

// The shape of everything the dashboard can edit. The same rules run in the
// dashboard (inline errors) and on the server (before anything is saved).

export const valueIcons = [
  'sparkles',
  'code',
  'globe',
  'layers',
  'zap',
  'heart',
  'shield',
  'rocket',
  'palette',
  'users',
] as const;
export type ValueIcon = (typeof valueIcons)[number];

export function isWebUrl(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.');
  } catch {
    return false;
  }
}

export function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return value.length > 0;
  } catch {
    return false;
  }
}

// Uploaded images live under /media, bundled ones in /public.
export const mediaNamePattern = /^[a-f0-9]{24}\.(png|jpg|webp|avif|gif)$/;
const publicImagePattern = /^\/(?!\/)[\w\-./]+\.(png|jpe?g|webp|avif|gif)$/i;
const isImagePath = (value: string) =>
  value === '' || (publicImagePattern.test(value) && !value.includes('..'));

const line = (what: string, max: number) =>
  z.string().trim().min(1, `Add ${what}.`).max(max, `Keep this under ${max} characters.`);
const optionalLine = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters.`).default('');
const webLink = z.string().trim().max(500, 'This link is too long.');
const id = z.string().regex(/^[\w-]{1,64}$/);
const tags = z.array(line('a tag', 30)).max(10, 'Use 10 tags or fewer.');

const project = z.object({
  id,
  visible: z.boolean().default(true),
  title: line('a project name', 80),
  category: optionalLine(80),
  year: optionalLine(20),
  description: optionalLine(500),
  image: z.string().refine(isImagePath, 'Upload an image for this project.').default(''),
  tags,
  url: webLink
    .refine((v) => v === '' || isWebUrl(v), 'Use a full link, like https://example.com.')
    .default(''),
});

const job = z.object({
  id,
  visible: z.boolean().default(true),
  role: line('your role', 80),
  company: line('the company', 80),
  period: optionalLine(40),
  location: optionalLine(80),
  description: optionalLine(500),
  tags,
});

export const siteContentSchema = z.object({
  profile: z.object({
    name: line('your name', 60),
    role: line('your job title', 60),
    location: line('your location', 80),
    timezone: z.string().refine(isTimeZone, 'Pick a time zone from the list.'),
    latitude: z.number({ error: 'Add a number.' }).min(-90, 'Between -90 and 90.').max(90, 'Between -90 and 90.'),
    longitude: z
      .number({ error: 'Add a number.' })
      .min(-180, 'Between -180 and 180.')
      .max(180, 'Between -180 and 180.'),
    available: z.boolean(),
    availableText: optionalLine(60),
  }),
  hero: z.object({
    headline: line('a headline', 120),
    intro: line('an introduction', 400),
  }),
  about: z.object({
    heading: line('a heading', 120),
    paragraphs: z
      .array(z.object({ id, text: line('some text, or remove this paragraph', 800) }))
      .min(1, 'Add at least one paragraph.')
      .max(6, 'Use 6 paragraphs or fewer.'),
    stack: z.array(line('a skill', 40)).max(40, 'Use 40 skills or fewer.'),
    values: z
      .array(
        z.object({
          id,
          icon: z.enum(valueIcons),
          title: line('a title', 60),
          description: optionalLine(160),
        })
      )
      .max(6, 'Use 6 strengths or fewer.'),
  }),
  work: z.object({
    heading: line('a heading', 120),
    projects: z.array(project).max(40, 'Use 40 projects or fewer.'),
  }),
  experience: z.object({
    heading: line('a heading', 120),
    jobs: z.array(job).max(40, 'Use 40 jobs or fewer.'),
  }),
  process: z.object({
    heading: line('a heading', 120),
    steps: z
      .array(z.object({ id, title: line('a step title', 60), description: optionalLine(300) }))
      .max(6, 'Use 6 steps or fewer.'),
  }),
  contact: z.object({
    heading: line('a heading', 120),
    buttonText: line('button text', 40),
    email: z.string().trim().pipe(z.email('Use a full email address, like name@example.com.')),
    links: z
      .array(
        z.object({
          id,
          label: line('a name for this link', 40),
          url: webLink.refine(isWebUrl, 'Use a full link, like https://github.com/you.'),
        })
      )
      .max(8, 'Use 8 links or fewer.'),
  }),
  seo: z.object({
    title: optionalLine(70),
    description: optionalLine(200),
  }),
  effects: z.object({
    layers: z.boolean().default(true),
    globe: z.boolean().default(true),
    liquid: z.boolean().default(true),
  }),
});

export type SiteContent = z.output<typeof siteContentSchema>;
export type Project = SiteContent['work']['projects'][number];
export type Job = SiteContent['experience']['jobs'][number];
export type ProcessStep = SiteContent['process']['steps'][number];
export type SocialLink = SiteContent['contact']['links'][number];
export type ValueItem = SiteContent['about']['values'][number];

export type ContentErrors = Record<string, string>;

/** Validates content and returns either clean data or one message per field, keyed by path ("work.projects.0.title"). */
export function validateContent(
  input: unknown
): { ok: true; content: SiteContent } | { ok: false; errors: ContentErrors } {
  const result = siteContentSchema.safeParse(input);
  if (result.success) return { ok: true, content: result.data };
  const errors: ContentErrors = {};
  for (const issue of result.error.issues) {
    const path = issue.path.join('.');
    errors[path] ??= issue.message;
  }
  return { ok: false, errors };
}

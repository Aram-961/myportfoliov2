import { defaultContent } from '@/data';

type Plain = Record<string, unknown>;
const isPlain = (value: unknown): value is Plain =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Fills in fields that were added to the site after this content was saved. Lists are taken as saved. */
export function withDefaults(saved: unknown, defaults: unknown = defaultContent): unknown {
  if (!isPlain(saved) || !isPlain(defaults)) return saved ?? defaults;
  const merged: Plain = { ...saved };
  for (const key of Object.keys(defaults)) merged[key] = withDefaults(saved[key], defaults[key]);
  return merged;
}

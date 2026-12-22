import { withDefaults } from './defaults';
import { siteContentSchema, type SiteContent } from './schema';

// Unpublished changes live in this browser until they are published or
// discarded, so closing the tab or being signed out never loses work.

const key = 'portfolio-draft';

export type Draft = {
  /** The published version these changes started from */
  base: string | null;
  content: SiteContent;
};

/** Half-typed values are fine in a draft; data of the wrong shape is not, because the forms can't show it. */
function hasRightShape(content: unknown): content is SiteContent {
  const result = siteContentSchema.safeParse(content);
  return (
    result.success ||
    result.error.issues.every(
      (issue) =>
        issue.code !== 'invalid_type' || /^profile\.(latitude|longitude)$/.test(issue.path.join('.'))
    )
  );
}

export function readDraft(): Draft | null {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null') as Draft | null;
    if (!stored) return null;
    const content = withDefaults(stored.content);
    return hasRightShape(content) ? { base: stored.base ?? null, content } : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser won't store it, for example in a private window. */
export function writeDraft(draft: Draft) {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing was stored
  }
}

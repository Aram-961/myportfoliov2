import type { LayerContent } from '@/components/three/scenes/designs/kit';
import type { SiteContent } from '@/lib/content/schema';

export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => word[0]).join('').toUpperCase();
}

export type SectionId = 'about' | 'work' | 'experience' | 'process' | 'contact';

/** The sections that have something to show, in page order. Hidden projects and jobs don't count. */
export function visibleSections(content: SiteContent) {
  const sections: { id: SectionId; name: string; inMenu: boolean; shown: boolean }[] = [
    { id: 'about', name: 'About', inMenu: true, shown: true },
    { id: 'work', name: 'Work', inMenu: true, shown: content.work.projects.some((p) => p.visible) },
    { id: 'experience', name: 'Experience', inMenu: true, shown: content.experience.jobs.some((j) => j.visible) },
    { id: 'process', name: 'Process', inMenu: false, shown: content.process.steps.length > 0 },
    { id: 'contact', name: 'Contact', inMenu: true, shown: true },
  ];
  return sections.filter((section) => section.shown);
}

/** What the 3D sheets show: a small version of this very page. */
export function layerContent(content: SiteContent): LayerContent {
  return {
    monogram: initials(content.profile.name),
    name: content.profile.name,
    headline: content.hero.headline,
    intro: content.hero.intro,
    badge: content.profile.available ? content.profile.availableText : content.profile.role,
    nav: visibleSections(content)
      .filter((section) => section.inMenu)
      .map((section) => section.name),
    button: 'View my work',
    tags: content.about.stack.slice(0, 3),
    images: content.work.projects
      .filter((project) => project.visible && project.image)
      .slice(0, 3)
      .map((project) => project.image),
  };
}

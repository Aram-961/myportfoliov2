import type { SiteContent } from '@/lib/content/schema';
import { layerContent, visibleSections, type SectionId } from '@/lib/site';
import About from './About';
import Contact from './Contact';
import Experience from './Experience';
import Hero from './Hero';
import Navbar from './Navbar';
import Process from './Process';
import Ready from './Ready';
import Work from './Work';

/** The whole public page. The live site and the dashboard's preview both render this. */
export default function Site({ content }: { content: SiteContent }) {
  const sections = visibleSections(content);
  const shown = (id: SectionId) => sections.some((section) => section.id === id);
  const index = (id: SectionId) =>
    String(sections.findIndex((section) => section.id === id) + 1).padStart(2, '0');
  const layers = layerContent(content);

  return (
    <div className='grain'>
      <Ready />
      <Navbar
        name={content.profile.name}
        email={content.contact.email}
        items={sections
          .filter((section) => section.inMenu)
          .map((section) => ({ name: section.name, link: `#${section.id}` }))}
      />
      <main className='relative overflow-x-clip'>
        <Hero content={content} layers={content.effects.layers ? layers : null} />
        <About index={index('about')} content={content} />
        {shown('work') && (
          <Work
            index={index('work')}
            heading={content.work.heading}
            projects={content.work.projects.filter((project) => project.visible)}
            liquid={content.effects.liquid}
          />
        )}
        {shown('experience') && (
          <Experience
            index={index('experience')}
            heading={content.experience.heading}
            jobs={content.experience.jobs.filter((job) => job.visible)}
          />
        )}
        {shown('process') && (
          <Process
            index={index('process')}
            heading={content.process.heading}
            steps={content.process.steps}
            layers={content.effects.layers ? layers : null}
          />
        )}
        <Contact index={index('contact')} name={content.profile.name} contact={content.contact} />
      </main>
    </div>
  );
}

import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import About from '@/components/About';
import Work from '@/components/Work';
import Experience from '@/components/Experience';
import Approach from '@/components/Approach';
import Contact from '@/components/Contact';

export default function Home() {
  return (
    <>
      <Navbar />
      <main className='relative overflow-x-clip'>
        <Hero />
        <About />
        <Work />
        <Experience />
        <Approach />
        <Contact />
      </main>
    </>
  );
}

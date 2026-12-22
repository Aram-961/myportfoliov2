import type { Metadata, Viewport } from 'next';
import { Inter_Tight, Instrument_Serif, JetBrains_Mono } from 'next/font/google';

import './globals.css';

const sans = Inter_Tight({ subsets: ['latin'], variable: '--font-sans' });
const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-serif',
});
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

// Titles and descriptions come from each page; the public one builds them from the content.
export const metadata: Metadata = { title: 'Portfolio' };

export const viewport: Viewport = {
  themeColor: '#09090b',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-scroll-behavior: opening another page jumps to its top instead of scrolling there smoothly
    <html lang='en' data-scroll-behavior='smooth' className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <body className='font-sans'>{children}</body>
    </html>
  );
}

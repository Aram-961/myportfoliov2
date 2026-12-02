// All site content lives here. Edit this file to update the portfolio.

export const profile = {
  name: 'Aram Istamboulian',
  shortName: 'Aram',
  role: 'Frontend Engineer',
  location: 'Beirut, Lebanon',
  timezone: 'Asia/Beirut',
  email: 'aramistamboulian961@gmail.com',
  available: true,
  headline: 'I build fast, polished interfaces for the web.',
  intro:
    'I work in React, Next.js and TypeScript, and I turn product ideas into interfaces that feel considered, from Web3 exchanges to brand sites and dashboards.',
  about: [
    'I care about the details people feel but rarely notice: how quickly a page responds, how a layout holds up on a small screen, how an interaction eases in.',
    'I have shipped decentralized apps, marketing sites and internal tools, working closely with designers and backend teams to get from idea to production.',
  ],
};

export const navItems = [
  { name: 'About', link: '#about' },
  { name: 'Work', link: '#work' },
  { name: 'Experience', link: '#experience' },
  { name: 'Contact', link: '#contact' },
];

export const stack = [
  'React',
  'Next.js',
  'TypeScript',
  'JavaScript',
  'Tailwind CSS',
  'Node.js',
  'Framer Motion',
  'Web3 / ethers',
  'REST & GraphQL',
  'Git',
  'Figma',
  'Vercel',
];

export type Project = {
  id: number;
  title: string;
  category: string;
  year?: string;
  des: string;
  img: string;
  tags: string[];
  href: string;
};

export const projects: Project[] = [
  {
    id: 0,
    title: 'Horeca Experts',
    category: 'Corporate · Brand & catalog site',
    des: 'Official website for a Lebanese beverage distributor serving the HORECA sector, showcasing premium brands like 1883, Monbana and Dr. Smoothie, plus menu development, training and consultancy services.',
    img: '/horeca.png',
    tags: ['JavaScript', 'jQuery', 'Bootstrap'],
    href: 'https://horecaexperts.com/',
  },
  {
    id: 1,
    title: 'Orcania DEX',
    category: 'Web3 · Decentralized exchange',
    des: 'Next-gen decentralized exchange with ultra-low swap fees (under 0.2%), minimal gas costs and self-sustaining liquidity.',
    img: '/orcania.png',
    tags: ['Next.js', 'Tailwind', 'TypeScript'],
    href: 'https://dex.orcania.io/',
  },
  {
    id: 2,
    title: 'SandWalk',
    category: 'Crowdfunding · Landing page',
    des: 'Find your oasis. Build and fund projects, connect with your community and reap exclusive rewards.',
    img: '/sandwalk.png',
    tags: ['Next.js', 'Tailwind', 'TypeScript'],
    href: 'https://sandwalk.co',
  },
  {
    id: 3,
    title: 'O-Millimètre Près',
    category: 'E-commerce · Furniture',
    des: 'A curated collection of high-end furnishings from renowned brands like MillerKnoll, Knoll and Muuto.',
    img: '/omillimetre.png',
    tags: ['React', 'Tailwind', 'TypeScript'],
    href: 'https://www.o-millimetrepres.com/fr',
  },
];

export type Experience = {
  id: number;
  role: string;
  company: string;
  period?: string; // e.g. '2023 — Present'
  location?: string;
  desc: string;
  tags: string[];
};

export const workExperience: Experience[] = [
  {
    id: 1,
    role: 'Frontend Engineer',
    company: 'Blockify',
    desc: 'Building high-performance, dynamic web apps with React, Next.js and Tailwind CSS.',
    tags: ['React', 'Next.js', 'Tailwind'],
  },
  {
    id: 2,
    role: 'Frontend Developer',
    company: 'Orcania.io',
    desc: 'Built decentralized applications and the Orcania DEX interface with React, Next.js and Bulma.',
    tags: ['Web3', 'React', 'Next.js'],
  },
  {
    id: 3,
    role: 'Full Stack Developer',
    company: 'Codi.tech',
    desc: 'Built full-stack web applications with React, Node.js, Next.js and Tailwind CSS.',
    tags: ['Node.js', 'React', 'Next.js'],
  },
  {
    id: 4,
    role: 'Volunteer Team Lead',
    company: 'Offre Joie (NGO)',
    desc: 'Led an international volunteer team rebuilding homes damaged by the Beirut port explosion.',
    tags: ['Leadership', 'Community'],
  },
];

export const approach = [
  {
    step: '01',
    title: 'Plan & strategy',
    desc: 'We align on goals, audience and scope, then map the site structure, key flows and what success looks like.',
  },
  {
    step: '02',
    title: 'Design & build',
    desc: 'I turn designs into production code, sharing progress early so you see the product take shape and can steer it.',
  },
  {
    step: '03',
    title: 'Launch & iterate',
    desc: 'I ship, measure and refine: performance, accessibility and the details that make the experience feel finished.',
  },
];

export const socialMedia = [
  { id: 1, name: 'GitHub', href: 'https://github.com/Aram-961' },
  { id: 2, name: 'LinkedIn', href: 'https://www.linkedin.com/in/aramistaa/' },
];

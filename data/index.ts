import type { SiteContent } from '@/lib/content/schema';

// Starting content. The site shows this until the first publish from the
// dashboard (/admin); after that, the published version replaces it.
export const defaultContent: SiteContent = {
  profile: {
    name: 'Aram Istamboulian',
    role: 'Frontend Engineer',
    location: 'Beirut, Lebanon',
    timezone: 'Asia/Beirut',
    latitude: 33.8938,
    longitude: 35.5018,
    available: true,
    availableText: 'Available for new projects',
  },
  hero: {
    // Words between *asterisks* are set in the italic serif.
    headline: 'Frontend engineer crafting *interfaces* that feel effortless.',
    intro:
      'I work in React, Next.js and TypeScript, and I turn product ideas into interfaces that feel considered, from Web3 exchanges to brand sites and dashboards.',
  },
  about: {
    heading: 'Design-minded engineer who sweats the *small things.*',
    paragraphs: [
      {
        id: 'details',
        text: 'I care about the details people feel but rarely notice: how quickly a page responds, how a layout holds up on a small screen, how an interaction eases in.',
      },
      {
        id: 'shipped',
        text: 'I have shipped decentralized apps, marketing sites and internal tools, working closely with designers and backend teams to get from idea to production.',
      },
    ],
    stack: [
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
    ],
    values: [
      {
        id: 'craft',
        icon: 'sparkles',
        title: 'Craft-first',
        description: 'Motion, spacing and type tuned until it feels right.',
      },
      {
        id: 'code',
        icon: 'code',
        title: 'Clean code',
        description: 'Typed, componentized and easy for teams to extend.',
      },
      {
        id: 'remote',
        icon: 'globe',
        title: 'Remote-ready',
        description: 'Flexible across time zones with clear async updates.',
      },
    ],
  },
  work: {
    heading: 'Recent projects, *shipped to production.*',
    projects: [
      {
        id: 'prospera',
        visible: true,
        title: 'Prospera Real Estate System',
        category: 'Full Brokerage System',
        year: '2026',
        description:
          'Website and management system for a Lebanese real estate agency. Visitors search homes, land and offices in Beirut and Matn, and brokers manage their listings from a private dashboard.',
        image: '/prospera.png',
        tags: ['Next.js', 'TypeScript', 'MySQL'],
        url: 'https://prospera-real-estate-nu.vercel.app/',
      },
      {
        id: 'horeca-experts',
        visible: true,
        title: 'Horeca Experts',
        category: 'Corporate · Brand & catalog site',
        year: '',
        description:
          'Official website for a Lebanese beverage distributor serving the HORECA sector, showcasing premium brands like 1883, Monbana and Dr. Smoothie, plus menu development, training and consultancy services.',
        image: '/horeca.png',
        tags: ['JavaScript', 'jQuery', 'Bootstrap'],
        url: 'https://horecaexperts.com/',
      },
      {
        id: 'orcania-dex',
        visible: true,
        title: 'Orcania DEX',
        category: 'Web3 · Decentralized exchange',
        year: '',
        description:
          'Next-gen decentralized exchange with ultra-low swap fees (under 0.2%), minimal gas costs and self-sustaining liquidity.',
        image: '/orcania.png',
        tags: ['Next.js', 'Tailwind', 'TypeScript'],
        url: 'https://dex.orcania.io/',
      },
      {
        id: 'sandwalk',
        visible: true,
        title: 'SandWalk',
        category: 'Crowdfunding · Landing page',
        year: '',
        description:
          'Find your oasis. Build and fund projects, connect with your community and reap exclusive rewards.',
        image: '/sandwalk.png',
        tags: ['Next.js', 'Tailwind', 'TypeScript'],
        url: 'https://sandwalk.co',
      },
      {
        id: 'o-millimetre-pres',
        visible: true,
        title: 'O-Millimètre Près',
        category: 'E-commerce · Furniture',
        year: '',
        description:
          'A curated collection of high-end furnishings from renowned brands like MillerKnoll, Knoll and Muuto.',
        image: '/omillimetre.png',
        tags: ['React', 'Tailwind', 'TypeScript'],
        url: 'https://www.o-millimetrepres.com/fr',
      },
    ],
  },
  experience: {
    heading: "Where I've *worked.*",
    jobs: [
      {
        id: 'roof-11',
        visible: true,
        role: 'Software engineer',
        company: 'Roof 11',
        period: 'Nov 2026 - Present',
        location: 'on-site',
        description: '',
        tags: ['Engineer'],
      },
      {
        id: 'blockify',
        visible: true,
        role: 'Frontend Engineer',
        company: 'Blockify',
        period: '',
        location: '',
        description: 'Building high-performance, dynamic web apps with React, Next.js and Tailwind CSS.',
        tags: ['React', 'Next.js', 'Tailwind'],
      },
      {
        id: 'orcania',
        visible: true,
        role: 'Frontend Developer',
        company: 'Orcania.io',
        period: '',
        location: '',
        description:
          'Built decentralized applications and the Orcania DEX interface with React, Next.js and Bulma.',
        tags: ['Web3', 'React', 'Next.js'],
      },
      {
        id: 'codi-tech',
        visible: true,
        role: 'Full Stack Developer',
        company: 'Codi.tech',
        period: '',
        location: '',
        description: 'Built full-stack web applications with React, Node.js, Next.js and Tailwind CSS.',
        tags: ['Node.js', 'React', 'Next.js'],
      },
      {
        id: 'offre-joie',
        visible: true,
        role: 'Volunteer Team Lead',
        company: 'Offre Joie (NGO)',
        period: '',
        location: '',
        description:
          'Led an international volunteer team rebuilding homes damaged by the Beirut port explosion.',
        tags: ['Leadership', 'Community'],
      },
    ],
  },
  process: {
    heading: "How we'll *work together.*",
    steps: [
      {
        id: 'plan',
        title: 'Plan & strategy',
        description:
          'We align on goals, audience and scope, then map the site structure, key flows and what success looks like.',
      },
      {
        id: 'build',
        title: 'Design & build',
        description:
          'I turn designs into production code, sharing progress early so you see the product take shape and can steer it.',
      },
      {
        id: 'launch',
        title: 'Launch & iterate',
        description:
          'I ship, measure and refine: performance, accessibility and the details that make the experience feel finished.',
      },
    ],
  },
  contact: {
    heading: "Have a project in mind? *Let's build it.*",
    buttonText: 'Start a conversation',
    email: 'aramistamboulian961@gmail.com',
    links: [
      { id: 'github', label: 'GitHub', url: 'https://github.com/Aram-961' },
      { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/aramistaa/' },
    ],
  },
  // Leave empty to build these from your name, job title and introduction.
  seo: { title: '', description: '' },
  effects: { layers: true, globe: true, liquid: true },
};

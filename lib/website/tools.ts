/** What a website gives away about how it was made. Each entry is one long text to search in. */
export type Traces = {
  /** Addresses of everything the page loaded, one per line */
  loaded: string;
  /** Headers of the page, like "x-powered-by: Express", one per line */
  headers: string;
  /** Names of its cookies */
  cookies: string;
  html: string;
  styles: string;
  scripts: string;
  /** Names of global variables and of notes that libraries leave on elements */
  names: string;
};

type Tool = {
  name: string;
  /** One of these is enough */
  signs: Partial<Record<keyof Traces, RegExp>>;
  /** Goes without saying when this tool is there */
  covers?: string[];
};

const generator = (name: string) => new RegExp(`<meta[^>]+generator[^>]+content="${name}`, 'i');

// In the order they appear on a card
const tools: Tool[] = [
  // Ready-made systems
  { name: 'WordPress', signs: { loaded: /\/wp-(content|includes)\// }, covers: ['jQuery', 'PHP'] },
  { name: 'WooCommerce', signs: { loaded: /\/plugins\/woocommerce\// } },
  { name: 'Elementor', signs: { loaded: /\/plugins\/elementor\// } },
  { name: 'Shopify', signs: { loaded: /cdn\.shopify\.com/ }, covers: ['jQuery'] },
  { name: 'PrestaShop', signs: { html: generator('PrestaShop'), names: /\bprestashop\b/, cookies: /PrestaShop-/ }, covers: ['jQuery', 'PHP'] },
  { name: 'Magento', signs: { loaded: /\/static\/version\d+\/frontend\// }, covers: ['jQuery', 'PHP'] },
  { name: 'OpenCart', signs: { loaded: /\/catalog\/view\/(theme|javascript)\// }, covers: ['jQuery', 'PHP'] },
  { name: 'Drupal', signs: { html: generator('Drupal'), headers: /^x-generator: Drupal/im }, covers: ['jQuery', 'PHP'] },
  { name: 'Joomla', signs: { html: generator('Joomla') }, covers: ['jQuery', 'PHP'] },
  { name: 'Ghost', signs: { html: generator('Ghost') } },
  { name: 'Webflow', signs: { html: /<html[^>]+data-wf-(site|page)=/ }, covers: ['jQuery'] },
  { name: 'Framer', signs: { html: generator('Framer') }, covers: ['React', 'Framer Motion'] },
  { name: 'Wix', signs: { loaded: /static\.(wixstatic|parastorage)\.com/ }, covers: ['React'] },
  { name: 'Squarespace', signs: { loaded: /(static1|assets)\.squarespace\.com/ } },

  // Frameworks
  { name: 'Next.js', signs: { loaded: /\/_next\/static\//, names: /\b__next_f\b|\b__NEXT_DATA__\b/ }, covers: ['React'] },
  { name: 'Nuxt', signs: { loaded: /\/_nuxt\//, names: /\b__NUXT__\b/ }, covers: ['Vue'] },
  { name: 'Gatsby', signs: { html: /id="___gatsby"/ }, covers: ['React'] },
  { name: 'React Router', signs: { names: /\b__(remix|reactRouter)Context\b/ }, covers: ['React'] },
  { name: 'Expo', signs: { loaded: /\/_expo\/static\// }, covers: ['React'] },
  { name: 'Astro', signs: { html: generator('Astro'), loaded: /\/_astro\// } },
  { name: 'SvelteKit', signs: { loaded: /\/_app\/immutable\//, names: /\b__sveltekit_/ }, covers: ['Svelte'] },
  { name: 'Angular', signs: { html: /\sng-version="/ } },
  { name: 'Flutter', signs: { html: /<flutter-view|<flt-glass-pane/, loaded: /flutter_bootstrap\.js/ } },
  { name: 'React', signs: { names: /\b(__reactContainer|__reactFiber|_reactRootContainer)/ } },
  { name: 'Vue', signs: { names: /\b(__vue_app__|__vue__|__VUE__)\b/ } },
  { name: 'Svelte', signs: { html: /class="[^"]*\bsvelte-[a-z0-9]{5,}/, names: /\b__svelte/ } },
  { name: 'Laravel', signs: { cookies: /\blaravel_session\b/ }, covers: ['PHP'] },
  { name: 'Django', signs: { cookies: /\bcsrftoken\b/ } },
  { name: 'Ruby on Rails', signs: { html: /<meta[^>]+csrf-param[^>]+authenticity_token/ } },
  { name: 'ASP.NET', signs: { headers: /^(x-aspnet(mvc)?-version|x-powered-by: ASP\.NET)/im } },
  { name: 'Express', signs: { headers: /^x-powered-by: Express/im } },
  { name: 'PHP', signs: { headers: /^x-powered-by: PHP/im, cookies: /\bPHPSESSID\b/ } },

  // Looks
  { name: 'Tailwind', signs: { styles: /--tw-[a-z]/ } },
  { name: 'Bootstrap', signs: { styles: /--bs-[a-z]|Bootstrap\s+v\d/, loaded: /\/bootstrap(\.bundle)?(\.min)?\.(css|js)/ } },
  { name: 'MUI', signs: { html: /class="[^"]*\bMui[A-Z]\w+-root/ } },
  { name: 'Chakra UI', signs: { html: /class="[^"]*\bchakra-/, styles: /--chakra-[a-z]/ } },
  { name: 'Ant Design', signs: { html: /class="[^"]*\bant-(btn|layout|row|menu|input)\b/ } },
  { name: 'Radix UI', signs: { html: /\sdata-radix-/ } },
  { name: 'styled-components', signs: { html: /<style[^>]+data-styled/ } },

  // Effects and helpers
  { name: 'Three.js', signs: { names: /\b__THREE__\b/ } },
  { name: 'GSAP', signs: { names: /\bgsap(Versions)?\b/ } },
  { name: 'Framer Motion', signs: { scripts: /framerAppearId/ } },
  { name: 'Alpine.js', signs: { names: /\bAlpine\b/ } },
  { name: 'htmx', signs: { names: /\bhtmx\b/ } },
  { name: 'jQuery', signs: { names: /\bjQuery\b/ } },
  { name: 'Leaflet', signs: { html: /class="[^"]*\bleaflet-container\b/ } },
  { name: 'Mapbox', signs: { html: /class="[^"]*\bmapboxgl-map\b/ } },
  { name: 'Google Maps', signs: { loaded: /maps\.googleapis\.com\/maps\/api|google\.com\/maps\/embed/ } },

  // Services
  { name: 'Web3', signs: { scripts: /eth_requestAccounts/ } },
  { name: 'Firebase', signs: { loaded: /firebaseio\.com|firestore\.googleapis\.com|\/firebasejs\//, scripts: /firebaseapp\.com/ } },
  { name: 'Supabase', signs: { loaded: /\.supabase\.co\//, scripts: /\.supabase\.co\b/ } },
  { name: 'Stripe', signs: { loaded: /js\.stripe\.com/ } },
  { name: 'Sanity', signs: { loaded: /cdn\.sanity\.io/ } },
  { name: 'Contentful', signs: { loaded: /\.ctfassets\.net/ } },
];

/** Enough for a card; more would read like a parts list */
const mostTools = 6;

/** The tools a website is built with, most telling first */
export function findTools(traces: Traces): string[] {
  const found = tools.filter(({ signs }) =>
    Object.entries(signs).some(([place, sign]) => sign.test(traces[place as keyof Traces]))
  );
  const covered = new Set(found.flatMap(({ covers = [] }) => covers));
  const names = found.map(({ name }) => name).filter((name) => !covered.has(name));

  // Written by hand, without a system or framework underneath
  const helpers = tools.slice(tools.findIndex(({ name }) => name === 'Tailwind')).map(({ name }) => name);
  if (names.every((name) => helpers.includes(name))) {
    names.unshift(...(/<script/i.test(traces.html) ? ['JavaScript'] : ['HTML', 'CSS']));
  }
  return names.slice(0, mostTools);
}

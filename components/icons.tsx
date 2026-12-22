import {
  Code2,
  Globe2,
  Heart,
  Layers,
  Palette,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  FaBehance,
  FaDribbble,
  FaFacebookF,
  FaGithub,
  FaInstagram,
  FaLinkedinIn,
  FaMedium,
  FaTelegram,
  FaTiktok,
  FaWhatsapp,
  FaXTwitter,
  FaYoutube,
} from 'react-icons/fa6';
import type { IconType } from 'react-icons';

import type { ValueIcon } from '@/lib/content/schema';

export const valueIconMap: Record<ValueIcon, LucideIcon> = {
  sparkles: Sparkles,
  code: Code2,
  globe: Globe2,
  layers: Layers,
  zap: Zap,
  heart: Heart,
  shield: ShieldCheck,
  rocket: Rocket,
  palette: Palette,
  users: Users,
};

const brands: [string, IconType][] = [
  ['github.com', FaGithub],
  ['linkedin.com', FaLinkedinIn],
  ['x.com', FaXTwitter],
  ['twitter.com', FaXTwitter],
  ['instagram.com', FaInstagram],
  ['facebook.com', FaFacebookF],
  ['youtube.com', FaYoutube],
  ['tiktok.com', FaTiktok],
  ['dribbble.com', FaDribbble],
  ['behance.net', FaBehance],
  ['medium.com', FaMedium],
  ['wa.me', FaWhatsapp],
  ['whatsapp.com', FaWhatsapp],
  ['t.me', FaTelegram],
];

/** Picks the icon from the link itself, so there is nothing to choose in the dashboard. */
export function LinkIcon({ url, size = 16 }: { url: string; size?: number }) {
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {
    // Still being typed
  }
  const brand = brands.find(([domain]) => host === domain || host.endsWith(`.${domain}`));
  const Icon = brand?.[1] ?? Globe2;
  return <Icon size={size} aria-hidden />;
}

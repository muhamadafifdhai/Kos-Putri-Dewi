import { ThemeTemplate } from '../types/kost';

export interface ThemeConfig {
  id: ThemeTemplate;
  name: string;
  description: string;
  previewColor: string;
  // CSS classes
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  navBg: string;
  navBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentBg: string;
  accentHover: string;
  accentText: string;
  accentBorder: string;
  accentLight: string;
  accentLightText: string;
  highlightRing: string;
}

export const THEME_PRESETS: Record<ThemeTemplate, ThemeConfig> = {
  'minimal-slate': {
    id: 'minimal-slate',
    name: 'Minimalist Slate',
    description: 'Bersih, elegan, monokrom netral modern dan mudah dibaca oleh siapa saja.',
    previewColor: '#0f172a',
    pageBg: 'bg-slate-50',
    cardBg: 'bg-white',
    cardBorder: 'border-slate-200/90',
    navBg: 'bg-white/95 backdrop-blur-md',
    navBorder: 'border-slate-200',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-500',
    accentBg: 'bg-slate-900',
    accentHover: 'hover:bg-slate-800',
    accentText: 'text-white',
    accentBorder: 'border-slate-900',
    accentLight: 'bg-slate-100',
    accentLightText: 'text-slate-900',
    highlightRing: 'focus:ring-slate-900',
  },
  'emerald-clean': {
    id: 'emerald-clean',
    name: 'Emerald Property',
    description: 'Nuansa hijau properti modern, segar, tenang dan ramah bapak/ibu pemilik kost.',
    previewColor: '#059669',
    pageBg: 'bg-zinc-50',
    cardBg: 'bg-white',
    cardBorder: 'border-emerald-100/90',
    navBg: 'bg-white/95 backdrop-blur-md',
    navBorder: 'border-emerald-200/70',
    textPrimary: 'text-zinc-900',
    textSecondary: 'text-zinc-700',
    textMuted: 'text-zinc-500',
    accentBg: 'bg-emerald-600',
    accentHover: 'hover:bg-emerald-700',
    accentText: 'text-white',
    accentBorder: 'border-emerald-600',
    accentLight: 'bg-emerald-50',
    accentLightText: 'text-emerald-800',
    highlightRing: 'focus:ring-emerald-600',
  },
  'warm-sand': {
    id: 'warm-sand',
    name: 'Warm Cozy Living',
    description: 'Hangat bernuansa amber-kayu dan bumi, nyaman dan ramah bagi pengguna awam.',
    previewColor: '#b45309',
    pageBg: 'bg-stone-50',
    cardBg: 'bg-white',
    cardBorder: 'border-stone-200',
    navBg: 'bg-stone-100/90 backdrop-blur-md',
    navBorder: 'border-stone-200',
    textPrimary: 'text-stone-900',
    textSecondary: 'text-stone-700',
    textMuted: 'text-stone-500',
    accentBg: 'bg-amber-700',
    accentHover: 'hover:bg-amber-800',
    accentText: 'text-white',
    accentBorder: 'border-amber-700',
    accentLight: 'bg-amber-50',
    accentLightText: 'text-amber-900',
    highlightRing: 'focus:ring-amber-700',
  },
  'executive-dark': {
    id: 'executive-dark',
    name: 'Executive Dark',
    description: 'Mode gelap elegan kontras tinggi, nyaman di mata saat malam hari.',
    previewColor: '#1e293b',
    pageBg: 'bg-slate-950',
    cardBg: 'bg-slate-900',
    cardBorder: 'border-slate-800',
    navBg: 'bg-slate-900/95 backdrop-blur-md',
    navBorder: 'border-slate-800',
    textPrimary: 'text-slate-100',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-400',
    accentBg: 'bg-indigo-600',
    accentHover: 'hover:bg-indigo-500',
    accentText: 'text-white',
    accentBorder: 'border-indigo-500',
    accentLight: 'bg-slate-800',
    accentLightText: 'text-indigo-300',
    highlightRing: 'focus:ring-indigo-500',
  },
};

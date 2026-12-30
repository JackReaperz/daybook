export type ThemePreset =
  | 'icon-teal'
  | 'obsidian-brass'
  | 'midnight-slate'
  | 'warm-paper'
  | 'swiss-crisp';

export type ContainerStyle = 'hairline' | 'bento';

export interface ThemeOption {
  id: ThemePreset;
  label: string;
  mode: 'dark' | 'light';
  swatch: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'icon-teal', label: 'Icon Legacy Teal', mode: 'dark', swatch: '#00A9B5' },
  { id: 'obsidian-brass', label: 'Obsidian Brass', mode: 'dark', swatch: '#E5A93C' },
  { id: 'midnight-slate', label: 'Midnight Slate', mode: 'dark', swatch: '#60A5FA' },
  { id: 'warm-paper', label: 'Warm Paper', mode: 'light', swatch: '#0D4A43' },
  { id: 'swiss-crisp', label: 'Swiss Crisp', mode: 'light', swatch: '#18181B' },
];

const PRESET_KEY = 'lm_theme_preset';
const CONTAINER_KEY = 'lm_container_style';

export function getThemePreset(fallbackMode: 'light' | 'dark' = 'dark'): ThemePreset {
  if (typeof localStorage === 'undefined') {
    return fallbackMode === 'dark' ? 'icon-teal' : 'warm-paper';
  }
  const saved = localStorage.getItem(PRESET_KEY) as ThemePreset | null;
  if (saved && THEME_OPTIONS.some((t) => t.id === saved)) return saved;
  return fallbackMode === 'dark' ? 'icon-teal' : 'warm-paper';
}

export function setThemePreset(preset: ThemePreset): ThemeOption {
  const opt = THEME_OPTIONS.find((t) => t.id === preset) ?? THEME_OPTIONS[0]!;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(PRESET_KEY, opt.id);
  }
  applyAppearance(opt.id, getContainerStyle());
  return opt;
}

export function getContainerStyle(): ContainerStyle {
  if (typeof localStorage === 'undefined') return 'hairline';
  const saved = localStorage.getItem(CONTAINER_KEY) as ContainerStyle | null;
  return saved === 'bento' ? 'bento' : 'hairline';
}

export function setContainerStyle(style: ContainerStyle): ContainerStyle {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(CONTAINER_KEY, style);
  }
  applyAppearance(getThemePreset(), style);
  return style;
}

export function applyAppearance(preset: ThemePreset, containerStyle: ContainerStyle): void {
  if (typeof document === 'undefined') return;
  const opt = THEME_OPTIONS.find((t) => t.id === preset) ?? THEME_OPTIONS[0]!;
  document.documentElement.dataset.theme = opt.mode;
  document.documentElement.dataset.preset = opt.id;
  document.documentElement.dataset.containers = containerStyle;
}

export function formatTodayMalaysianDate(now = new Date()): string {
  return now.toLocaleDateString('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function buildColdEmailMailto(params: {
  email: string;
  businessName: string;
  picName: string;
  advisorName: string;
  advisorPhone: string;
  agencyName: string;
}): string {
  const to = params.email.trim();
  const greeting = params.picName.trim() ? `Dear ${params.picName.trim()},` : `Hello ${params.businessName} Team,`;
  const advisor = params.advisorName.trim() || 'Your Takaful Advisor';
  const agency = params.agencyName.trim() || 'Great Eastern Takaful';
  const phoneLine = params.advisorPhone.trim() ? `\nWhatsApp / Call: ${params.advisorPhone.trim()}` : '';
  const subject = `Quick Business & Income Protection Note for ${params.businessName}`;
  const body = `${greeting}

I work with Malaysian SME owners and professionals on business overhead continuity and personal income protection (Takaful).

No rush at all - I know business schedules are packed. If you ever want a simple 1-page comparison on how owners protect their clinic/company cashflow and family income without locking up capital, just reply "INFO" and I will send it over.

Best regards,
${advisor}
${agency}${phoneLine}`;

  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

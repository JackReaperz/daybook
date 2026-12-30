export type ThemePreset =
  | 'icon-teal'
  | 'flexoki-dark'
  | 'catppuccin-mocha'
  | 'rose-pine'
  | 'kanagawa-wave'
  | 'nord-polar'
  | 'everforest-dark'
  | 'flexoki-light'
  | 'catppuccin-latte'
  | 'rose-pine-dawn'
  | 'everforest-light'
  | 'swiss-crisp';

export type ContainerStyle = 'hairline' | 'bento' | 'glass';

export interface ThemeOption {
  id: ThemePreset;
  label: string;
  mode: 'dark' | 'light';
  swatches: [string, string, string];
}

export const THEME_OPTIONS: ThemeOption[] = [
  // 7 Dark Palettes
  { id: 'flexoki-dark', label: 'Flexoki Dark', mode: 'dark', swatches: ['#100F0F', '#3AA99F', '#D0A215'] },
  { id: 'catppuccin-mocha', label: 'Catppuccin Mocha', mode: 'dark', swatches: ['#1E1E2E', '#CBA6F7', '#FAB387'] },
  { id: 'rose-pine', label: 'Rosé Pine', mode: 'dark', swatches: ['#191724', '#9CCFD8', '#F6C177'] },
  { id: 'kanagawa-wave', label: 'Kanagawa Wave', mode: 'dark', swatches: ['#1F1F28', '#7E9CD8', '#E6C384'] },
  { id: 'nord-polar', label: 'Nord Polar', mode: 'dark', swatches: ['#2E3440', '#88C0D0', '#EBCB8B'] },
  { id: 'everforest-dark', label: 'Everforest Dark', mode: 'dark', swatches: ['#2D353B', '#A7C080', '#DBBC7F'] },
  { id: 'icon-teal', label: 'Icon Legacy Teal', mode: 'dark', swatches: ['#071418', '#00A9B5', '#F5A623'] },
  // 5 Light Palettes
  { id: 'flexoki-light', label: 'Flexoki Paper', mode: 'light', swatches: ['#FFFCF0', '#24837B', '#AD8301'] },
  { id: 'catppuccin-latte', label: 'Catppuccin Latte', mode: 'light', swatches: ['#EFF1F5', '#1E66F5', '#FE640B'] },
  { id: 'rose-pine-dawn', label: 'Rosé Pine Dawn', mode: 'light', swatches: ['#FAF4ED', '#286983', '#EA9D34'] },
  { id: 'everforest-light', label: 'Everforest Light', mode: 'light', swatches: ['#FDF6E3', '#8DA101', '#DFA000'] },
  { id: 'swiss-crisp', label: 'Swiss Crisp', mode: 'light', swatches: ['#F6F7F8', '#0F172A', '#C26D1F'] },
];

const PRESET_KEY = 'lm_theme_preset';
const CONTAINER_KEY = 'lm_container_style';

export function getThemePreset(fallbackMode: 'light' | 'dark' = 'dark'): ThemePreset {
  if (typeof localStorage === 'undefined') {
    return fallbackMode === 'dark' ? 'flexoki-dark' : 'flexoki-light';
  }
  const saved = localStorage.getItem(PRESET_KEY) as ThemePreset | null;
  if (saved && THEME_OPTIONS.some((t) => t.id === saved)) return saved;
  return fallbackMode === 'dark' ? 'flexoki-dark' : 'flexoki-light';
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
  if (saved === 'bento' || saved === 'glass' || saved === 'hairline') return saved;
  return 'hairline';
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

import type { ScriptTone } from '../data/playbooks';
import { getGlobalLanguage } from './game-feel';

export type ZenBackdropId = 'mulu-mist' | 'kinabalu-dawn' | 'cameron-moss' | 'midnight-ocean' | 'custom';

export interface ZenBackdropPreset {
  id: Exclude<ZenBackdropId, 'custom'>;
  label: string;
  location: string;
  cssBackground: string;
}

export interface ZenQuickTask {
  id: string;
  text: string;
  done: boolean;
}

export const ZEN_BACKDROPS: ZenBackdropPreset[] = [
  {
    id: 'mulu-mist',
    label: 'Mulu Pinnacles Mist',
    location: 'Gunung Mulu, Sarawak',
    cssBackground:
      'radial-gradient(circle at 22% 18%, rgba(45, 92, 78, 0.72) 0%, transparent 52%), radial-gradient(circle at 80% 78%, rgba(20, 45, 42, 0.85) 0%, transparent 55%), linear-gradient(155deg, #111b19 0%, #1d2d29 46%, #0c1312 100%)',
  },
  {
    id: 'kinabalu-dawn',
    label: 'Kinabalu Dawn',
    location: 'Mount Kinabalu, Sabah',
    cssBackground:
      'radial-gradient(circle at 75% 20%, rgba(217, 138, 68, 0.45) 0%, transparent 48%), radial-gradient(circle at 20% 80%, rgba(36, 59, 85, 0.75) 0%, transparent 55%), linear-gradient(160deg, #141c2c 0%, #24344d 50%, #12151f 100%)',
  },
  {
    id: 'cameron-moss',
    label: 'Cameron Mossy Forest',
    location: 'Cameron Highlands, Pahang',
    cssBackground:
      'radial-gradient(circle at 30% 25%, rgba(56, 118, 72, 0.55) 0%, transparent 50%), radial-gradient(circle at 75% 80%, rgba(22, 48, 36, 0.82) 0%, transparent 55%), linear-gradient(150deg, #0f1c16 0%, #1b3126 52%, #0c1410 100%)',
  },
  {
    id: 'midnight-ocean',
    label: 'Langkawi Midnight',
    location: 'Langkawi, Kedah',
    cssBackground:
      'radial-gradient(circle at 65% 22%, rgba(15, 118, 110, 0.45) 0%, transparent 50%), radial-gradient(circle at 20% 85%, rgba(17, 24, 39, 0.85) 0%, transparent 55%), linear-gradient(160deg, #071418 0%, #0f252e 50%, #060d11 100%)',
  },
];

const ZEN_QUOTES: Record<ScriptTone, string[]> = {
  en: [
    '"First say to yourself what you would be; and then do what you have to do." - Epictetus',
    '"You do not rise to the level of your goals. You fall to the level of your systems."',
    '"Action cures fear. One calm phone call beats three hours of planning."',
    '"Every No brings you one step closer to the family who needs your protection."',
  ],
  bm: [
    '"Tindakan menyembuhkan rasa takut. Satu panggilan tenang lebih kuat daripada tiga jam berfikir."',
    '"Setiap jawapan Tidak membawa anda lebih dekat kepada keluarga yang benar-benar perlukan perlindungan."',
    '"Disiplin kecil setiap pagi membina keyakinan yang tidak boleh dibeli."',
    '"Fokus pada satu prospek di hadapan anda sekarang. Selebihnya akan menyusul."',
  ],
  manglish: [
    '"Action cures fear lah. One calm call beats 3 hours of overthinking."',
    '"Every No just clears the queue to the next family who actually needs Takaful."',
    '"Don\'t wait to feel ready. Dial 1 number first, momentum will follow."',
    '"Small daily calls stack up. Show up 25 minutes today and let the numbers work."',
  ],
};

const ZEN_ENABLED_KEY = 'lm_zen_boot';
const ZEN_GOAL_KEY = 'lm_zen_daily_goal';
const ZEN_BACKDROP_KEY = 'lm_zen_backdrop';
const ZEN_CUSTOM_IMG_KEY = 'lm_zen_custom_bg';
const ZEN_TASKS_KEY = 'lm_zen_tasks';
const ZEN_DISMISSED_KEY = 'lm_zen_dismissed_session';

export function isZenBootEnabled(): boolean {
  if (typeof localStorage === 'undefined') return true;
  return localStorage.getItem(ZEN_ENABLED_KEY) !== 'off';
}

export function setZenBootEnabled(enabled: boolean): boolean {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(ZEN_ENABLED_KEY, enabled ? 'on' : 'off');
  }
  return enabled;
}

export function isZenDismissedThisSession(): boolean {
  if (typeof sessionStorage === 'undefined') return false;
  return sessionStorage.getItem(ZEN_DISMISSED_KEY) === 'yes';
}

export function setZenDismissedThisSession(dismissed: boolean): void {
  if (typeof sessionStorage === 'undefined') return;
  if (dismissed) sessionStorage.setItem(ZEN_DISMISSED_KEY, 'yes');
  else sessionStorage.removeItem(ZEN_DISMISSED_KEY);
}

export function getDailyMainGoal(todayKey = new Date().toISOString().slice(0, 10)): string {
  if (typeof localStorage === 'undefined') return '';
  try {
    const raw = localStorage.getItem(ZEN_GOAL_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw) as { date?: string; text?: string };
    return parsed.date === todayKey ? (parsed.text ?? '') : '';
  } catch {
    return '';
  }
}

export function saveDailyMainGoal(text: string, todayKey = new Date().toISOString().slice(0, 10)): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(ZEN_GOAL_KEY, JSON.stringify({ date: todayKey, text: text.trim() }));
}

export function getZenBackdrop(): ZenBackdropId {
  if (typeof localStorage === 'undefined') return 'mulu-mist';
  const saved = localStorage.getItem(ZEN_BACKDROP_KEY) as ZenBackdropId | null;
  if (saved && (saved === 'custom' || ZEN_BACKDROPS.some((b) => b.id === saved))) return saved;
  return 'mulu-mist';
}

export function saveZenBackdrop(id: ZenBackdropId): ZenBackdropId {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(ZEN_BACKDROP_KEY, id);
  }
  return id;
}

export function getCustomZenImage(): string {
  if (typeof localStorage === 'undefined') return '';
  return localStorage.getItem(ZEN_CUSTOM_IMG_KEY) ?? '';
}

export function saveCustomZenImage(dataUrl: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(ZEN_CUSTOM_IMG_KEY, dataUrl);
    saveZenBackdrop('custom');
  } catch {
    // Ignore storage quota overflow for oversized images
  }
}

export function getZenQuickTasks(): ZenQuickTask[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ZEN_TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ZenQuickTask[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveZenQuickTasks(tasks: ZenQuickTask[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(ZEN_TASKS_KEY, JSON.stringify(tasks.slice(0, 20)));
}

export function getDailyZenQuote(lang: ScriptTone = getGlobalLanguage(), now = new Date()): string {
  const pool = ZEN_QUOTES[lang] ?? ZEN_QUOTES.en;
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000);
  return pool[Math.abs(dayOfYear) % pool.length] ?? pool[0]!;
}

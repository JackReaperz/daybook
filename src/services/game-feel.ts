import { normalizeMyPhone } from './phone';
import type { Lead } from '../types';

export interface WorkdayConfig {
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
}

export interface WorkdaySnapshot {
  timeText: string;
  dateText: string;
  pctElapsed: number;
  remainingText: string;
  status: 'before' | 'active' | 'after';
  rangeLabel: string;
}

export interface CockpitChips {
  workdayWatch: boolean;
  inlineCalendar: boolean;
  quickDrop: boolean;
  momentumBar: boolean;
  coachWhisper: boolean;
}

export type RigState = 'overdue' | 'hot' | 'ready' | 'stale' | 'dead';

const WORKDAY_KEY = 'lm_workday_cfg';
const CHIPS_KEY = 'lm_cockpit_chips';
const RUNNER_KEY = 'lm_runner_vision';

export const DEFAULT_WORKDAY: WorkdayConfig = {
  startHour: 9,
  startMin: 0,
  endHour: 18,
  endMin: 0,
};

export const DEFAULT_CHIPS: CockpitChips = {
  workdayWatch: true,
  inlineCalendar: true,
  quickDrop: true,
  momentumBar: true,
  coachWhisper: true,
};

export function getWorkdayConfig(): WorkdayConfig {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_WORKDAY };
  try {
    const raw = localStorage.getItem(WORKDAY_KEY);
    if (!raw) return { ...DEFAULT_WORKDAY };
    const parsed = JSON.parse(raw) as Partial<WorkdayConfig>;
    return {
      startHour: Number.isFinite(parsed.startHour) ? Number(parsed.startHour) : 9,
      startMin: Number.isFinite(parsed.startMin) ? Number(parsed.startMin) : 0,
      endHour: Number.isFinite(parsed.endHour) ? Number(parsed.endHour) : 18,
      endMin: Number.isFinite(parsed.endMin) ? Number(parsed.endMin) : 0,
    };
  } catch {
    return { ...DEFAULT_WORKDAY };
  }
}

export function saveWorkdayConfig(cfg: WorkdayConfig): WorkdayConfig {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(WORKDAY_KEY, JSON.stringify(cfg));
  }
  return cfg;
}

export function computeWorkdaySnapshot(cfg: WorkdayConfig, now = new Date()): WorkdaySnapshot {
  const pad = (n: number) => String(n).padStart(2, '0');
  const startMins = cfg.startHour * 60 + cfg.startMin;
  const endMins = Math.max(startMins + 30, cfg.endHour * 60 + cfg.endMin);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const total = endMins - startMins;

  let pctElapsed = 0;
  let status: 'before' | 'active' | 'after' = 'active';
  let remainingText = '';

  if (nowMins < startMins) {
    status = 'before';
    pctElapsed = 0;
    const diff = startMins - nowMins;
    remainingText = `Starts in ${Math.floor(diff / 60)}h ${diff % 60}m`;
  } else if (nowMins >= endMins) {
    status = 'after';
    pctElapsed = 100;
    remainingText = 'Workday complete';
  } else {
    status = 'active';
    pctElapsed = Math.min(100, Math.max(0, Math.round(((nowMins - startMins) / total) * 100)));
    const left = endMins - nowMins;
    remainingText = `${Math.floor(left / 60)}h ${left % 60}m left`;
  }

  return {
    timeText: now.toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit', hour12: true }),
    dateText: now.toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
    pctElapsed,
    remainingText,
    status,
    rangeLabel: `${pad(cfg.startHour)}:${pad(cfg.startMin)}-${pad(cfg.endHour)}:${pad(cfg.endMin)}`,
  };
}

export function getCockpitChips(): CockpitChips {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_CHIPS };
  try {
    const raw = localStorage.getItem(CHIPS_KEY);
    if (!raw) return { ...DEFAULT_CHIPS };
    return { ...DEFAULT_CHIPS, ...(JSON.parse(raw) as Partial<CockpitChips>) };
  } catch {
    return { ...DEFAULT_CHIPS };
  }
}

export function toggleCockpitChip(key: keyof CockpitChips): CockpitChips {
  const next = getCockpitChips();
  next[key] = !next[key];
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(CHIPS_KEY, JSON.stringify(next));
  }
  return next;
}

export function isRunnerVisionOn(): boolean {
  if (typeof localStorage === 'undefined') return false;
  return localStorage.getItem(RUNNER_KEY) === 'on';
}

export function toggleRunnerVision(): boolean {
  const next = !isRunnerVisionOn();
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(RUNNER_KEY, next ? 'on' : 'off');
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.runner = next ? 'on' : 'off';
  }
  return next;
}

/** Dead Space RIG Spine: binds urgency state directly to the lead object */
export function getLeadRigState(lead: Lead, nowMs = Date.now()): RigState {
  if (lead.stage === 'dead' || lead.doNotCall) return 'dead';
  if (lead.stage === 'appt' || lead.stage === 'client') return 'hot';
  if (lead.nextFollowUpAt && Date.parse(lead.nextFollowUpAt) <= nowMs) return 'overdue';
  if ((lead.stage === 'info' || lead.stage === 'follow') && lead.lastContact) {
    if (nowMs - Date.parse(lead.lastContact) > 2 * 86_400_000) return 'overdue';
  }
  if (lead.lastContact && nowMs - Date.parse(lead.lastContact) > 7 * 86_400_000) return 'stale';
  return 'ready';
}

/** Outer Wilds Rumor Mode: concise intel gap markers */
export function getLeadIntelGaps(lead: Lead): Array<{ label: string; found: boolean }> {
  return [
    { label: 'Phone', found: Boolean(lead.phone.trim()) },
    { label: 'PIC', found: Boolean(lead.picName.trim()) },
    { label: 'Email', found: Boolean(lead.email.trim()) },
  ];
}

/** Disco Elysium Inner Coach: 1 sharp contextual tactical whisper */
export function getCoachWhisper(lead: Lead): { voice: string; cue: string } {
  const norm = normalizeMyPhone(lead.phone);
  if (lead.stage === 'appt') {
    return {
      voice: 'PREP',
      cue: 'Confirm the slot 2 hours prior via WhatsApp and review 1 SPIN Implication question before walking in.',
    };
  }
  if (!lead.phone.trim()) {
    return {
      voice: 'INTEL',
      cue: 'Missing phone - tap Maps, copy the Google listing, then hit Paste & Enrich in 10 seconds.',
    };
  }
  if (norm.telHref && !norm.isMobile) {
    return {
      voice: 'VOSS',
      cue: 'Landline only - lower your pitch, never pitch the receptionist, ask for the 2pm window or owner email.',
    };
  }
  if (lead.stage === 'info' || lead.stage === 'follow') {
    return {
      voice: 'SANDLER',
      cue: 'Stop chasing politely - send the No-Oriented revival text ("Should I close your file for now?").',
    };
  }
  if (lead.stage === 'pic') {
    return {
      voice: 'CHALLENGER',
      cue: 'You already reached the PIC - reframe around business overhead or income continuity, then ask for 15 minutes.',
    };
  }
  return {
    voice: 'COMPOSURE',
    cue: 'Drop your tone at the end of your first sentence. Aim for a calm 15-minute slot, not a full pitch on call 1.',
  };
}

/** Hades Rejection Armor: every non-booking call visibly moves you closer to the next yes */
export interface RejectionArmorStats {
  totalCalls: number;
  rejectionsCleared: number;
  cycleTarget: number;
  progressInCycle: number;
  remainingToNextYes: number;
}

export function computeRejectionArmor(leads: Lead[], cycleTarget = 10): RejectionArmorStats {
  let totalCalls = 0;
  let rejectionsCleared = 0;
  for (const lead of leads) {
    for (const log of lead.callLog ?? []) {
      totalCalls += 1;
      if (log.outcome === 'no_answer' || log.outcome === 'gatekeeper' || log.outcome === 'not_interested') {
        rejectionsCleared += 1;
      }
    }
  }
  const progressInCycle = rejectionsCleared % cycleTarget;
  const remainingToNextYes = cycleTarget - progressInCycle;
  return {
    totalCalls,
    rejectionsCleared,
    cycleTarget,
    progressInCycle,
    remainingToNextYes,
  };
}

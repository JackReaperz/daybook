import type { AdvisorSettings, Lead } from '../types';

export interface ActivityMetrics {
  callsToday: number;
  callsThisWeek: number;
  picsReachedWeek: number;
  infoSentWeek: number;
  apptsBookedWeek: number;
  totalAppts: number;
  streakDays: number;
  callToPicPct: number;
  picToApptPct: number;
}

function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function computeActivityMetrics(
  leads: Lead[],
  now: Date = new Date(),
): ActivityMetrics {
  const todayKey = toDayKey(now);
  const sevenDaysAgo = now.getTime() - 7 * 86_400_000;
  const activeDays = new Set<string>();

  let callsToday = 0;
  let callsThisWeek = 0;
  let picsReachedWeek = 0;
  let infoSentWeek = 0;
  let apptsBookedWeek = 0;

  for (const lead of leads) {
    for (const entry of lead.callLog ?? []) {
      const ts = Date.parse(entry.at);
      if (Number.isNaN(ts)) continue;
      const dKey = toDayKey(new Date(ts));
      activeDays.add(dKey);

      if (dKey === todayKey) {
        callsToday += 1;
      }
      if (ts >= sevenDaysAgo) {
        callsThisWeek += 1;
        if (entry.outcome === 'pic_spoke') picsReachedWeek += 1;
        if (entry.outcome === 'wa_sent') infoSentWeek += 1;
        if (entry.outcome === 'booked') apptsBookedWeek += 1;
      }
    }
  }

  let streakDays = 0;
  const cursor = new Date(now);
  // Sunday Streak Freeze: if today has no calls yet, check starting from yesterday (or Saturday if Sunday)
  if (!activeDays.has(toDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let guard = 0;
  while (guard < 365) {
    guard += 1;
    const key = toDayKey(cursor);
    if (activeDays.has(key)) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }
    // Protect Sundays automatically (day === 0) without breaking streak
    if (cursor.getDay() === 0 && streakDays > 0) {
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }
    break;
  }

  const callToPicPct =
    callsThisWeek > 0 ? Math.round((picsReachedWeek / callsThisWeek) * 100) : 0;
  const picToApptPct =
    picsReachedWeek > 0 ? Math.round((apptsBookedWeek / picsReachedWeek) * 100) : 0;

  return {
    callsToday,
    callsThisWeek,
    picsReachedWeek,
    infoSentWeek,
    apptsBookedWeek,
    totalAppts: leads.filter((l) => l.stage === 'appt').length,
    streakDays,
    callToPicPct,
    picToApptPct,
  };
}

export interface DayActivityCell {
  dateKey: string;
  label: string;
  dayShort: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  isSunday: boolean;
  isToday: boolean;
}

export function buildDailyActivitySeries(
  leads: Lead[],
  days: number,
  dailyGoal = 10,
  now: Date = new Date(),
): DayActivityCell[] {
  const counts = new Map<string, number>();
  for (const lead of leads) {
    for (const entry of lead.callLog ?? []) {
      const ts = Date.parse(entry.at);
      if (Number.isNaN(ts)) continue;
      const key = toDayKey(new Date(ts));
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const todayKey = toDayKey(now);
  const cells: DayActivityCell[] = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = toDayKey(d);
    const count = counts.get(key) ?? 0;
    const ratio = count / Math.max(1, dailyGoal);
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : ratio < 0.35 ? 1 : ratio < 0.7 ? 2 : ratio < 1 ? 3 : 4;

    cells.push({
      dateKey: key,
      label: d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }),
      dayShort: dayNames[d.getDay()] ?? '?',
      count,
      level,
      isSunday: d.getDay() === 0,
      isToday: key === todayKey,
    });
  }

  return cells;
}

export function computeLongestStreak(leads: Lead[]): number {
  const activeDays = new Set<string>();
  for (const lead of leads) {
    for (const entry of lead.callLog ?? []) {
      const ts = Date.parse(entry.at);
      if (!Number.isNaN(ts)) activeDays.add(toDayKey(new Date(ts)));
    }
  }
  const sorted = Array.from(activeDays).sort();
  if (sorted.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00`);
    const cur = new Date(`${sorted[i]}T00:00:00`);
    const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000);
    // Allow 1-day gap if that skipped day was Sunday (Sunday Streak Freeze)
    const skippedSunday =
      diffDays === 2 && new Date(prev.getTime() + 86_400_000).getDay() === 0;
    if (diffDays === 1 || skippedSunday) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

export function formatWhatsAppScorecard(
  leads: Lead[],
  settings: AdvisorSettings,
  now: Date = new Date(),
): string {
  const m = computeActivityMetrics(leads, now);
  const dateLabel = now.toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const advisor = settings.advisorName.trim() || 'Advisor';
  const agency = settings.agencyName.trim() || 'Great Eastern Takaful';

  return [
    `*Lead Machine Activity Report (${dateLabel})*`,
    `${advisor} | ${agency}`,
    '',
    `Calls Today: ${m.callsToday} / ${settings.dailyCallGoal}`,
    `Calls (7d): ${m.callsThisWeek}`,
    `PICs Reached (7d): ${m.picsReachedWeek} (${m.callToPicPct}% of calls)`,
    `Info / WA Sent (7d): ${m.infoSentWeek}`,
    `Appointments: ${m.totalAppts} / ${settings.weeklyGoal} weekly goal (${m.picToApptPct}% of PICs)`,
    `Active Streak: ${m.streakDays} day${m.streakDays === 1 ? '' : 's'}`,
    `Active Pipeline: ${leads.filter((l) => l.stage !== 'dead' && !l.doNotCall).length} leads`,
  ].join('\n');
}

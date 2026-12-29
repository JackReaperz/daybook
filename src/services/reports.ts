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

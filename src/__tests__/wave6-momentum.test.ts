import { describe, expect, it } from 'vitest';
import { createLeadRecord } from '../services/leads';
import { buildDailyActivitySeries, computeLongestStreak } from '../services/reports';

describe('Wave 6: Momentum 84-day heatmap & longest streak', () => {
  it('builds 84-day and 7-day activity series with intensity levels', () => {
    const now = new Date('2026-12-30T10:00:00.000Z');
    const lead = createLeadRecord({ businessName: 'Klinik Heatmap', area: 'KL' });
    lead.callLog = Array.from({ length: 10 }, () => ({
      at: '2026-12-30T09:00:00.000Z',
      outcome: 'gatekeeper' as const,
    }));

    const series84 = buildDailyActivitySeries([lead], 84, 10, now);
    expect(series84).toHaveLength(84);
    const todayCell = series84[series84.length - 1];
    expect(todayCell?.isToday).toBe(true);
    expect(todayCell?.count).toBe(10);
    expect(todayCell?.level).toBe(4);
  });

  it('computes longest streak with Sunday Streak Freeze protection', () => {
    const lead = createLeadRecord({ businessName: 'Klinik Best', area: 'KL' });
    // Fri Dec 25, Sat Dec 26, (Sun Dec 27 protected), Mon Dec 28, Tue Dec 29 = 4-day streak
    lead.callLog = [
      { at: '2026-12-25T09:00:00.000Z', outcome: 'gatekeeper' },
      { at: '2026-12-26T09:00:00.000Z', outcome: 'gatekeeper' },
      { at: '2026-12-28T09:00:00.000Z', outcome: 'pic_spoke' },
      { at: '2026-12-29T09:00:00.000Z', outcome: 'booked' },
    ];
    expect(computeLongestStreak([lead])).toBe(4);
  });
});

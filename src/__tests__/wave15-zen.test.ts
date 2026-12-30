import { describe, expect, it } from 'vitest';
import { getDailyZenQuote, ZEN_BACKDROPS } from '../services/zen';
import { ZEN_SKIP_WAIT_SECONDS } from '../ui/zen-launchpad';

describe('Wave 15 v7.0 Momentum Zen Launchpad & 10-Second Friction Gate', () => {
  it('enforces a 10-second productive friction wait before skipping to Today dashboard', () => {
    expect(ZEN_SKIP_WAIT_SECONDS).toBe(10);
  });

  it('provides Malaysian nature Zen backdrop presets and daily quotes across EN, BM, and Manglish', () => {
    expect(ZEN_BACKDROPS.length).toBeGreaterThanOrEqual(4);
    expect(ZEN_BACKDROPS.some((b) => b.location.includes('Mulu'))).toBe(true);

    for (const lang of ['en', 'bm', 'manglish'] as const) {
      const q = getDailyZenQuote(lang, new Date('2026-12-30T08:00:00Z'));
      expect(q.length).toBeGreaterThan(15);
      expect(q).not.toContain('\u2014');
    }
  });
});

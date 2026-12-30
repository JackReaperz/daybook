import { describe, expect, it } from 'vitest';
import { getLocalizedObjections } from '../data/objections';
import { ZEN_BACKDROPS } from '../services/zen';
import { renderAppShellHtml } from '../ui/shell';
import { DEFAULT_ADVISOR_SETTINGS } from '../db';

describe('Wave 16 v7.1 Zen Photography, Zen Call Cockpit & 12-Objection Deck', () => {
  it('provides 12 localized Malaysian Takaful objections across EN, BM, and Manglish with zero em dashes', () => {
    for (const lang of ['en', 'bm', 'manglish'] as const) {
      const deck = getLocalizedObjections(lang);
      expect(deck).toHaveLength(12);
      for (const item of deck) {
        expect(item.chip.length).toBeGreaterThan(3);
        expect(item.rebuttal.length).toBeGreaterThan(20);
        expect(item.analyticsTag.length).toBeGreaterThan(3);
        expect(item.rebuttal).not.toContain('\u2014');
      }
    }
  });

  it('wires real local scenic photography paths for Zen Malaysian backdrops', () => {
    const withPhotos = ZEN_BACKDROPS.filter((b) => Boolean(b.imageUrl));
    expect(withPhotos.length).toBeGreaterThanOrEqual(3);
    expect(withPhotos.some((b) => b.imageUrl === './zen/mulu.jpg')).toBe(true);
  });

  it('moves JSON backup icons out of Top Dock and exposes a 1-click Zen pill everywhere', () => {
    const html = renderAppShellHtml({
      page: 'pipeline',
      leads: [],
      settings: DEFAULT_ADVISOR_SETTINGS,
    });
    expect(html).toContain('id="top-zen-btn"');
    expect(html).not.toContain('id="top-export-json"');
    expect(html).not.toContain('id="top-import-json"');
  });
});

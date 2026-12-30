import { describe, expect, it } from 'vitest';
import { getUiCopy, t, type UiLang } from '../services/i18n';

describe('Wave 12 v6.2 Full-App EN / BM / Manglish i18n', () => {
  it('provides complete non-empty UI dictionaries for EN, BM, and Manglish with zero em dashes', () => {
    const langs: UiLang[] = ['en', 'bm', 'manglish'];
    const enKeys = Object.keys(getUiCopy('en'));

    for (const lang of langs) {
      const copy = getUiCopy(lang);
      expect(Object.keys(copy)).toEqual(enKeys);
      for (const val of Object.values(copy)) {
        expect(typeof val).toBe('string');
        expect(val.trim().length).toBeGreaterThan(0);
        expect(val).not.toContain('\u2014');
      }
    }
  });

  it('switches key navigation, dashboard, and dossier labels distinctly across languages', () => {
    expect(t('navToday', 'en')).toBe('Today');
    expect(t('navToday', 'bm')).toBe('Hari Ini');
    expect(t('navPipeline', 'bm')).toBe('Senarai');
    expect(t('backToPipeline', 'bm')).toBe('Kembali ke Senarai');
    expect(t('jumpSearch', 'manglish')).toBe('Cari cepat...');
    expect(t('searchArea', 'bm')).toBe('Cari Kawasan Ini');
  });
});

import { describe, expect, it } from 'vitest';
import { BUSINESS_CATEGORIES } from '../data/categories';
import { buildColdEmailMailto, THEME_OPTIONS } from '../services/theme';
import type { Lead } from '../types';
import { groupLeadsByCalendarDay, toDayKey } from '../ui/calendar';

describe('Wave 8 - Themes, Categories, Calendar & Cold Email', () => {
  it('exposes 12 curated open-source theme presets covering both dark and light modes', () => {
    expect(THEME_OPTIONS).toHaveLength(12);
    expect(THEME_OPTIONS.filter((t) => t.mode === 'dark')).toHaveLength(7);
    expect(THEME_OPTIONS.filter((t) => t.mode === 'light')).toHaveLength(5);
  });

  it('includes 23 Malaysian business categories with OSM tags for high-density niches', () => {
    expect(BUSINESS_CATEGORIES.length).toBeGreaterThanOrEqual(23);
    const keys = new Set(BUSINESS_CATEGORIES.map((c) => c.key));
    expect(keys.has('hardware')).toBe(true);
    expect(keys.has('bakery')).toBe(true);
    expect(keys.has('furniture')).toBe(true);
    expect(keys.has('logistics')).toBe(true);
  });

  it('builds a clean mailto link for landline-only or email-available businesses', () => {
    const href = buildColdEmailMailto({
      email: 'owner@example.com',
      businessName: 'Klinik Contoh',
      picName: 'Dr. Ali',
      advisorName: 'Jay',
      advisorPhone: '',
      agencyName: 'Great Eastern Takaful',
    });
    expect(href.startsWith('mailto:owner%40example.com?subject=')).toBe(true);
    expect(href).toContain('Klinik%20Contoh');
  });

  it('groups scheduled leads accurately by local calendar day key', () => {
    const sampleDate = new Date(2026, 11, 30, 10, 0, 0);
    const key = toDayKey(sampleDate);
    const lead = {
      id: 'c-1',
      businessName: 'Dental KL',
      stage: 'appt',
      nextFollowUpAt: sampleDate.toISOString(),
      lastContact: null,
      createdAt: sampleDate.toISOString(),
    } as Lead;
    const grouped = groupLeadsByCalendarDay([lead]);
    expect(grouped.get(key)?.length).toBe(1);
  });
});

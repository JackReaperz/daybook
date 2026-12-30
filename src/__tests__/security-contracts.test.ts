import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { BUSINESS_CATEGORIES } from '../data/categories';
import { DEFAULT_TONE_BY_CATEGORY } from '../data/playbooks';
import { PIPELINE_STAGES } from '../data/stages';
import { esc, escAttr, safeUrl } from '../html-utils';
import { BackupBundleSchema, CategoryKeySchema, LeadStageSchema } from '../schemas';
import { exportLeadsToCsv, mapCsvRowsToLeads, sanitizeCsvCell } from '../services/csv';
import { isNewerVersion } from '../services/updater';
import type { Lead } from '../types';
import { buildCalendarMonthCells } from '../ui/calendar';
import { APP_VERSION } from '../version';

describe('Security Fuzz & Schema-Sync Contract Tests', () => {
  it('neutralizes CSV formula injection payloads on export', () => {
    expect(sanitizeCsvCell('=HYPERLINK("https://evil.example.com","click")')).toBe(
      '\'=HYPERLINK("https://evil.example.com","click")',
    );
    expect(sanitizeCsvCell('+cmd|"/C calc"!A0')).toBe('\'+cmd|"/C calc"!A0');
    expect(sanitizeCsvCell('-2+3')).toBe('\'-2+3');
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe('\'@SUM(A1:A2)');
    expect(sanitizeCsvCell('Klinik Dr. Ahmad')).toBe('Klinik Dr. Ahmad');

    const csv = exportLeadsToCsv([
      {
        id: 'sec-1',
        businessName: '=1+1',
        picName: '@admin',
        phone: '',
        phoneNormalized: '',
        email: '',
        address: '',
        area: 'KL',
        lat: null,
        lng: null,
        category: 'clinic',
        stage: 'cold',
        notes: '+payload',
        mapsUrl: '',
        website: '',
        source: 'manual',
        lastContact: null,
        nextFollowUpAt: null,
        callCount: 0,
        callLog: [],
        usedPrepQuestions: [],
        doNotCall: false,
        referredBy: '',
        lifeEvent: '',
        fna: {
          dependants: '',
          monthlyProtect: '',
          existingCoverage: '',
          comfortBudget: '',
          decisionMaker: '',
          gapAgreed: false,
          budgetCleared: false,
          decisionMakerAligned: false,
          gapNote: '',
        },
        submissionStatus: 'none',
        createdAt: '2026-12-30T00:00:00.000Z',
        dedupeKey: 'sec|kl',
      } as Lead,
    ]);
    expect(csv).toContain("\"'=1+1\"");
    expect(csv).toContain("\"'@admin\"");
    expect(csv).toContain("\"'+payload\"");
  });

  it('blocks adversarial XSS and javascript/data URL injection payloads', () => {
    const xss = '<img src=x onerror="alert(1)">`';
    expect(esc(xss)).not.toContain('<img');
    expect(escAttr(xss)).not.toContain('`');
    expect(safeUrl('javascript:alert(1)')).toBe('');
    expect(safeUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(safeUrl('vbscript:msgbox(1)')).toBe('');
    expect(safeUrl('https://example.com/path')).toBe('https://example.com/path');
    expect(safeUrl('mailto:test@example.com')).toBe('mailto:test@example.com');
  });

  it('keeps CSV import, Valibot schemas, and Playbook tone maps 100% synced with master categories & stages', () => {
    for (const cat of BUSINESS_CATEGORIES) {
      expect(() => v.parse(CategoryKeySchema, cat.key)).not.toThrow();
      expect(DEFAULT_TONE_BY_CATEGORY[cat.key]).toBeDefined();
      const mapped = mapCsvRowsToLeads(
        [{ BusinessName: `Test ${cat.key}`, Category: cat.key, Stage: 'client' }],
        { businessName: 'BusinessName', category: 'Category', stage: 'Stage' },
      );
      expect(mapped[0]?.category).toBe(cat.key);
      expect(mapped[0]?.stage).toBe('client');
    }

    for (const st of PIPELINE_STAGES) {
      expect(() => v.parse(LeadStageSchema, st.key)).not.toThrow();
    }
  });

  it('always renders 42 calendar cells so 6-week months never clip Day 30 or 31', () => {
    // August 2026 starts on Saturday and has 31 days (spans 6 calendar rows Mon-Sun)
    const cells = buildCalendarMonthCells(2026, 7, new Map());
    expect(cells).toHaveLength(42);
    const inMonthDays = cells.filter((c) => c.inMonth).map((c) => c.dayNum);
    expect(inMonthDays).toContain(1);
    expect(inMonthDays).toContain(31);
    expect(inMonthDays).toHaveLength(31);
  });

  it('validates backup bundles with optional v5 uiPrefs preserved', () => {
    const bundle = v.parse(BackupBundleSchema, {
      version: 3,
      exportedAt: '2026-12-30T00:00:00.000Z',
      leads: [],
      templates: [],
      uiPrefs: {
        themePreset: 'icon-teal',
        containerStyle: 'hairline',
        workday: { startHour: 9, startMin: 0, endHour: 18, endMin: 0 },
        cockpitChips: { workdayWatch: true, inlineCalendar: true },
      },
    });
    expect(bundle.uiPrefs?.themePreset).toBe('icon-teal');
    expect(bundle.uiPrefs?.containerStyle).toBe('hairline');
  });

  it('compares semver updates accurately and keeps public/version.json synced with APP_VERSION', () => {
    expect(isNewerVersion('5.2.1', '5.2.0')).toBe(true);
    expect(isNewerVersion('6.0.0', '5.9.9')).toBe(true);
    expect(isNewerVersion('5.2.0', '5.2.0')).toBe(false);
    expect(isNewerVersion('5.1.9', '5.2.0')).toBe(false);

    const verJson = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/version.json'), 'utf8'),
    ) as { version: string };
    expect(verJson.version).toBe(APP_VERSION);
  });
});

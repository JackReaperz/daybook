import { describe, expect, it } from 'vitest';
import { renderScriptTemplate } from '../data';
import { getPlaybookScripts } from '../data/playbooks';
import { DEFAULT_ADVISOR_SETTINGS } from '../db';
import { createLeadRecord } from '../services/leads';
import { normalizeMyPhone } from '../services/phone';
import { computeActivityMetrics, formatWhatsAppScorecard } from '../services/reports';

describe('Wave 4: Landline vs Mobile detection', () => {
  it('distinguishes Malaysian 01X mobile numbers from 03 landlines', () => {
    const landline = normalizeMyPhone('03-2141 0000');
    expect(landline.isValid).toBe(true);
    expect(landline.isMobile).toBe(false);

    const mobile = normalizeMyPhone('012-000 0000');
    expect(mobile.isMobile).toBe(true);
  });
});

describe('Wave 4: Natural English/BM fallbacks & Industry Challenger hooks', () => {
  it('never renders Dr. Tuan/Puan or duplicate Dr. Dr.', () => {
    const emptyPic = { businessName: 'Bright Dental', picName: '', area: 'KL' };
    const enOut = renderScriptTemplate('Good morning Dr. [Name]. Hi [Name]!', emptyPic, DEFAULT_ADVISOR_SETTINGS);
    expect(enOut).toBe('Good morning Doctor. Hi there!');
    expect(enOut).not.toContain('Tuan/Puan');

    const alreadyDr = { businessName: 'Bright Dental', picName: 'Dr. Lim', area: 'KL' };
    const dedupDr = renderScriptTemplate('Good morning Dr. [Name].', alreadyDr, DEFAULT_ADVISOR_SETTINGS);
    expect(dedupDr).toBe('Good morning Dr. Lim.');
  });

  it('keeps industry-specific Challenger hooks across BM, EN, and Manglish', () => {
    const dentalEn = getPlaybookScripts('en', undefined, false, 'dental');
    expect(dentalEn.pic.toLowerCase()).toContain('hand or wrist injury');

    const dentalBm = getPlaybookScripts('bm', undefined, false, 'dental');
    expect(dentalBm.pic.toLowerCase()).toContain('tangan');

    const lawEn = getPlaybookScripts('en', undefined, false, 'lawfirm');
    expect(lawEn.pic.toLowerCase()).toContain('billable hours');
  });
});

describe('Wave 4: Leader Scorecard conversion ratios', () => {
  it('calculates Call -> PIC % and PIC -> Appt % accurately', () => {
    const now = new Date('2026-12-30T10:00:00.000Z');
    const today = '2026-12-30T09:00:00.000Z';
    const lead = createLeadRecord({ businessName: 'Klinik Ratio', area: 'KL', stage: 'appt' });
    lead.callLog = [
      { at: today, outcome: 'no_answer' },
      { at: today, outcome: 'gatekeeper' },
      { at: today, outcome: 'pic_spoke' },
      { at: today, outcome: 'booked' },
    ];

    const metrics = computeActivityMetrics([lead], now);
    expect(metrics.callToPicPct).toBe(25);
    expect(metrics.picToApptPct).toBe(100);

    const wa = formatWhatsAppScorecard([lead], DEFAULT_ADVISOR_SETTINGS, now);
    expect(wa).toContain('25% of calls');
    expect(wa).toContain('100% of PICs');
  });
});

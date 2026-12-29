import { describe, expect, it } from 'vitest';
import { DEFAULT_TEMPLATES } from '../data';
import { QUICK_OBJECTIONS } from '../data/objections';
import { DEFAULT_ADVISOR_SETTINGS } from '../db';
import { createLeadRecord } from '../services/leads';
import { serializePlaybookPack, serializeTerritoryPack } from '../services/packs';
import { computeActivityMetrics, formatWhatsAppScorecard } from '../services/reports';

describe('Wave 2: Activity metrics, streak, and WhatsApp Leader Scorecard', () => {
  it('computes daily calls, 7-day outcomes, multi-day streak, and formats WA report', () => {
    const now = new Date('2026-12-30T10:00:00.000Z');
    const yesterday = new Date('2026-12-29T10:00:00.000Z').toISOString();
    const today = new Date('2026-12-30T09:00:00.000Z').toISOString();

    const lead = createLeadRecord({
      businessName: 'Klinik Contoh',
      area: 'Wangsa Maju',
      phone: '03-2141 0000',
      stage: 'appt',
    });
    lead.callCount = 3;
    lead.callLog = [
      { at: today, outcome: 'booked' },
      { at: today, outcome: 'pic_spoke' },
      { at: yesterday, outcome: 'wa_sent' },
    ];

    const metrics = computeActivityMetrics([lead], now);
    expect(metrics.callsToday).toBe(2);
    expect(metrics.callsThisWeek).toBe(3);
    expect(metrics.picsReachedWeek).toBe(1);
    expect(metrics.infoSentWeek).toBe(1);
    expect(metrics.apptsBookedWeek).toBe(1);
    expect(metrics.streakDays).toBe(2);

    const report = formatWhatsAppScorecard(
      [lead],
      { ...DEFAULT_ADVISOR_SETTINGS, advisorName: 'Advisor Test', agencyName: 'Icon Legacy' },
      now,
    );
    expect(report).toContain('Advisor Test | Icon Legacy');
    expect(report).toContain('Calls Today: 2 / 10');
    expect(report).toContain('Active Streak: 2 days');
    expect(report.includes('\u2014')).toBe(false);
  });
});

describe('Wave 2: Leader Pack serialization & DNC sanitization', () => {
  it('exports playbook-only packs and strips notes, call logs, and DNC leads from territory packs', () => {
    const playbookJson = serializePlaybookPack(DEFAULT_TEMPLATES);
    const parsedPlaybook = JSON.parse(playbookJson) as { packType: string; templates: unknown[] };
    expect(parsedPlaybook.packType).toBe('playbooks');
    expect(parsedPlaybook.templates.length).toBe(DEFAULT_TEMPLATES.length);

    const activeLead = createLeadRecord({
      businessName: 'Klinik Aktif',
      area: 'KL',
      notes: 'Private client note',
      stage: 'pic',
    });
    activeLead.callCount = 2;

    const dncLead = createLeadRecord({
      businessName: 'Klinik DNC',
      area: 'KL',
    });
    dncLead.doNotCall = true;

    const territoryJson = serializeTerritoryPack([activeLead, dncLead], 'KL Clinics');
    const parsedTerritory = JSON.parse(territoryJson) as {
      packType: string;
      leads: Array<{ businessName: string; stage: string; notes: string; callCount: number }>;
    };

    expect(parsedTerritory.packType).toBe('territory');
    expect(parsedTerritory.leads).toHaveLength(1);
    expect(parsedTerritory.leads[0]?.businessName).toBe('Klinik Aktif');
    expect(parsedTerritory.leads[0]?.stage).toBe('cold');
    expect(parsedTerritory.leads[0]?.notes).toBe('');
    expect(parsedTerritory.leads[0]?.callCount).toBe(0);
  });

  it('keeps live objection rebuttals free of em dashes', () => {
    expect(QUICK_OBJECTIONS.length).toBeGreaterThanOrEqual(4);
    expect(JSON.stringify(QUICK_OBJECTIONS).includes('\u2014')).toBe(false);
  });
});

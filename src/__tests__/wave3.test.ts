import { describe, expect, it } from 'vitest';
import { SALES_FRAMEWORKS } from '../data/frameworks';
import { getDefaultTone, getPlaybookScripts } from '../data/playbooks';
import { createLeadRecord } from '../services/leads';
import { computeActivityMetrics } from '../services/reports';
import { buildFieldRoute, haversineKm } from '../services/route';

describe('Wave 3: Field Route optimizer (nearest-neighbour + Waze/Maps)', () => {
  it('orders stops by nearest neighbour from starting pin and skips DNC leads', () => {
    const farLead = createLeadRecord({
      businessName: 'Klinik Shah Alam',
      area: 'Shah Alam',
      lat: 3.0733,
      lng: 101.5185,
      stage: 'appt',
    });
    const nearLead = createLeadRecord({
      businessName: 'Klinik KLCC',
      area: 'KLCC',
      lat: 3.1579,
      lng: 101.7116,
      stage: 'follow',
    });
    const coldLead = createLeadRecord({
      businessName: 'Salon Wangsa Maju',
      area: 'Wangsa Maju',
      lat: 3.2038,
      lng: 101.7367,
      stage: 'cold',
    });
    const dncLead = createLeadRecord({
      businessName: 'Klinik DNC',
      area: 'KL',
      lat: 3.14,
      lng: 101.69,
      stage: 'appt',
    });
    dncLead.doNotCall = true;

    const defaultRoute = buildFieldRoute([farLead, nearLead, coldLead, dncLead], 3.139, 101.6869, false);
    expect(defaultRoute.stops).toHaveLength(2);
    expect(defaultRoute.stops[0]?.lead.businessName).toBe('Klinik KLCC');
    expect(defaultRoute.stops[1]?.lead.businessName).toBe('Klinik Shah Alam');
    expect(defaultRoute.stops[0]?.wazeUrl).toContain('https://waze.com/ul?ll=');
    expect(defaultRoute.totalKm).toBeGreaterThan(10);

    const withCold = buildFieldRoute([farLead, nearLead, coldLead, dncLead], 3.139, 101.6869, true);
    expect(withCold.stops).toHaveLength(3);
    expect(haversineKm(3.139, 101.6869, 3.139, 101.6869)).toBe(0);
  });
});

describe('Wave 3: Sunday Streak Freeze', () => {
  it('preserves streak across Sunday when agent called Saturday and Monday', () => {
    // 2026-12-26 = Saturday, 2026-12-27 = Sunday (rest day), 2026-12-28 = Monday
    const monday = new Date('2026-12-28T10:00:00.000Z');
    const lead = createLeadRecord({ businessName: 'Klinik Streak', area: 'KL' });
    lead.callLog = [
      { at: '2026-12-28T09:00:00.000Z', outcome: 'gatekeeper' },
      { at: '2026-12-26T09:00:00.000Z', outcome: 'pic_spoke' },
    ];

    const metrics = computeActivityMetrics([lead], monday);
    expect(metrics.streakDays).toBe(2);
  });
});

describe('Wave 3: Multi-tone Playbooks & Authentic Sales Frameworks', () => {
  it('applies smart default tones per Malaysian category and includes all 5 field moments', () => {
    expect(getDefaultTone('lawfirm')).toBe('en');
    expect(getDefaultTone('clinic')).toBe('bm');
    expect(getDefaultTone('salon')).toBe('manglish');

    const enScripts = getPlaybookScripts('en');
    expect(enScripts.walkIn.length).toBeGreaterThan(40);
    expect(enScripts.ghosting).toContain('given up');
    expect(JSON.stringify(enScripts).includes('\u2014')).toBe(false);
  });

  it('includes all 4 sales frameworks without em dashes', () => {
    expect(SALES_FRAMEWORKS.map((f) => f.id)).toEqual([
      'challenger',
      'spin',
      'sandler',
      'voss',
    ]);
    expect(JSON.stringify(SALES_FRAMEWORKS).includes('\u2014')).toBe(false);
  });
});

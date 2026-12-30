import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { BackupUiPrefsSchema } from '../schemas';
import {
  compilePipelineIntelligence,
  detectObjectionTagFromText,
  getLeadFnaSummaryBadges,
} from '../services/analytics';
import { createLeadRecord } from '../services/leads';
import { setContainerStyle } from '../services/theme';

describe('Wave 11 v6.1 Call Intelligence, Objections & Surface Styles', () => {
  it('detects common Malaysian EN/BM/Manglish objections from free-text notes', () => {
    expect(detectObjectionTagFromText('Boss said dah ada ejen already')).toBe('Already have agent / policy');
    expect(detectObjectionTagFromText('Too busy right now, call later')).toBe('Too busy / call later');
    expect(detectObjectionTagFromText('Ask me to send WA brochure first')).toBe('Send WhatsApp / brochure');
    expect(detectObjectionTagFromText('Need to ask wife first')).toBe('Need to ask spouse / partner');
    expect(detectObjectionTagFromText('Bajet tight this month')).toBe('No budget / expensive');
    expect(detectObjectionTagFromText('Friendly chat, wants quote')).toBeNull();
  });

  it('auto-compiles category calling breakdown, top objections, and prospect quotes', () => {
    const clinic1 = createLeadRecord({
      businessName: 'Klinik Harmoni',
      category: 'clinic',
      stage: 'appt',
      notes: 'Interested in medical card for family',
    });
    clinic1.callCount = 2;
    clinic1.callLog = [
      { at: '2026-12-29T10:00:00.000Z', outcome: 'gatekeeper', objectionTag: 'Gatekeeper blocked', note: 'Doctor with patient' },
      { at: '2026-12-30T10:00:00.000Z', outcome: 'booked', note: 'Booked Thursday 2pm' },
    ];

    const clinic2 = createLeadRecord({
      businessName: 'Klinik Sentosa',
      category: 'clinic',
      stage: 'cold',
    });

    const dental1 = createLeadRecord({
      businessName: 'Dental Care Ampang',
      category: 'dental',
      stage: 'info',
      notes: 'Already have agent but open to compare',
    });
    dental1.callCount = 1;
    dental1.callLog = [
      { at: '2026-12-30T09:00:00.000Z', outcome: 'wa_sent', objectionTag: 'Already have agent / policy', note: 'Asked to WA summary' },
    ];

    const intel = compilePipelineIntelligence([clinic1, clinic2, dental1]);
    expect(intel.totalLeads).toBe(3);
    expect(intel.calledLeads).toBe(2);
    expect(intel.uncalledLeads).toBe(1);
    expect(intel.bookedCount).toBe(1);
    expect(intel.connectRatePct).toBe(100);

    const clinicStat = intel.byCategory.find((c) => c.category === 'clinic');
    expect(clinicStat?.total).toBe(2);
    expect(clinicStat?.called).toBe(1);
    expect(clinicStat?.uncalled).toBe(1);
    expect(clinicStat?.booked).toBe(1);

    expect(intel.topObjections.length).toBeGreaterThanOrEqual(2);
    expect(intel.recentQuotes.length).toBeGreaterThanOrEqual(3);
  });

  it('builds compact Fact-Find summary badges for Pipeline rows', () => {
    const lead = createLeadRecord({ businessName: 'Test Biz', category: 'clinic' });
    lead.fna = {
      ...lead.fna,
      primaryGoal: 'Medical Card',
      monthlyProtect: 'RM3k-4.5k',
      comfortBudget: 'RM150-250',
      gapAgreed: true,
      budgetCleared: true,
    };
    const badges = getLeadFnaSummaryBadges(lead);
    expect(badges).toEqual(['Medical Card', 'Inc RM3k-4.5k', 'Bgt RM150-250', 'Ready 2/3']);
  });

  it('supports hairline, bento (Tactile), and glass surface styles in theme and backup schema', () => {
    expect(setContainerStyle('glass')).toBe('glass');
    expect(setContainerStyle('bento')).toBe('bento');
    expect(setContainerStyle('hairline')).toBe('hairline');
    const parsed = v.parse(BackupUiPrefsSchema, { containerStyle: 'glass', cockpitMode: 'rookie' });
    expect(parsed.containerStyle).toBe('glass');
  });
});

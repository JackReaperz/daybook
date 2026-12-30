import { describe, expect, it } from 'vitest';
import {
  computeRejectionArmor,
  computeWorkdaySnapshot,
  getCoachWhisper,
  getLeadIntelGaps,
  getLeadRigState,
} from '../services/game-feel';
import type { Lead } from '../types';

function makeLead(overrides: Partial<Lead>): Lead {
  return {
    id: overrides.id ?? 'g-1',
    businessName: overrides.businessName ?? 'Klinik Contoh',
    picName: overrides.picName ?? '',
    phone: overrides.phone ?? '',
    phoneNormalized: '',
    email: overrides.email ?? '',
    address: '',
    area: 'Subang',
    lat: null,
    lng: null,
    category: 'clinic',
    stage: overrides.stage ?? 'cold',
    notes: '',
    mapsUrl: '',
    website: '',
    source: 'osm',
    lastContact: overrides.lastContact ?? null,
    nextFollowUpAt: overrides.nextFollowUpAt ?? null,
    callCount: 0,
    callLog: overrides.callLog ?? [],
    usedPrepQuestions: [],
    doNotCall: overrides.doNotCall ?? false,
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
    dedupeKey: 'klinik|subang',
  };
}

describe('Wave 9 - Diegetic Game-Designer Cockpit', () => {
  it('computes workday chronometer percentage accurately during active hours', () => {
    const midday = new Date(2026, 11, 30, 13, 30, 0);
    const snap = computeWorkdaySnapshot({ startHour: 9, startMin: 0, endHour: 18, endMin: 0 }, midday);
    expect(snap.status).toBe('active');
    expect(snap.pctElapsed).toBe(50);
    expect(snap.remainingText).toBe('4h 30m left');
  });

  it('classifies Dead Space RIG states and Outer Wilds intel gaps', () => {
    const overdue = makeLead({ stage: 'follow', nextFollowUpAt: '2026-01-01T00:00:00.000Z' });
    const hot = makeLead({ stage: 'appt', phone: '03-1111 2222', picName: 'Dr. Ali', email: 'ali@example.com' });
    expect(getLeadRigState(overdue, Date.parse('2026-12-30T00:00:00.000Z'))).toBe('overdue');
    expect(getLeadRigState(hot)).toBe('hot');

    const gaps = getLeadIntelGaps(overdue);
    expect(gaps.every((g) => !g.found)).toBe(true);
    const full = getLeadIntelGaps(hot);
    expect(full.every((g) => g.found)).toBe(true);
  });

  it('returns contextual Disco Elysium coach whisper and Hades Rejection Armor progress', () => {
    const landlineLead = makeLead({ phone: '03-2222 3333' });
    expect(getCoachWhisper(landlineLead).voice).toBe('VOSS');

    const armor = computeRejectionArmor([
      makeLead({
        callLog: [
          { at: '2026-12-30T01:00:00.000Z', outcome: 'no_answer' },
          { at: '2026-12-30T02:00:00.000Z', outcome: 'gatekeeper' },
          { at: '2026-12-30T03:00:00.000Z', outcome: 'not_interested' },
        ],
      }),
    ], 10);
    expect(armor.rejectionsCleared).toBe(3);
    expect(armor.remainingToNextYes).toBe(7);
  });
});

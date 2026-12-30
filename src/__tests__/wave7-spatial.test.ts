import { describe, expect, it } from 'vitest';
import { B2C_PLAYBOOKS } from '../data/b2c-playbooks';
import { ROLEPLAY_SCENARIOS } from '../data/roleplay';
import type { Lead } from '../types';
import { groupPipelineLeads, sortPipelineLeads } from '../ui/pipeline';

function makeLead(overrides: Partial<Lead>): Lead {
  return {
    id: overrides.id ?? 'l-1',
    businessName: overrides.businessName ?? 'Alpha Clinic',
    picName: '',
    phone: '',
    phoneNormalized: '',
    email: '',
    address: '',
    area: overrides.area ?? 'Subang',
    lat: null,
    lng: null,
    category: overrides.category ?? 'clinic',
    stage: overrides.stage ?? 'cold',
    notes: '',
    mapsUrl: '',
    website: '',
    source: 'manual',
    lastContact: null,
    nextFollowUpAt: overrides.nextFollowUpAt ?? null,
    callCount: overrides.callCount ?? 0,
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
    createdAt: overrides.createdAt ?? '2026-12-30T00:00:00.000Z',
    dedupeKey: 'alpha|subang',
  };
}

describe('Wave 7 - Spatial Redesign, B2C Playbooks & Pipeline Sort/Group', () => {
  it('provides 5 B2C Malaysian playbooks across BM, English, and Manglish', () => {
    expect(B2C_PLAYBOOKS.length).toBe(5);
    for (const pb of B2C_PLAYBOOKS) {
      expect(pb.scripts.bm.faceToFace.length).toBeGreaterThan(20);
      expect(pb.scripts.en.whatsapp.length).toBeGreaterThan(20);
      expect(pb.scripts.manglish.ghosting.length).toBeGreaterThan(15);
    }
  });

  it('includes dedicated Face-to-Face roleplay scenarios alongside phone and walk-in', () => {
    const f2f = ROLEPLAY_SCENARIOS.filter((s) => s.channel === 'Face-to-Face');
    expect(f2f.length).toBeGreaterThanOrEqual(3);
  });

  it('sorts pipeline leads by business name and call count in both directions', () => {
    const leads = [
      makeLead({ id: '1', businessName: 'Zeta Dental', callCount: 3 }),
      makeLead({ id: '2', businessName: 'Alpha Clinic', callCount: 1 }),
    ];
    expect(sortPipelineLeads(leads, 'businessName', 'asc')[0]!.businessName).toBe('Alpha Clinic');
    expect(sortPipelineLeads(leads, 'businessName', 'desc')[0]!.businessName).toBe('Zeta Dental');
    expect(sortPipelineLeads(leads, 'calls', 'asc')[0]!.id).toBe('2');
    expect(sortPipelineLeads(leads, 'calls', 'desc')[0]!.id).toBe('1');
  });

  it('groups pipeline leads by area and by stage cleanly', () => {
    const leads = [
      makeLead({ id: '1', area: 'Wangsa Maju', stage: 'cold' }),
      makeLead({ id: '2', area: 'Subang', stage: 'pic' }),
      makeLead({ id: '3', area: 'Wangsa Maju', stage: 'pic' }),
    ];
    const byArea = groupPipelineLeads(leads, 'area');
    expect(byArea.length).toBe(2);
    expect(byArea.find((g) => g.label === 'Wangsa Maju')?.items.length).toBe(2);

    const byStage = groupPipelineLeads(leads, 'stage');
    expect(byStage.length).toBe(2);
  });
});

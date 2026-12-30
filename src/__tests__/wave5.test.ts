import { describe, expect, it } from 'vitest';
import * as v from 'valibot';
import {
  HUMAN_COACHING_FOCUS,
  LIFE_EVENT_TRIGGERS,
  ROLEPLAY_RUBRIC,
  ROLEPLAY_SCENARIOS,
  WARM_REFERRAL_ASK_SCRIPT,
} from '../data/roleplay';
import { LeadSchema } from '../schemas';
import { createLeadRecord } from '../services/leads';
import { computeRoleplayDebrief } from '../ui/roleplay';

describe('Wave 5: Warm Market, Referral lineage, and 1-tap Fact-Find schema', () => {
  it('creates warm/referral leads with default FNA and validates Closed Client stage', () => {
    const lead = createLeadRecord({
      businessName: 'Encik Hafiz',
      picName: 'Hafiz',
      referredBy: 'Dr. Ahmad',
      lifeEvent: 'New Baby',
      source: 'referral',
      stage: 'client',
    });

    expect(lead.stage).toBe('client');
    expect(lead.source).toBe('referral');
    expect(lead.referredBy).toBe('Dr. Ahmad');
    expect(lead.lifeEvent).toBe('New Baby');
    expect(lead.fna.gapAgreed).toBe(false);
    expect(lead.submissionStatus).toBe('none');

    const validated = v.parse(LeadSchema, lead);
    expect(validated.stage).toBe('client');
    expect(validated.referredBy).toBe('Dr. Ahmad');
  });
});

describe('Wave 5: Buddy Roleplay Dojo rubric & debrief', () => {
  it('computes Self vs Buddy totals and identifies the lowest skill to drill next', () => {
    const debrief = computeRoleplayDebrief(
      'Clinic Gatekeeper Wall',
      { composure: 4, spin: 3, reframe: 2, objection: 4, ask: 5 },
      { composure: 4, spin: 4, reframe: 2, objection: 3, ask: 4 },
    );

    expect(debrief.selfTotal).toBe(18);
    expect(debrief.buddyTotal).toBe(17);
    expect(debrief.maxTotal).toBe(25);
    expect(debrief.weakestSkillLabel).toBe('Reframe / Challenger Edge');
    expect(debrief.summaryText).toContain('Self Score: 18/25 | Buddy Score: 17/25');
  });

  it('keeps all roleplay scenarios, rubric, life events, and scripts free of em dashes', () => {
    expect(ROLEPLAY_SCENARIOS.length).toBeGreaterThanOrEqual(9);
    expect(ROLEPLAY_RUBRIC).toHaveLength(5);
    expect(LIFE_EVENT_TRIGGERS.length).toBeGreaterThanOrEqual(7);
    expect(HUMAN_COACHING_FOCUS.length).toBeGreaterThanOrEqual(4);

    const blob = JSON.stringify({
      ROLEPLAY_SCENARIOS,
      ROLEPLAY_RUBRIC,
      LIFE_EVENT_TRIGGERS,
      HUMAN_COACHING_FOCUS,
      WARM_REFERRAL_ASK_SCRIPT,
    });
    expect(blob.includes('\u2014')).toBe(false);
  });
});

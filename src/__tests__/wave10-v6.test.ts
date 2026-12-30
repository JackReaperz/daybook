import { describe, expect, it } from 'vitest';
import { WARM_REFERRAL_ASK_BY_LANG } from '../data/roleplay';
import { DEFAULT_FNA } from '../schemas';
import { getCoachWhisper, ROOKIE_CHIPS } from '../services/game-feel';
import type { Lead } from '../types';
import { formatFactFindSummary } from '../ui/drawer-fna';

describe('Wave 10 - Global Language Lock, Realistic FNA & Rookie Mode', () => {
  it('provides complete language-locked Coach Whispers across EN, BM, and Manglish', () => {
    const landlineLead = {
      id: 'w10-1',
      businessName: 'Klinik Contoh',
      phone: '03-1111 2222',
      stage: 'cold',
    } as Lead;

    const en = getCoachWhisper(landlineLead, 'en');
    const bm = getCoachWhisper(landlineLead, 'bm');
    const mg = getCoachWhisper(landlineLead, 'manglish');

    expect(en.cue).toContain('Landline only');
    expect(bm.cue).toContain('Talian pejabat');
    expect(mg.cue).toContain('receptionist');
  });

  it('provides language-locked Warm Referral Ask scripts in all 3 languages', () => {
    expect(WARM_REFERRAL_ASK_BY_LANG.en).toContain('Takaful certificate');
    expect(WARM_REFERRAL_ASK_BY_LANG.bm).toContain('sijil Takaful');
    expect(WARM_REFERRAL_ASK_BY_LANG.manglish).toContain('approved');
  });

  it('formats realistic Malaysian Fact-Find summaries cleanly with new underwriting fields', () => {
    const lead = {
      id: 'w10-2',
      businessName: 'Ahmad',
      picName: 'Ahmad',
      fna: {
        ...DEFAULT_FNA,
        primaryGoal: 'Medical Card',
        monthlyProtect: 'RM2,200/mo',
        comfortBudget: 'RM80-150',
        ageBand: '20-29',
        smoker: 'Non-Smoker',
        healthFlag: 'Healthy',
        gapNote: 'Needs personal medical card before switching jobs',
      },
    } as Lead;

    const summary = formatFactFindSummary(lead);
    expect(summary).toContain('RM2,200/mo');
    expect(summary).toContain('RM80-150');
    expect(summary).toContain('20-29');
    expect(summary).toContain('Non-Smoker');
  });

  it('keeps Rookie Simple Mode clean with only essential daily modules enabled', () => {
    expect(ROOKIE_CHIPS.inlineCalendar).toBe(true);
    expect(ROOKIE_CHIPS.quickDrop).toBe(true);
    expect(ROOKIE_CHIPS.workdayWatch).toBe(false);
    expect(ROOKIE_CHIPS.momentumBar).toBe(false);
    expect(ROOKIE_CHIPS.coachWhisper).toBe(false);
  });
});

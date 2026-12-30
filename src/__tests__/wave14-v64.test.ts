import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { FactFindSchema } from '../schemas';
import { getLeadFnaSummaryBadges } from '../services/analytics';
import { createLeadRecord } from '../services/leads';
import { renderAppShellHtml } from '../ui/shell';
import { DEFAULT_ADVISOR_SETTINGS } from '../db';

describe('Wave 14 v6.4 Integration Contracts: Dock, JPOS Handoff & Studio', () => {
  it('shows Rookie/Pro toggle ONLY on Today page and stacks Daybook version cleanly', () => {
    const todayHtml = renderAppShellHtml({
      page: 'today',
      leads: [],
      settings: DEFAULT_ADVISOR_SETTINGS,
    });
    expect(todayHtml).toContain('v4-brand-stack');
    expect(todayHtml).toContain('data-cockpit-mode="rookie"');
    expect(todayHtml).not.toContain('v4-date-chip');
    expect(todayHtml).not.toContain('top-runner-btn');

    const scoutHtml = renderAppShellHtml({
      page: 'scout',
      leads: [],
      settings: DEFAULT_ADVISOR_SETTINGS,
    });
    // Quick dock Rookie toggle is hidden on non-Today pages (still accessible inside palette menu)
    const quickBarMatch = scoutHtml.match(/<div class="v4-quick-toggles[\s\S]*?<\/div>\s*<div class="v4-util-capsule">/);
    expect(quickBarMatch?.[0]).not.toContain('data-cockpit-mode="rookie"');
  });

  it('tracks JPOS quotation handoff state in FactFindSchema and Pipeline badges', () => {
    const parsed = v.parse(FactFindSchema, { jposCreated: true, jposSent: true });
    expect(parsed.jposCreated).toBe(true);
    expect(parsed.jposSent).toBe(true);

    const lead = createLeadRecord({ businessName: 'Klinik Harapan', category: 'clinic' });
    lead.fna = { ...lead.fna, jposCreated: true, jposSent: false };
    expect(getLeadFnaSummaryBadges(lead)).toContain('JPOS Draft');

    lead.fna = { ...lead.fna, jposSent: true };
    expect(getLeadFnaSummaryBadges(lead)).toContain('JPOS Sent ✓');
  });
});

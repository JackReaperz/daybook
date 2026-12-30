import { describe, expect, it } from 'vitest';
import * as v from 'valibot';
import { esc, escAttr, safeUrl } from '../html-utils';
import {
  BUSINESS_CATEGORIES,
  DEFAULT_TEMPLATES,
  PIPELINE_STAGES,
  PREP_KITS,
  getPrepKitForCategory,
  renderScriptTemplate,
} from '../data';
import { AdvisorSettingsSchema, BackupBundleSchema, LeadSchema } from '../schemas';

describe('html-utils', () => {
  it('escapes HTML and attribute special characters', () => {
    expect(esc('<script>"alert(\'x\')&</script>')).toBe(
      '&lt;script&gt;&quot;alert(&#39;x&#39;)&amp;&lt;/script&gt;',
    );
    expect(escAttr('`test`')).toBe('&#96;test&#96;');
  });

  it('blocks unsafe URL schemes and allows safe protocols', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('');
    expect(safeUrl('https://example.com/clinic')).toBe('https://example.com/clinic');
    expect(safeUrl('tel:+60300000000')).toBe('tel:+60300000000');
  });
});

describe('migrated data integrity', () => {
  it('contains all 8 pipeline stages and 15 business categories', () => {
    expect(PIPELINE_STAGES.map((s) => s.key)).toEqual([
      'cold',
      'gate',
      'pic',
      'info',
      'follow',
      'appt',
      'client',
      'dead',
    ]);
    expect(BUSINESS_CATEGORIES.length).toBeGreaterThanOrEqual(23);
    expect(BUSINESS_CATEGORIES[0]?.key).toBe('clinic');
  });

  it('contains zero em dashes across templates and prep kits', () => {
    const serialized = JSON.stringify({
      BUSINESS_CATEGORIES,
      PIPELINE_STAGES,
      DEFAULT_TEMPLATES,
      PREP_KITS,
    });
    expect(serialized.includes('\u2014')).toBe(false);
  });

  it('interpolates advisor settings into scripts without hardcoded personal numbers', () => {
    const clinic = DEFAULT_TEMPLATES.find((t) => t.key === 'clinic');
    expect(clinic).toBeDefined();
    const rendered = renderScriptTemplate(
      clinic!.whatsapp,
      { businessName: 'Klinik Contoh', picName: 'Dr. Aina', area: 'KL' },
      { advisorName: 'Advisor Test', advisorPhone: '03-0000 0000', agencyName: 'Icon Legacy' },
    );
    expect(rendered).toContain('Dr. Aina');
    expect(rendered).toContain('Advisor Test | Icon Legacy');
    expect(rendered).toContain('03-0000 0000');
  });

  it('falls back to other prep kit for unmapped categories', () => {
    expect(getPrepKitForCategory('retail').category).toBe('other');
    expect(getPrepKitForCategory('clinic').questions).toHaveLength(5);
  });
});

describe('valibot schemas', () => {
  it('validates a lead and backup bundle', () => {
    const lead = v.parse(LeadSchema, {
      id: 'lead-1',
      businessName: 'Klinik Contoh',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    expect(lead.stage).toBe('cold');
    expect(lead.category).toBe('other');

    const settings = v.parse(AdvisorSettingsSchema, { id: 'advisor' });
    expect(settings.theme).toBe('light');

    const bundle = v.parse(BackupBundleSchema, {
      version: 3,
      exportedAt: '2026-01-01T00:00:00.000Z',
      leads: [lead],
      templates: DEFAULT_TEMPLATES,
      settings,
    });
    expect(bundle.leads).toHaveLength(1);
  });
});

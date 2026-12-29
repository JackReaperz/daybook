import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import * as v from 'valibot';
import { DEFAULT_TEMPLATES, renderScriptTemplate } from '../data';
import { PATCH_NOTES } from '../data/patch-notes';
import { BackupBundleSchema } from '../schemas';
import { serializeBackup } from '../services/backup';
import {
  detectCsvColumnMapping,
  exportLeadsToCsv,
  mapCsvRowsToLeads,
  parseCsvText,
} from '../services/csv';
import { deduplicateBatch } from '../services/dedupe';
import { createLeadRecord, searchLeads } from '../services/leads';
import { parseSmartPaste } from '../services/smart-paste';
import { APP_VERSION } from '../version';

describe('release version & patch notes sync (JPOS Studio standard)', () => {
  it('keeps package.json, APP_VERSION, PATCH_NOTES, and CHANGELOG.md in exact sync', () => {
    const root = process.cwd();
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
      version: string;
    };
    const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');

    expect(pkg.version).toBe(APP_VERSION);
    expect(PATCH_NOTES[0]?.version).toBe(APP_VERSION);
    expect(changelog).toContain(`## Patch v${APP_VERSION} (`);
    expect(changelog.includes('\u2014')).toBe(false);
  });
});

describe('end-to-end prospecting workflow integration', () => {
  it('runs Smart Paste -> Create -> Script Render -> CSV Roundtrip -> Dedupe -> JSON Backup', () => {
    // 1. Agent copies raw Google Maps listing
    const gmapsRaw = [
      'Klinik Pergigian Damai',
      '4.8(124)',
      'Dental clinic',
      'Overview',
      'Directions',
      'No. 12, Lor Dataran Wangsa, Wangsa Melawati, 53300 Kuala Lumpur',
      'Closed · Opens 9:00 am',
      '[wa.me](http://wa.me/60120000000)',
      '6P5V+M4 Kuala Lumpur',
    ].join('\n');

    const extracted = parseSmartPaste(gmapsRaw);
    expect(extracted.businessName).toBe('Klinik Pergigian Damai');
    expect(extracted.category).toBe('dental');
    expect(extracted.area).toBe('Wangsa Melawati');

    // 2. Save into pipeline record & search via Fuse.js
    const lead = createLeadRecord(extracted);
    expect(lead.phoneNormalized).toBe('+60120000000');
    expect(lead.mapsUrl).toContain('Klinik%20Pergigian%20Damai');
    expect(searchLeads([lead], 'Pergigan Damai')).toHaveLength(1);

    // 3. Render personalized WhatsApp script with local Advisor Settings
    const dentalTmpl = DEFAULT_TEMPLATES.find((t) => t.key === 'dental');
    expect(dentalTmpl).toBeDefined();
    const renderedWa = renderScriptTemplate(dentalTmpl!.whatsapp, lead, {
      advisorName: 'Advisor Test',
      advisorPhone: '03-0000 0000',
      agencyName: 'Icon Legacy',
    });
    expect(renderedWa).toContain('Advisor Test | Icon Legacy');
    expect(renderedWa).toContain('03-0000 0000');

    // 4. Export to RFC-4180 CSV, re-parse, and verify deduplication blocks re-import
    const csvText = exportLeadsToCsv([lead]);
    const parsedCsv = parseCsvText(csvText);
    const mapping = detectCsvColumnMapping(parsedCsv.headers);
    const remapped = mapCsvRowsToLeads(parsedCsv.rows, mapping);
    const reimportCandidates = remapped.map((item) => createLeadRecord(item));
    const deduped = deduplicateBatch(reimportCandidates, [lead]);
    expect(deduped.unique).toHaveLength(0);
    expect(deduped.duplicates).toHaveLength(1);

    // 5. Serialize and validate full JSON backup bundle
    const backupJson = serializeBackup({
      version: 3,
      exportedAt: new Date().toISOString(),
      leads: [lead],
      templates: DEFAULT_TEMPLATES,
    });
    const validated = v.parse(BackupBundleSchema, JSON.parse(backupJson));
    expect(validated.leads).toHaveLength(1);
    expect(validated.templates).toHaveLength(DEFAULT_TEMPLATES.length);
  });
});

import { describe, expect, it } from 'vitest';
import {
  buildDedupeKey,
  buildWhatsAppUrl,
  normalizeMyPhone,
} from '../services/phone';
import { deduplicateBatch, findDuplicate } from '../services/dedupe';
import {
  detectCsvColumnMapping,
  exportLeadsToCsv,
  mapCsvRowsToLeads,
  parseCsvText,
} from '../services/csv';
import { generateCalendarIcs, generateVCard } from '../services/exports';
import { createLeadRecord, searchLeads } from '../services/leads';
import { serializeBackup } from '../services/backup';
import { BackupBundleSchema } from '../schemas';
import * as v from 'valibot';

describe('phone normalization & links', () => {
  it('normalizes Malaysian landline and mobile numbers to E.164', () => {
    const landline = normalizeMyPhone('03-2141 0000');
    expect(landline.isValid).toBe(true);
    expect(landline.e164).toBe('+60321410000');
    expect(landline.telHref).toBe('tel:+60321410000');
    expect(landline.waHref).toBe('https://wa.me/60321410000');

    const mobile = normalizeMyPhone('012-000 0000');
    expect(mobile.e164).toBe('+60120000000');
    expect(buildWhatsAppUrl('012-000 0000', 'Salam Tuan')).toBe(
      'https://wa.me/60120000000?text=Salam%20Tuan',
    );
  });

  it('builds consistent lowercase dedupe keys', () => {
    expect(buildDedupeKey('Klinik Dr. Ahmad!', 'Wangsa Maju, KL')).toBe(
      'klinik dr ahmad|wangsa maju kl',
    );
  });
});

describe('deduplication', () => {
  it('detects duplicates by normalized phone or businessName+area', () => {
    const existing = [
      createLeadRecord({
        businessName: 'Klinik Contoh',
        area: 'Wangsa Maju',
        phone: '03-2141 0000',
      }),
    ];

    const samePhone = createLeadRecord({
      businessName: 'Different Name',
      area: 'Setapak',
      phone: '+60321410000',
    });
    expect(findDuplicate(samePhone, existing)?.reason).toBe('phone');

    const sameNameArea = createLeadRecord({
      businessName: 'klinik contoh',
      area: 'wangsa maju',
      phone: '',
    });
    expect(findDuplicate(sameNameArea, existing)?.reason).toBe('name_area');

    const batch = deduplicateBatch([samePhone, sameNameArea, createLeadRecord({
      businessName: 'Farmasi Baru',
      area: 'Ampang',
      phone: '03-4251 0000',
    })], existing);

    expect(batch.unique).toHaveLength(1);
    expect(batch.duplicates).toHaveLength(2);
  });
});

describe('CSV import, mapping, and export', () => {
  it('auto-detects columns, maps rows, and exports RFC-4180 CSV', () => {
    const sampleCsv = [
      'Clinic Name,Phone Number,City,Email',
      '"Klinik Maju, Sdn Bhd",03-2141 0000,Kuala Lumpur,clinic@example.com',
      'Farmasi Sihat,03-4251 0000,Ampang,farmasi@example.com',
    ].join('\n');

    const parsed = parseCsvText(sampleCsv);
    expect(parsed.headers).toEqual(['Clinic Name', 'Phone Number', 'City', 'Email']);

    const mapping = detectCsvColumnMapping(parsed.headers);
    expect(mapping.businessName).toBe('Clinic Name');
    expect(mapping.phone).toBe('Phone Number');
    expect(mapping.area).toBe('City');
    expect(mapping.email).toBe('Email');

    const mapped = mapCsvRowsToLeads(parsed.rows, mapping, 'clinic');
    expect(mapped).toHaveLength(2);
    expect(mapped[0]?.businessName).toBe('Klinik Maju, Sdn Bhd');

    const leads = mapped.map((m) => createLeadRecord(m));
    const exported = exportLeadsToCsv(leads);
    expect(exported).toContain('"Klinik Maju, Sdn Bhd"');
    expect(exported).toContain('clinic@example.com');
  });
});

describe('vCard (.vcf), Calendar (.ics), Search, and JSON Backup', () => {
  it('generates valid vCard 3.0 and iCalendar 2.0 files', () => {
    const lead = createLeadRecord({
      businessName: 'Klinik Dr. Aina',
      picName: 'Dr. Aina',
      phone: '03-2141 0000',
      email: 'aina@example.com',
      area: 'Subang Jaya',
      category: 'clinic',
      notes: 'Follow up on i-Great Chinta',
    });

    const vcf = generateVCard(lead);
    expect(vcf).toContain('BEGIN:VCARD');
    expect(vcf).toContain('FN:Dr. Aina (Klinik Dr. Aina)');
    expect(vcf).toContain('TEL;TYPE=WORK,VOICE:+60321410000');
    expect(vcf).toContain('EMAIL;TYPE=WORK:aina@example.com');
    expect(vcf).toContain('END:VCARD');

    const ics = generateCalendarIcs(lead, new Date('2026-06-01T02:00:00.000Z'), 30);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:Takaful Meeting - Klinik Dr. Aina');
    expect(ics).toContain('DTSTART:20260601T020000Z');
    expect(ics).toContain('DTEND:20260601T023000Z');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('supports typo-tolerant Fuse.js search and valid JSON backup serialization', () => {
    const leads = [
      createLeadRecord({ businessName: 'Klinik Pergigian Cerah', area: 'Bangsar' }),
      createLeadRecord({ businessName: 'Messrs. Ahmad Partners', area: 'KLCC' }),
    ];

    const results = searchLeads(leads, 'Pergigan');
    expect(results[0]?.businessName).toBe('Klinik Pergigian Cerah');

    const json = serializeBackup({
      version: 3,
      exportedAt: '2026-01-01T00:00:00.000Z',
      leads,
      templates: [],
    });
    const reparsed = v.parse(BackupBundleSchema, JSON.parse(json));
    expect(reparsed.leads).toHaveLength(2);
    expect(reparsed.leads[0]?.callCount).toBe(0);
    expect(reparsed.leads[0]?.callLog).toEqual([]);
    expect(reparsed.leads[0]?.usedPrepQuestions).toEqual([]);
  });
});

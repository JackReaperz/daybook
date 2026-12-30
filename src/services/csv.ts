import Papa from 'papaparse';
import { BUSINESS_CATEGORIES } from '../data/categories';
import { PIPELINE_STAGES } from '../data/stages';
import type { CategoryKey, Lead, LeadStage } from '../types';
import type { NewLeadInput } from './leads';

export const CSV_TARGET_FIELDS = [
  'businessName',
  'picName',
  'phone',
  'email',
  'address',
  'area',
  'category',
  'stage',
  'notes',
  'website',
  'mapsUrl',
] as const;

export type CsvTargetField = (typeof CSV_TARGET_FIELDS)[number];
export type CsvColumnMapping = Partial<Record<CsvTargetField, string>>;

const VALID_CATEGORIES = new Set<CategoryKey>(BUSINESS_CATEGORIES.map((c) => c.key));

const VALID_STAGES = new Set<LeadStage>(PIPELINE_STAGES.map((s) => s.key));

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/** Neutralize spreadsheet formula injection (DDE / Excel / Google Sheets) */
export function sanitizeCsvCell(value: string | null | undefined): string {
  const str = value ?? '';
  if (!str) return '';
  return FORMULA_PREFIX_RE.test(str) ? `'${str}` : str;
}

export function exportLeadsToCsv(leads: Lead[]): string {
  const rows = leads.map((lead) => ({
    BusinessName: sanitizeCsvCell(lead.businessName),
    PICName: sanitizeCsvCell(lead.picName),
    Phone: sanitizeCsvCell(lead.phone),
    Email: sanitizeCsvCell(lead.email),
    Address: sanitizeCsvCell(lead.address),
    Area: sanitizeCsvCell(lead.area),
    Category: lead.category,
    Stage: lead.stage,
    Notes: sanitizeCsvCell(lead.notes),
    Website: sanitizeCsvCell(lead.website),
    MapsUrl: sanitizeCsvCell(lead.mapsUrl),
    Source: lead.source,
    LastContact: lead.lastContact ?? '',
    CreatedAt: lead.createdAt,
  }));

  return Papa.unparse(rows, { quotes: true });
}

export interface ParsedCsvData {
  headers: string[];
  rows: Record<string, string>[];
}

export function parseCsvText(csvText: string): ParsedCsvData {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  });

  const headers = (result.meta.fields ?? []).filter((h) => h.length > 0);
  return {
    headers,
    rows: result.data ?? [],
  };
}

export function detectCsvColumnMapping(headers: string[]): CsvColumnMapping {
  const mapping: CsvColumnMapping = {};
  const lowered = headers.map((h) => ({ raw: h, key: h.toLowerCase().replace(/[^a-z0-9]/g, '') }));

  const matchFirst = (patterns: string[]): string | undefined =>
    lowered.find((h) => patterns.some((p) => h.key.includes(p)))?.raw;

  mapping.businessName = matchFirst(['businessname', 'clinicname', 'company', 'facility', 'name', 'nama']);
  mapping.picName = matchFirst(['pic', 'contactperson', 'owner', 'doctor', 'pengurus']);
  mapping.phone = matchFirst(['phone', 'tel', 'mobile', 'hp', 'telefon', 'contact']);
  mapping.email = matchFirst(['email', 'emel', 'mail']);
  mapping.address = matchFirst(['address', 'alamat', 'street']);
  mapping.area = matchFirst(['area', 'city', 'district', 'daerah', 'bandar', 'state', 'negeri']);
  mapping.category = matchFirst(['category', 'type', 'industry', 'kategori']);
  mapping.stage = matchFirst(['stage', 'status']);
  mapping.notes = matchFirst(['notes', 'remark', 'catatan']);
  mapping.website = matchFirst(['website', 'web', 'url']);
  mapping.mapsUrl = matchFirst(['maps', 'gmaps']);

  return mapping;
}

function coerceCategory(raw: string): CategoryKey {
  const clean = raw.toLowerCase().trim();
  if (VALID_CATEGORIES.has(clean as CategoryKey)) return clean as CategoryKey;
  if (clean.includes('dent') || clean.includes('gigi')) return 'dental';
  if (clean.includes('klinik') || clean.includes('clinic') || clean.includes('medic')) return 'clinic';
  if (clean.includes('farmasi') || clean.includes('pharm')) return 'pharmacy';
  if (clean.includes('law') || clean.includes('legal') || clean.includes('peguam')) return 'lawfirm';
  if (clean.includes('account') || clean.includes('audit') || clean.includes('tax')) return 'accounting';
  if (clean.includes('salon') || clean.includes('hair') || clean.includes('beauty')) return 'salon';
  if (clean.includes('restor') || clean.includes('cafe') || clean.includes('food')) return 'restaurant';
  if (clean.includes('gym') || clean.includes('fit')) return 'gym';
  if (clean.includes('opti') || clean.includes('mata')) return 'optical';
  if (clean.includes('vet') || clean.includes('haiwan')) return 'vet';
  if (clean.includes('work') || clean.includes('bengkel') || clean.includes('auto')) return 'workshop';
  if (clean.includes('tadika') || clean.includes('nurs') || clean.includes('tuit')) return 'nursery';
  if (clean.includes('prop') || clean.includes('real')) return 'property';
  if (clean.includes('retail') || clean.includes('shop')) return 'retail';
  return 'other';
}

function coerceStage(raw: string): LeadStage {
  const clean = raw.toLowerCase().trim();
  return VALID_STAGES.has(clean as LeadStage) ? (clean as LeadStage) : 'cold';
}

export function mapCsvRowsToLeads(
  rows: Record<string, string>[],
  mapping: CsvColumnMapping,
  defaultCategory: CategoryKey = 'other',
): NewLeadInput[] {
  const read = (row: Record<string, string>, field: CsvTargetField): string => {
    const col = mapping[field];
    if (!col) return '';
    return (row[col] ?? '').trim();
  };

  return rows
    .map((row): NewLeadInput | null => {
      const businessName = read(row, 'businessName');
      if (!businessName) return null;

      const rawCat = read(row, 'category');
      const rawStage = read(row, 'stage');

      return {
        businessName,
        picName: read(row, 'picName'),
        phone: read(row, 'phone'),
        email: read(row, 'email'),
        address: read(row, 'address'),
        area: read(row, 'area'),
        category: rawCat ? coerceCategory(rawCat) : defaultCategory,
        stage: rawStage ? coerceStage(rawStage) : 'cold',
        notes: read(row, 'notes'),
        website: read(row, 'website'),
        mapsUrl: read(row, 'mapsUrl'),
        source: 'csv',
      };
    })
    .filter((item): item is NewLeadInput => item !== null);
}

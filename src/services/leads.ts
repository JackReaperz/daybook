import Fuse from 'fuse.js';
import { db, type LeadMachineDB } from '../db';
import type { CategoryKey, Lead, LeadSource, LeadStage } from '../types';
import { buildDedupeKey, normalizeMyPhone } from './phone';
import { deduplicateBatch, findDuplicate, type DuplicateMatch } from './dedupe';

export interface NewLeadInput {
  businessName: string;
  picName?: string;
  phone?: string;
  email?: string;
  address?: string;
  area?: string;
  lat?: number | null;
  lng?: number | null;
  category?: CategoryKey;
  stage?: LeadStage;
  notes?: string;
  mapsUrl?: string;
  website?: string;
  source?: LeadSource;
  lastContact?: string | null;
}

export function createLeadRecord(input: NewLeadInput): Lead {
  const businessName = input.businessName.trim();
  const area = (input.area ?? '').trim();
  const phone = (input.phone ?? '').trim();
  const norm = normalizeMyPhone(phone);
  const mapsUrl =
    (input.mapsUrl ?? '').trim() ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${businessName} ${area || 'Malaysia'}`.trim())}`;

  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `lead-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    businessName,
    picName: (input.picName ?? '').trim(),
    phone: norm.isValid ? norm.display : phone,
    phoneNormalized: norm.e164,
    email: (input.email ?? '').trim(),
    address: (input.address ?? '').trim(),
    area,
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    category: input.category ?? 'other',
    stage: input.stage ?? 'cold',
    notes: (input.notes ?? '').trim(),
    mapsUrl,
    website: (input.website ?? '').trim(),
    source: input.source ?? 'manual',
    lastContact: input.lastContact ?? null,
    createdAt: new Date().toISOString(),
    dedupeKey: buildDedupeKey(businessName, area),
  };
}

export async function listLeads(database: LeadMachineDB = db): Promise<Lead[]> {
  return database.leads.orderBy('createdAt').reverse().toArray();
}

export async function addLeadWithDedupe(
  input: NewLeadInput,
  options: { allowDuplicate?: boolean; database?: LeadMachineDB } = {},
): Promise<{ lead: Lead; duplicate: DuplicateMatch | null; saved: boolean }> {
  const database = options.database ?? db;
  const candidate = createLeadRecord(input);
  const existing = await database.leads.toArray();
  const duplicate = findDuplicate(candidate, existing);

  if (duplicate && !options.allowDuplicate) {
    return { lead: candidate, duplicate, saved: false };
  }

  await database.leads.put(candidate);
  return { lead: candidate, duplicate, saved: true };
}

export async function bulkImportLeads(
  inputs: NewLeadInput[],
  database: LeadMachineDB = db,
): Promise<{ added: number; skipped: number; leads: Lead[] }> {
  const existing = await database.leads.toArray();
  const candidates = inputs
    .filter((item) => item.businessName.trim().length > 0)
    .map((item) => createLeadRecord(item));

  const { unique, duplicates } = deduplicateBatch(candidates, existing);
  if (unique.length > 0) {
    await database.leads.bulkPut(unique);
  }

  return {
    added: unique.length,
    skipped: duplicates.length,
    leads: unique,
  };
}

export async function updateLead(
  id: string,
  patch: Partial<Omit<Lead, 'id' | 'createdAt'>>,
  database: LeadMachineDB = db,
): Promise<Lead | null> {
  const existing = await database.leads.get(id);
  if (!existing) return null;

  const businessName = (patch.businessName ?? existing.businessName).trim();
  const area = (patch.area ?? existing.area).trim();
  const phone = (patch.phone ?? existing.phone).trim();
  const norm = normalizeMyPhone(phone);

  const updated: Lead = {
    ...existing,
    ...patch,
    businessName,
    area,
    phone: norm.isValid ? norm.display : phone,
    phoneNormalized: norm.e164,
    dedupeKey: buildDedupeKey(businessName, area),
  };

  await database.leads.put(updated);
  return updated;
}

export async function updateLeadStage(
  id: string,
  stage: LeadStage,
  database: LeadMachineDB = db,
): Promise<Lead | null> {
  const lastContact = stage === 'cold' ? undefined : new Date().toISOString();
  return updateLead(
    id,
    lastContact ? { stage, lastContact } : { stage },
    database,
  );
}

export async function deleteLead(id: string, database: LeadMachineDB = db): Promise<void> {
  await database.leads.delete(id);
}

export function searchLeads(leads: Lead[], query: string): Lead[] {
  const trimmed = query.trim();
  if (!trimmed) return leads;

  const fuse = new Fuse(leads, {
    keys: [
      { name: 'businessName', weight: 0.35 },
      { name: 'picName', weight: 0.2 },
      { name: 'phone', weight: 0.15 },
      { name: 'phoneNormalized', weight: 0.1 },
      { name: 'area', weight: 0.1 },
      { name: 'address', weight: 0.05 },
      { name: 'notes', weight: 0.05 },
    ],
    threshold: 0.35,
    ignoreLocation: true,
  });

  return fuse.search(trimmed).map((res) => res.item);
}

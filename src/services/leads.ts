import Fuse from 'fuse.js';
import { db, type LeadMachineDB } from '../db';
import { DEFAULT_FNA } from '../schemas';
import type { CallOutcome, CategoryKey, Lead, LeadSource, LeadStage } from '../types';
import { buildDedupeKey, normalizeMyPhone } from './phone';
import { deduplicateBatch, findDuplicate, type DuplicateMatch } from './dedupe';

export interface OutcomePreset {
  outcome: CallOutcome;
  label: string;
  nextStage: LeadStage;
  followUpDays: number | null;
}

export const CALL_OUTCOME_PRESETS: OutcomePreset[] = [
  { outcome: 'no_answer', label: 'No Answer (+2d)', nextStage: 'cold', followUpDays: 2 },
  { outcome: 'gatekeeper', label: 'Gatekeeper (+1d)', nextStage: 'gate', followUpDays: 1 },
  { outcome: 'pic_spoke', label: 'PIC Spoke (+2d)', nextStage: 'pic', followUpDays: 2 },
  { outcome: 'wa_sent', label: 'WA Sent (+2d)', nextStage: 'info', followUpDays: 2 },
  { outcome: 'booked', label: 'Booked Appt', nextStage: 'appt', followUpDays: null },
  { outcome: 'not_interested', label: 'Not Interested', nextStage: 'dead', followUpDays: null },
];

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
  referredBy?: string;
  lifeEvent?: string;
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
    nextFollowUpAt: null,
    callCount: 0,
    callLog: [],
    usedPrepQuestions: [],
    doNotCall: false,
    referredBy: (input.referredBy ?? '').trim(),
    lifeEvent: (input.lifeEvent ?? '').trim(),
    fna: { ...DEFAULT_FNA },
    submissionStatus: 'none',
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
  const now = new Date();
  const patch: Partial<Omit<Lead, 'id' | 'createdAt'>> = { stage };
  if (stage !== 'cold') {
    patch.lastContact = now.toISOString();
  }
  if (stage === 'client') {
    // Auto-schedule 14-day Policy Delivery & Referral check-in
    patch.nextFollowUpAt = new Date(now.getTime() + 14 * 86_400_000).toISOString();
  }
  return updateLead(id, patch, database);
}

export async function deleteLead(id: string, database: LeadMachineDB = db): Promise<void> {
  await database.leads.delete(id);
}

export async function bulkDeleteLeads(
  ids: string[],
  database: LeadMachineDB = db,
): Promise<void> {
  if (ids.length === 0) return;
  await database.leads.bulkDelete(ids);
}

export async function bulkUpdateLeadStage(
  ids: string[],
  stage: LeadStage,
  database: LeadMachineDB = db,
): Promise<void> {
  if (ids.length === 0) return;
  const now = new Date().toISOString();
  const existing = await database.leads.bulkGet(ids);
  const updates = existing
    .filter((l): l is Lead => Boolean(l))
    .map((lead) => ({
      ...lead,
      stage,
      lastContact: stage === 'cold' ? lead.lastContact : now,
      nextFollowUpAt: stage === 'dead' || stage === 'appt' ? null : lead.nextFollowUpAt,
    }));
  if (updates.length > 0) {
    await database.leads.bulkPut(updates);
  }
}

export async function logCallOutcome(
  id: string,
  outcome: CallOutcome,
  options: {
    followUpDays?: number | null;
    note?: string;
    objectionTag?: string;
    database?: LeadMachineDB;
  } = {},
): Promise<Lead | null> {
  const database = options.database ?? db;
  const existing = await database.leads.get(id);
  if (!existing) return null;

  const preset = CALL_OUTCOME_PRESETS.find((p) => p.outcome === outcome);
  const now = new Date();
  const days = options.followUpDays !== undefined ? options.followUpDays : (preset?.followUpDays ?? null);
  const nextFollowUpAt =
    days !== null ? new Date(now.getTime() + days * 86_400_000).toISOString() : null;

  const entryNote = options.note?.trim() ?? '';
  const entryObj = options.objectionTag?.trim() ?? '';
  const nextLog = [
    {
      at: now.toISOString(),
      outcome,
      ...(entryNote ? { note: entryNote } : {}),
      ...(entryObj ? { objectionTag: entryObj } : {}),
    },
    ...(existing.callLog ?? []),
  ].slice(0, 40);

  return updateLead(
    id,
    {
      stage: preset?.nextStage ?? existing.stage,
      lastContact: now.toISOString(),
      nextFollowUpAt,
      callCount: (existing.callCount ?? 0) + 1,
      callLog: nextLog,
    },
    database,
  );
}

export async function toggleDoNotCall(
  id: string,
  doNotCall: boolean,
  database: LeadMachineDB = db,
): Promise<Lead | null> {
  return updateLead(
    id,
    {
      doNotCall,
      stage: doNotCall ? 'dead' : 'cold',
      nextFollowUpAt: null,
    },
    database,
  );
}

export async function togglePrepQuestion(
  id: string,
  rank: number,
  database: LeadMachineDB = db,
): Promise<Lead | null> {
  const existing = await database.leads.get(id);
  if (!existing) return null;
  const current = new Set(existing.usedPrepQuestions ?? []);
  if (current.has(rank)) current.delete(rank);
  else current.add(rank);
  return updateLead(id, { usedPrepQuestions: Array.from(current).sort((a, b) => a - b) }, database);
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

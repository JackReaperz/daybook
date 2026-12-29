import type { Lead } from '../types';
import { buildDedupeKey, normalizeMyPhone } from './phone';

export interface DuplicateMatch {
  reason: 'phone' | 'name_area';
  existing: Lead;
}

export interface DedupeBatchResult<T> {
  unique: T[];
  duplicates: Array<{ candidate: T; match: DuplicateMatch }>;
}

export function findDuplicate(
  candidate: Pick<Lead, 'businessName' | 'area' | 'phone' | 'phoneNormalized' | 'dedupeKey'>,
  existingLeads: Lead[],
): DuplicateMatch | null {
  const phoneNorm =
    candidate.phoneNormalized || normalizeMyPhone(candidate.phone || '').e164;
  const dedupeKey =
    candidate.dedupeKey || buildDedupeKey(candidate.businessName, candidate.area || '');

  for (const existing of existingLeads) {
    if (phoneNorm && existing.phoneNormalized && phoneNorm === existing.phoneNormalized) {
      return { reason: 'phone', existing };
    }
    if (dedupeKey && dedupeKey !== '|' && existing.dedupeKey === dedupeKey) {
      return { reason: 'name_area', existing };
    }
  }
  return null;
}

export function deduplicateBatch<
  T extends Pick<Lead, 'businessName' | 'area' | 'phone' | 'phoneNormalized' | 'dedupeKey'>,
>(candidates: T[], existingLeads: Lead[]): DedupeBatchResult<T> {
  const seenPhones = new Set<string>();
  const seenKeys = new Set<string>();
  const byPhone = new Map<string, Lead>();
  const byKey = new Map<string, Lead>();

  for (const lead of existingLeads) {
    if (lead.phoneNormalized) {
      seenPhones.add(lead.phoneNormalized);
      byPhone.set(lead.phoneNormalized, lead);
    }
    if (lead.dedupeKey && lead.dedupeKey !== '|') {
      seenKeys.add(lead.dedupeKey);
      byKey.set(lead.dedupeKey, lead);
    }
  }

  const unique: T[] = [];
  const duplicates: Array<{ candidate: T; match: DuplicateMatch }> = [];

  for (const candidate of candidates) {
    const phoneNorm =
      candidate.phoneNormalized || normalizeMyPhone(candidate.phone || '').e164;
    const dedupeKey =
      candidate.dedupeKey || buildDedupeKey(candidate.businessName, candidate.area || '');

    if (phoneNorm && seenPhones.has(phoneNorm)) {
      const existing = byPhone.get(phoneNorm) ?? (candidate as unknown as Lead);
      duplicates.push({ candidate, match: { reason: 'phone', existing } });
      continue;
    }

    if (dedupeKey && dedupeKey !== '|' && seenKeys.has(dedupeKey)) {
      const existing = byKey.get(dedupeKey) ?? (candidate as unknown as Lead);
      duplicates.push({ candidate, match: { reason: 'name_area', existing } });
      continue;
    }

    if (phoneNorm) {
      seenPhones.add(phoneNorm);
      byPhone.set(phoneNorm, candidate as unknown as Lead);
    }
    if (dedupeKey && dedupeKey !== '|') {
      seenKeys.add(dedupeKey);
      byKey.set(dedupeKey, candidate as unknown as Lead);
    }
    unique.push(candidate);
  }

  return { unique, duplicates };
}

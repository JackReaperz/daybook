import * as v from 'valibot';
import { db, ensureSeedData, type LeadMachineDB } from '../db';
import { LeadSchema, ScriptTemplateSchema } from '../schemas';
import type { Lead, ScriptTemplate } from '../types';
import { bulkImportLeads, type NewLeadInput } from './leads';

const PlaybookPackSchema = v.object({
  packType: v.literal('playbooks'),
  version: v.literal(3),
  exportedAt: v.string(),
  templates: v.array(ScriptTemplateSchema),
});

const TerritoryPackSchema = v.object({
  packType: v.literal('territory'),
  version: v.literal(3),
  exportedAt: v.string(),
  packName: v.optional(v.string(), 'Territory Pack'),
  leads: v.array(LeadSchema),
});

export function serializePlaybookPack(templates: ScriptTemplate[]): string {
  return JSON.stringify(
    {
      packType: 'playbooks',
      version: 3,
      exportedAt: new Date().toISOString(),
      templates,
    },
    null,
    2,
  );
}

export function serializeTerritoryPack(leads: Lead[], packName = 'Territory Pack'): string {
  const sanitized = leads
    .filter((l) => !l.doNotCall && l.stage !== 'dead')
    .map((l) => ({
      ...l,
      stage: 'cold' as const,
      notes: '',
      lastContact: null,
      nextFollowUpAt: null,
      callCount: 0,
      callLog: [],
      usedPrepQuestions: [],
      doNotCall: false,
    }));

  return JSON.stringify(
    {
      packType: 'territory',
      version: 3,
      exportedAt: new Date().toISOString(),
      packName,
      leads: sanitized,
    },
    null,
    2,
  );
}

export async function importLeaderPack(
  rawJson: string,
  database: LeadMachineDB = db,
): Promise<{ kind: 'playbooks' | 'territory'; added: number; skipped: number }> {
  const parsed: unknown = JSON.parse(rawJson);
  const obj = parsed as { packType?: string };

  if (obj?.packType === 'playbooks') {
    const pack = v.parse(PlaybookPackSchema, parsed);
    await database.templates.bulkPut(pack.templates);
    return { kind: 'playbooks', added: pack.templates.length, skipped: 0 };
  }

  if (obj?.packType === 'territory') {
    const pack = v.parse(TerritoryPackSchema, parsed);
    const inputs: NewLeadInput[] = pack.leads.map((l) => ({
      businessName: l.businessName,
      picName: l.picName,
      phone: l.phone,
      email: l.email,
      address: l.address,
      area: l.area,
      lat: l.lat,
      lng: l.lng,
      category: l.category,
      stage: 'cold',
      mapsUrl: l.mapsUrl,
      website: l.website,
      source: 'import',
    }));
    const res = await bulkImportLeads(inputs, database);
    return { kind: 'territory', added: res.added, skipped: res.skipped };
  }

  throw new Error('Unrecognized pack format (expected playbooks or territory pack)');
}

export async function wipeAllLocalData(database: LeadMachineDB = db): Promise<void> {
  await Promise.all([
    database.leads.clear(),
    database.templates.clear(),
    database.settings.clear(),
    database.sweeps.clear(),
  ]);
  await ensureSeedData(database);
}

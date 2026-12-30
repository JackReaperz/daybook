import * as v from 'valibot';
import { db, getAdvisorSettings, type LeadMachineDB } from '../db';
import { BackupBundleSchema } from '../schemas';
import type { BackupBundle, Lead } from '../types';
import { buildDedupeKey, normalizeMyPhone } from './phone';
import { findDuplicate } from './dedupe';
import {
  getCockpitChips,
  getCockpitMode,
  getGlobalLanguage,
  getWorkdayConfig,
  saveWorkdayConfig,
  setCockpitMode,
  setGlobalLanguage,
} from './game-feel';
import {
  getContainerStyle,
  getThemePreset,
  setContainerStyle,
  setThemePreset,
  type ThemePreset,
} from './theme';

export async function buildBackupBundle(
  database: LeadMachineDB = db,
): Promise<BackupBundle> {
  const [leads, templates, events, settings] = await Promise.all([
    database.leads.toArray(),
    database.templates.toArray(),
    database.events.toArray().catch(() => []),
    getAdvisorSettings(database),
  ]);

  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    leads,
    templates,
    events,
    settings,
    uiPrefs: {
      themePreset: getThemePreset(settings.theme),
      containerStyle: getContainerStyle(),
      language: getGlobalLanguage(),
      cockpitMode: getCockpitMode(),
      workday: getWorkdayConfig(),
      cockpitChips: { ...getCockpitChips() },
    },
  };
}

export function serializeBackup(bundle: BackupBundle): string {
  return JSON.stringify(bundle, null, 2);
}

export interface MergeBackupResult {
  added: number;
  updated: number;
  skipped: number;
  templatesMerged: number;
}

export async function importAndMergeBackup(
  rawJson: string,
  database: LeadMachineDB = db,
): Promise<MergeBackupResult> {
  const parsedUnknown: unknown = JSON.parse(rawJson);
  const bundle = v.parse(BackupBundleSchema, parsedUnknown);

  const existingLeads = await database.leads.toArray();
  const byId = new Map<string, Lead>(existingLeads.map((l) => [l.id, l]));

  let added = 0;
  let updated = 0;
  let skipped = 0;

  const toPut: Lead[] = [];
  const workingExisting = [...existingLeads];

  for (const incoming of bundle.leads) {
    const normPhone =
      incoming.phoneNormalized || normalizeMyPhone(incoming.phone || '').e164;
    const dedupeKey =
      incoming.dedupeKey || buildDedupeKey(incoming.businessName, incoming.area || '');

    const normalizedLead: Lead = {
      ...incoming,
      phoneNormalized: normPhone,
      dedupeKey,
    };

    const sameId = byId.get(normalizedLead.id);
    if (sameId) {
      const incomingTime = Date.parse(normalizedLead.lastContact || normalizedLead.createdAt) || 0;
      const existingTime = Date.parse(sameId.lastContact || sameId.createdAt) || 0;
      if (incomingTime >= existingTime) {
        toPut.push(normalizedLead);
        updated += 1;
      } else {
        skipped += 1;
      }
      continue;
    }

    const dup = findDuplicate(normalizedLead, workingExisting);
    if (dup) {
      skipped += 1;
      continue;
    }

    toPut.push(normalizedLead);
    workingExisting.push(normalizedLead);
    added += 1;
  }

  if (toPut.length > 0) {
    await database.leads.bulkPut(toPut);
  }

  let templatesMerged = 0;
  if (bundle.templates.length > 0) {
    await database.templates.bulkPut(bundle.templates);
    templatesMerged = bundle.templates.length;
  }

  if (bundle.events && bundle.events.length > 0) {
    await database.events.bulkPut(bundle.events);
  }

  if (bundle.settings) {
    const currentSettings = await getAdvisorSettings(database);
    await database.settings.put({
      ...currentSettings,
      ...bundle.settings,
      id: 'advisor',
    });
  }

  if (bundle.uiPrefs) {
    if (bundle.uiPrefs.themePreset) {
      setThemePreset(bundle.uiPrefs.themePreset as ThemePreset);
    }
    if (bundle.uiPrefs.containerStyle) {
      setContainerStyle(bundle.uiPrefs.containerStyle);
    }
    if (bundle.uiPrefs.language) {
      setGlobalLanguage(bundle.uiPrefs.language);
    }
    if (bundle.uiPrefs.cockpitMode) {
      setCockpitMode(bundle.uiPrefs.cockpitMode);
    }
    if (bundle.uiPrefs.workday) {
      saveWorkdayConfig(bundle.uiPrefs.workday);
    }
    if (bundle.uiPrefs.cockpitChips && typeof localStorage !== 'undefined') {
      localStorage.setItem('lm_cockpit_chips', JSON.stringify(bundle.uiPrefs.cockpitChips));
    }
  }

  return { added, updated, skipped, templatesMerged };
}

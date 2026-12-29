import { db } from '../db';
import type { AdvisorSettings, Lead, ScriptTemplate } from '../types';
import { showToast } from '../ui/toast';
import { buildBackupBundle, importAndMergeBackup, serializeBackup } from './backup';
import { exportLeadsToCsv } from './csv';
import { triggerFileDownload } from './exports';
import { importLeaderPack, serializePlaybookPack, serializeTerritoryPack } from './packs';

export async function exportJsonBackupFile(settings: AdvisorSettings): Promise<AdvisorSettings> {
  const bundle = await buildBackupBundle(db);
  const json = serializeBackup(bundle);
  const date = new Date().toISOString().slice(0, 10);
  triggerFileDownload(json, `lead-machine-backup-${date}.json`, 'application/json;charset=utf-8');
  const updated: AdvisorSettings = { ...settings, lastBackupAt: new Date().toISOString() };
  await db.settings.put(updated);
  showToast(`Exported ${bundle.leads.length} leads to JSON`);
  return updated;
}

export function exportCsvLeadsFile(leads: Lead[]): void {
  const csv = exportLeadsToCsv(leads);
  const date = new Date().toISOString().slice(0, 10);
  triggerFileDownload(csv, `lead-machine-leads-${date}.csv`, 'text/csv;charset=utf-8');
  showToast(`Exported ${leads.length} leads to CSV`);
}

export function exportPlaybookPackFile(templates: ScriptTemplate[]): void {
  const json = serializePlaybookPack(templates);
  const date = new Date().toISOString().slice(0, 10);
  triggerFileDownload(json, `lead-machine-playbooks-${date}.json`, 'application/json;charset=utf-8');
  showToast(`Exported ${templates.length} playbooks`);
}

export function exportTerritoryPackFile(leads: Lead[], areaLabel: string): void {
  const json = serializeTerritoryPack(leads, `${areaLabel || 'Malaysia'} Territory`);
  const date = new Date().toISOString().slice(0, 10);
  triggerFileDownload(json, `lead-machine-territory-${date}.json`, 'application/json;charset=utf-8');
  showToast('Exported sanitized territory pack');
}

export async function handleJsonBackupFileInput(
  file: File,
  onMerged: () => Promise<void>,
): Promise<void> {
  try {
    const text = await file.text();
    const res = await importAndMergeBackup(text, db);
    await onMerged();
    showToast(
      `Backup merged: +${res.added} added, ${res.updated} updated, ${res.skipped} skipped`,
    );
  } catch (err) {
    showToast(`Invalid backup file: ${err instanceof Error ? err.message : 'parse error'}`);
  }
}

export async function handleLeaderPackFileInput(
  file: File,
  onImported: () => Promise<void>,
): Promise<void> {
  try {
    const text = await file.text();
    const res = await importLeaderPack(text, db);
    await onImported();
    showToast(
      res.kind === 'playbooks'
        ? `Imported ${res.added} team playbooks`
        : `Imported ${res.added} territory leads (${res.skipped} duplicates skipped)`,
    );
  } catch (err) {
    showToast(`Invalid pack file: ${err instanceof Error ? err.message : 'parse error'}`);
  }
}

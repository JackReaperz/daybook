import { esc, escAttr } from '../html-utils';
import type { AdvisorSettings } from '../types';
import { iconSvg } from './icons';

export interface SettingsHandlers {
  onSaveSettings: (settings: AdvisorSettings) => Promise<void>;
  onExportJson: () => Promise<void>;
  onImportJson: () => void;
  onExportCsv: () => void;
  onOpenCsvImport: () => void;
  onExportPlaybookPack: () => void;
  onExportTerritoryPack: () => void;
  onImportLeaderPack: () => void;
  onWipeLocalData: () => Promise<void>;
}

export function renderSettings(
  container: HTMLElement,
  settings: AdvisorSettings,
  leadCount: number,
  handlers: SettingsHandlers,
): void {
  const lastBackup = settings.lastBackupAt
    ? new Date(settings.lastBackupAt).toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Never';

  container.innerHTML = `
    <div style="max-width:740px; display:flex; flex-direction:column; gap:16px;">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Advisor Profile (Stored Locally Only)</h2>
          <span class="muted">Never committed to GitHub</span>
        </div>
        <form class="panel-body" id="settings-form">
          <div class="form-grid">
            <div class="form-field">
              <label class="field-label" for="set-name">Advisor Name</label>
              <input class="input" id="set-name" value="${escAttr(settings.advisorName)}" placeholder="Your name for scripts" />
            </div>
            <div class="form-field">
              <label class="field-label" for="set-phone">Advisor Phone</label>
              <input class="input" id="set-phone" value="${escAttr(settings.advisorPhone)}" placeholder="Auto-fills [Your number]" />
            </div>
            <div class="form-field">
              <label class="field-label" for="set-agency">Agency Name</label>
              <input class="input" id="set-agency" value="${escAttr(settings.agencyName)}" placeholder="Great Eastern Takaful" />
            </div>
            <div class="form-field">
              <label class="field-label" for="set-daily-goal">Daily Call Habit Goal</label>
              <input class="input" id="set-daily-goal" type="number" min="1" max="200" value="${escAttr(settings.dailyCallGoal)}" />
            </div>
            <div class="form-field">
              <label class="field-label" for="set-goal">Weekly Appointment Goal</label>
              <input class="input" id="set-goal" type="number" min="1" max="100" value="${escAttr(settings.weeklyGoal)}" />
            </div>
          </div>
          <div style="margin-top:14px;">
            <button type="submit" class="btn btn-primary btn-sm">Save Advisor Settings</button>
          </div>
        </form>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">PC-to-Phone Portability & Data Backup</h2>
          <span class="muted">${esc(leadCount)} leads · Last backup: ${esc(lastBackup)}</span>
        </div>
        <div class="panel-body">
          <p class="muted" style="margin-bottom:12px;">
            Export a full JSON backup to transfer your pipeline, scripts, and settings between PC and phone in seconds. Importing merges cleanly without duplicating existing leads.
          </p>
          <div class="row-actions">
            <button class="btn btn-primary btn-sm" id="set-export-json">${iconSvg('download', 14)} Export JSON Backup</button>
            <button class="btn btn-secondary btn-sm" id="set-import-json">${iconSvg('upload', 14)} Import / Merge JSON</button>
            <button class="btn btn-secondary btn-sm" id="set-export-csv">${iconSvg('csv', 14)} Export CSV</button>
            <button class="btn btn-secondary btn-sm" id="set-import-csv">${iconSvg('csv', 14)} Import CSV</button>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Agency Leader Packs (Share with Team)</h2>
          <span class="muted">Zero personal notes leaked</span>
        </div>
        <div class="panel-body">
          <p class="muted" style="margin-bottom:12px;">
            Share your Malaysian call playbooks (scripts only) or a sanitized territory lead list (stages reset to Cold, DNC and notes stripped) so new agents can start calling on Day 1.
          </p>
          <div class="row-actions">
            <button class="btn btn-secondary btn-sm" id="set-export-playbooks">${iconSvg('download', 14)} Export Playbook Pack</button>
            <button class="btn btn-secondary btn-sm" id="set-export-territory">${iconSvg('download', 14)} Export Territory Pack</button>
            <button class="btn btn-primary btn-sm" id="set-import-pack">${iconSvg('upload', 14)} Import Team Pack</button>
          </div>
        </div>
      </section>

      <section class="panel" style="border-color: var(--danger);">
        <div class="panel-head">
          <h2 class="panel-title" style="color: var(--danger);">PDPA Privacy & Shared PC Wipe</h2>
        </div>
        <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <p class="muted">Using a shared agency computer? Wipe all local leads, sweep history, and advisor settings immediately.</p>
          <button class="btn btn-danger btn-sm" id="set-wipe-all">${iconSvg('trash', 14)} Wipe Local Data</button>
        </div>
      </section>
    </div>
  `;

  container.querySelector<HTMLFormElement>('#settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (id: string) =>
      container.querySelector<HTMLInputElement>(`#${id}`)?.value.trim() ?? '';
    const weeklyGoal = Math.max(1, Math.min(100, Number(val('set-goal')) || 5));
    const dailyCallGoal = Math.max(1, Math.min(200, Number(val('set-daily-goal')) || 10));

    void handlers.onSaveSettings({
      ...settings,
      id: 'advisor',
      advisorName: val('set-name'),
      advisorPhone: val('set-phone'),
      agencyName: val('set-agency') || 'Great Eastern Takaful',
      weeklyGoal,
      dailyCallGoal,
    });
  });

  container.querySelector('#set-export-json')?.addEventListener('click', () => {
    void handlers.onExportJson();
  });
  container.querySelector('#set-import-json')?.addEventListener('click', handlers.onImportJson);
  container.querySelector('#set-export-csv')?.addEventListener('click', handlers.onExportCsv);
  container.querySelector('#set-import-csv')?.addEventListener('click', handlers.onOpenCsvImport);
  container.querySelector('#set-export-playbooks')?.addEventListener('click', handlers.onExportPlaybookPack);
  container.querySelector('#set-export-territory')?.addEventListener('click', handlers.onExportTerritoryPack);
  container.querySelector('#set-import-pack')?.addEventListener('click', handlers.onImportLeaderPack);
  container.querySelector('#set-wipe-all')?.addEventListener('click', () => {
    if (window.confirm('Permanently wipe ALL local leads, settings, and sweep history from this browser?')) {
      void handlers.onWipeLocalData();
    }
  });
}

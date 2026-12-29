import { esc, escAttr } from '../html-utils';
import type { AdvisorSettings } from '../types';
import { iconSvg } from './icons';

export interface SettingsHandlers {
  onSaveSettings: (settings: AdvisorSettings) => Promise<void>;
  onExportJson: () => Promise<void>;
  onImportJson: () => void;
  onExportCsv: () => void;
  onOpenCsvImport: () => void;
}

export function renderSettings(
  container: HTMLElement,
  settings: AdvisorSettings,
  leadCount: number,
  handlers: SettingsHandlers,
): void {
  container.innerHTML = `
    <div style="max-width:720px; display:flex; flex-direction:column; gap:16px;">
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
          <span class="muted">${esc(leadCount)} leads stored locally</span>
        </div>
        <div class="panel-body">
          <p class="muted" style="margin-bottom:12px;">
            Export a JSON backup to transfer your entire pipeline, scripts, and settings between PC and phone in seconds. Importing merges cleanly without duplicating existing leads.
          </p>
          <div class="row-actions">
            <button class="btn btn-primary btn-sm" id="set-export-json">${iconSvg('download', 14)} Export JSON Backup</button>
            <button class="btn btn-secondary btn-sm" id="set-import-json">${iconSvg('upload', 14)} Import / Merge JSON</button>
            <button class="btn btn-secondary btn-sm" id="set-export-csv">${iconSvg('csv', 14)} Export CSV</button>
            <button class="btn btn-secondary btn-sm" id="set-import-csv">${iconSvg('csv', 14)} Import CSV</button>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelector<HTMLFormElement>('#settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (id: string) =>
      container.querySelector<HTMLInputElement>(`#${id}`)?.value.trim() ?? '';
    const goal = Math.max(1, Math.min(100, Number(val('set-goal')) || 5));

    void handlers.onSaveSettings({
      ...settings,
      id: 'advisor',
      advisorName: val('set-name'),
      advisorPhone: val('set-phone'),
      agencyName: val('set-agency') || 'Great Eastern Takaful',
      weeklyGoal: goal,
    });
  });

  container.querySelector('#set-export-json')?.addEventListener('click', () => {
    void handlers.onExportJson();
  });
  container.querySelector('#set-import-json')?.addEventListener('click', handlers.onImportJson);
  container.querySelector('#set-export-csv')?.addEventListener('click', handlers.onExportCsv);
  container.querySelector('#set-import-csv')?.addEventListener('click', handlers.onOpenCsvImport);
}

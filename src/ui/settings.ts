import type { ScriptTone } from '../data/playbooks';
import { esc, escAttr } from '../html-utils';
import {
  getCockpitChips,
  getCockpitMode,
  getGlobalLanguage,
  getWorkdayConfig,
  saveWorkdayConfig,
  setCockpitMode,
  setGlobalLanguage,
  toggleCockpitChip,
  type CockpitChips,
  type CockpitMode,
} from '../services/game-feel';
import { isSoundEnabled, playClickTick, toggleSoundEnabled } from '../services/tactile';
import { getUiCopy } from '../services/i18n';
import {
  getContainerStyle,
  getThemePreset,
  setContainerStyle,
  setThemePreset,
  THEME_OPTIONS,
  type ContainerStyle,
  type ThemePreset,
} from '../services/theme';
import { checkForAppUpdate, forceRefreshApp } from '../services/updater';
import { isZenBootEnabled, setZenBootEnabled } from '../services/zen';
import type { AdvisorSettings } from '../types';
import { APP_CODENAME, APP_VERSION } from '../version';
import { iconSvg } from './icons';
import { showToast } from './toast';

export interface SettingsHandlers {
  onSaveSettings: (settings: AdvisorSettings) => Promise<void>;
  onAppearanceChange: (mode: 'light' | 'dark') => Promise<void>;
  onOpenPatchNotes: () => void;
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
  const activePreset = getThemePreset(settings.theme);
  const activeContainer = getContainerStyle();
  const wd = getWorkdayConfig();
  const chips = getCockpitChips();
  const cockpitMode = getCockpitMode();
  const lang = getGlobalLanguage();
  const ui = getUiCopy(lang);
  const soundOn = isSoundEnabled();
  const pad = (n: number) => String(n).padStart(2, '0');

  container.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:16px;">
      <header class="studio-header" style="margin-bottom:2px;">
        <div>
          <h1 class="serif-title" style="font-size:26px;">${esc(ui.settingsTitle)}</h1>
          <p class="muted" style="font-size:13.5px;">${esc(ui.settingsSub)}</p>
        </div>
      </header>

      <div class="capture-grid">
        <div class="capture-stack">
          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">${esc(ui.settingsProfileTitle)}</h2>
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
                <button type="submit" class="btn btn-primary btn-sm">${esc(ui.settingsSaveProfile)}</button>
              </div>
            </form>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">${esc(ui.settingsAppearanceTitle)}</h2>
              <div class="mode-switch">
                <button type="button" class="mode-switch-btn ${activeContainer === 'hairline' ? 'active' : ''}" data-set-cont="hairline">${esc(ui.surfaceHairline)}</button>
                <button type="button" class="mode-switch-btn ${activeContainer === 'bento' ? 'active' : ''}" data-set-cont="bento">${esc(ui.surfaceTactile)}</button>
                <button type="button" class="mode-switch-btn ${activeContainer === 'glass' ? 'active' : ''}" data-set-cont="glass">${esc(ui.surfaceGlass)}</button>
              </div>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:12px;">
              <div>
                <div class="section-label" style="margin-bottom:6px;">Dark Palettes (7)</div>
                <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(175px, 1fr)); gap:6px;">
                  ${THEME_OPTIONS.filter((t) => t.mode === 'dark')
                    .map((t) => renderThemeCard(t, activePreset))
                    .join('')}
                </div>
              </div>
              <div>
                <div class="section-label" style="margin-bottom:6px;">Light Palettes (5)</div>
                <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(175px, 1fr)); gap:6px;">
                  ${THEME_OPTIONS.filter((t) => t.mode === 'light')
                    .map((t) => renderThemeCard(t, activePreset))
                    .join('')}
                </div>
              </div>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">${esc(ui.settingsWorkdayTitle)}</h2>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:14px;">
              <div style="display:flex; gap:14px; flex-wrap:wrap; align-items:center; justify-content:space-between;">
                <div>
                  <div class="field-label" style="margin-bottom:5px;">${esc(ui.appLanguage)}</div>
                  <div class="mode-switch">
                    <button type="button" class="mode-switch-btn ${lang === 'en' ? 'active' : ''}" data-set-lang="en">English</button>
                    <button type="button" class="mode-switch-btn ${lang === 'bm' ? 'active' : ''}" data-set-lang="bm">BM</button>
                    <button type="button" class="mode-switch-btn ${lang === 'manglish' ? 'active' : ''}" data-set-lang="manglish">Manglish</button>
                  </div>
                </div>
                <div>
                  <div class="field-label" style="margin-bottom:5px;">${esc(ui.cockpitMode)}</div>
                  <div class="mode-switch">
                    <button type="button" class="mode-switch-btn ${cockpitMode === 'rookie' ? 'active' : ''}" data-set-mode="rookie">${esc(ui.rookieFull)}</button>
                    <button type="button" class="mode-switch-btn ${cockpitMode === 'pro' ? 'active' : ''}" data-set-mode="pro">${esc(ui.proFull)}</button>
                  </div>
                </div>
              </div>

              <form id="set-workday-form" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span style="font-weight:600; font-size:13px;">Workday Hours:</span>
                <input type="time" class="input" id="set-wd-start" value="${escAttr(`${pad(wd.startHour)}:${pad(wd.startMin)}`)}" style="width:116px; padding:5px 8px;" />
                <span class="muted">to</span>
                <input type="time" class="input" id="set-wd-end" value="${escAttr(`${pad(wd.endHour)}:${pad(wd.endMin)}`)}" style="width:116px; padding:5px 8px;" />
                <button type="submit" class="btn btn-secondary btn-xs">Save Hours</button>
              </form>

              <div class="row-actions">
                <button type="button" class="btn btn-secondary btn-xs" id="set-toggle-sound">
                  ${iconSvg(soundOn ? 'soundOn' : 'soundOff', 13)} Outcome Audio: ${soundOn ? 'ON' : 'Muted'}
                </button>
                <button type="button" class="btn btn-secondary btn-xs" id="set-test-sound">Test Chime</button>
                <button type="button" class="btn btn-secondary btn-xs" id="set-toggle-zen">
                  Zen Launchpad on Boot: ${isZenBootEnabled() ? 'ON' : 'OFF'}
                </button>
              </div>

              <div style="border-top:1px solid var(--border); padding-top:10px;">
                <div class="section-label" style="margin-bottom:6px;">Today Dashboard Modules (Plug-In Chips)</div>
                <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(180px, 1fr)); gap:8px; font-size:13px;">
                  ${renderSetChip('workdayWatch', 'Workday Chronometer', chips.workdayWatch)}
                  ${renderSetChip('inlineCalendar', 'Embedded Calendar', chips.inlineCalendar)}
                  ${renderSetChip('coachWhisper', 'Coach Whisper', chips.coachWhisper)}
                  ${renderSetChip('quickDrop', 'Quick Drop (3s)', chips.quickDrop)}
                  ${renderSetChip('momentumBar', 'Rejection Armor & Funnel', chips.momentumBar)}
                </div>
              </div>
            </div>
          </section>
        </div>

        <div class="capture-stack">
          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">App Version &amp; Auto-Updates</h2>
              <span class="badge mono">v${esc(APP_VERSION)}</span>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
              <div style="font-size:13px;"><strong>Build:</strong> ${esc(APP_CODENAME)}</div>
              <p class="muted" style="font-size:12.5px;">
                Daybook checks automatically for new releases every 5 minutes. Force Refresh clears browser cache while keeping 100% of your local leads intact.
              </p>
              <div class="row-actions">
                <button type="button" class="btn btn-primary btn-sm" id="set-check-update">${iconSvg('search', 14)} Check for Update</button>
                <button type="button" class="btn btn-secondary btn-sm" id="set-force-refresh">${iconSvg('reset', 14)} Force Refresh</button>
                <button type="button" class="btn btn-secondary btn-sm" id="set-patch-notes">Patch Notes</button>
              </div>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">PC-to-Phone Portability &amp; Data Backup</h2>
              <span class="muted">${esc(leadCount)} leads · Last: ${esc(lastBackup)}</span>
            </div>
            <div class="panel-body">
              <p class="muted" style="margin-bottom:12px;">
                Export a full JSON backup to transfer your pipeline, scripts, theme, workday hours, and cockpit chips between PC, office laptop, and phone.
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
                Share Malaysian call playbooks (scripts only) or a sanitized territory lead list (stages reset to Cold, DNC and notes stripped) with new agents.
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
              <h2 class="panel-title" style="color: var(--danger);">PDPA Privacy &amp; Shared PC Wipe</h2>
            </div>
            <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
              <p class="muted">Using a shared agency computer? Wipe all local leads, sweep history, and advisor settings immediately.</p>
              <button class="btn btn-danger btn-sm" id="set-wipe-all">${iconSvg('trash', 14)} Wipe Local Data</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  `;

  bindSettingsEvents(container, settings, leadCount, handlers);
}

function renderThemeCard(opt: (typeof THEME_OPTIONS)[number], activePreset: string): string {
  return `
    <button type="button" class="v4-theme-opt ${opt.id === activePreset ? 'active' : ''}" data-set-theme="${escAttr(opt.id)}" style="border:1px solid var(--border);">
      <span style="display:inline-flex; gap:3px;">
        ${opt.swatches.map((hex) => `<span class="v4-theme-swatch" style="background:${escAttr(hex)}; width:11px; height:11px;"></span>`).join('')}
      </span>
      <span>${esc(opt.label)}</span>
    </button>
  `;
}

function renderSetChip(key: string, label: string, checked: boolean): string {
  return `
    <label style="display:flex; align-items:center; gap:8px; cursor:pointer; padding:6px 8px; border:1px solid var(--border); border-radius:var(--radius-sm); background:var(--surface-subtle);">
      <input type="checkbox" data-set-chip="${escAttr(key)}" ${checked ? 'checked' : ''} />
      <span>${esc(label)}</span>
    </label>
  `;
}

function bindSettingsEvents(
  container: HTMLElement,
  settings: AdvisorSettings,
  leadCount: number,
  handlers: SettingsHandlers,
): void {
  container.querySelector<HTMLFormElement>('#settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (id: string) => container.querySelector<HTMLInputElement>(`#${id}`)?.value.trim() ?? '';
    void handlers.onSaveSettings({
      ...settings,
      id: 'advisor',
      advisorName: val('set-name'),
      advisorPhone: val('set-phone'),
      agencyName: val('set-agency') || 'Great Eastern Takaful',
      weeklyGoal: Math.max(1, Math.min(100, Number(val('set-goal')) || 5)),
      dailyCallGoal: Math.max(1, Math.min(200, Number(val('set-daily-goal')) || 10)),
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const preset = btn.dataset.setTheme as ThemePreset | undefined;
      if (!preset) return;
      const opt = setThemePreset(preset);
      await handlers.onAppearanceChange(opt.mode);
      renderSettings(container, { ...settings, theme: opt.mode }, leadCount, handlers);
      showToast(`Theme: ${opt.label}`);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-set-cont]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const style = btn.dataset.setCont as ContainerStyle | undefined;
      if (!style) return;
      setContainerStyle(style);
      renderSettings(container, settings, leadCount, handlers);
      showToast(style === 'hairline' ? 'Container: Hairline' : 'Container: Soft Bento');
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.setLang as ScriptTone | undefined;
      if (!next) return;
      setGlobalLanguage(next);
      renderSettings(container, settings, leadCount, handlers);
      showToast(`Script Language: ${next.toUpperCase()}`);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-set-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.setMode as CockpitMode | undefined;
      if (!next) return;
      setCockpitMode(next);
      renderSettings(container, settings, leadCount, handlers);
      showToast(next === 'rookie' ? 'Rookie Simple Mode enabled' : 'Pro Cockpit enabled');
    });
  });

  container.querySelector<HTMLFormElement>('#set-workday-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = container.querySelector<HTMLInputElement>('#set-wd-start')?.value ?? '09:00';
    const en = container.querySelector<HTMLInputElement>('#set-wd-end')?.value ?? '18:00';
    const [sh, sm] = s.split(':').map(Number);
    const [eh, em] = en.split(':').map(Number);
    if (!Number.isFinite(sh) || !Number.isFinite(eh)) return;
    saveWorkdayConfig({ startHour: sh!, startMin: sm || 0, endHour: eh!, endMin: em || 0 });
    showToast('Workday hours saved');
  });

  container.querySelector('#set-toggle-sound')?.addEventListener('click', () => {
    const next = toggleSoundEnabled();
    renderSettings(container, settings, leadCount, handlers);
    showToast(next ? 'Tactile audio ON' : 'Tactile audio muted');
  });
  container.querySelector('#set-test-sound')?.addEventListener('click', () => playClickTick());
  container.querySelector('#set-toggle-zen')?.addEventListener('click', () => {
    const next = setZenBootEnabled(!isZenBootEnabled());
    renderSettings(container, settings, leadCount, handlers);
    showToast(next ? 'Zen Launchpad enabled on startup' : 'Zen Launchpad disabled on startup');
  });

  container.querySelectorAll<HTMLInputElement>('[data-set-chip]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const key = cb.dataset.setChip as keyof CockpitChips | undefined;
      if (key) {
        toggleCockpitChip(key);
        showToast('Cockpit module updated');
      }
    });
  });

  container.querySelector('#set-check-update')?.addEventListener('click', () => {
    void checkForAppUpdate().then(({ hasUpdate }) => {
      if (!hasUpdate) showToast(`Daybook v${APP_VERSION} is up to date`);
    });
  });
  container.querySelector('#set-force-refresh')?.addEventListener('click', () => void forceRefreshApp());
  container.querySelector('#set-patch-notes')?.addEventListener('click', handlers.onOpenPatchNotes);

  container.querySelector('#set-export-json')?.addEventListener('click', () => void handlers.onExportJson());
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

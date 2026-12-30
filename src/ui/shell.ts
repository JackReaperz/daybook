import { esc, escAttr } from '../html-utils';
import {
  getCockpitChips,
  getCockpitMode,
  getGlobalLanguage,
  isRunnerVisionOn,
} from '../services/game-feel';
import { getUiCopy } from '../services/i18n';
import { isSoundEnabled } from '../services/tactile';
import {
  formatTodayMalaysianDate,
  getContainerStyle,
  getThemePreset,
  THEME_OPTIONS,
} from '../services/theme';
import type { AdvisorSettings, Lead } from '../types';
import { APP_VERSION } from '../version';
import { iconSvg } from './icons';

export type PageKey = 'today' | 'schedule' | 'scout' | 'pipeline' | 'studio' | 'settings';

export interface ShellRenderOptions {
  page: PageKey;
  leads: Lead[];
  settings: AdvisorSettings;
  isFullBleed?: boolean;
}

export function renderAppShellHtml(opts: ShellRenderOptions): string {
  const activeCount = opts.leads.filter((l) => l.stage !== 'dead').length;
  const activePreset = getThemePreset(opts.settings.theme);
  const activeContainer = getContainerStyle();
  const chips = getCockpitChips();
  const cockpitMode = getCockpitMode();
  const lang = getGlobalLanguage();
  const ui = getUiCopy(lang);
  const runnerOn = isRunnerVisionOn();
  const todayLabel = formatTodayMalaysianDate();

  return `
    <div class="v4-shell">
      <header class="v4-dock-bar">
        <div class="v4-dock-left">
          <button type="button" class="v4-brand-pill" id="top-version-btn" title="View patch notes">
            <img src="./daybook-logo.jpg" alt="Daybook" class="v4-brand-logo" />
            <span class="v4-brand-name">Daybook</span>
            <span class="v4-brand-ver">v${esc(APP_VERSION)}</span>
          </button>
          <span class="v4-date-chip hide-mobile" title="Today's date">${esc(todayLabel)}</span>
        </div>

        <nav class="v4-dock-center" aria-label="Primary workspace navigation">
          <div class="v4-nav-dock">
            ${renderDockBtn(opts.page, 'today', ui.navToday, 'dashboard')}
            ${renderDockBtn(opts.page, 'schedule', ui.navSchedule, 'calendar')}
            ${renderDockBtn(opts.page, 'scout', ui.navScout, 'find')}
            ${renderDockBtn(opts.page, 'pipeline', ui.navPipeline, 'pipeline', activeCount)}
            ${renderDockBtn(opts.page, 'studio', ui.navStudio, 'templates')}
          </div>
        </nav>

        <div class="v4-dock-right">
          <div class="v4-quick-toggles hide-mobile" aria-label="Quick mode and language toggles">
            <div class="mode-switch mode-switch-compact" title="${escAttr(ui.cockpitMode)}">
              <button type="button" class="mode-switch-btn ${cockpitMode === 'rookie' ? 'active' : ''}" data-cockpit-mode="rookie">${esc(ui.rookieShort)}</button>
              <button type="button" class="mode-switch-btn ${cockpitMode === 'pro' ? 'active' : ''}" data-cockpit-mode="pro">${esc(ui.proShort)}</button>
            </div>
            <div class="mode-switch mode-switch-compact" title="${escAttr(ui.appLanguage)}">
              <button type="button" class="mode-switch-btn ${lang === 'en' ? 'active' : ''}" data-global-lang="en">EN</button>
              <button type="button" class="mode-switch-btn ${lang === 'bm' ? 'active' : ''}" data-global-lang="bm">BM</button>
              <button type="button" class="mode-switch-btn ${lang === 'manglish' ? 'active' : ''}" data-global-lang="manglish">MY</button>
            </div>
          </div>

          <div class="v4-util-capsule">
            <button type="button" class="v4-cmd-pill" id="top-cmd-k" title="Search leads or run command (Ctrl+K)">
              ${iconSvg('search', 14)}
              <span>${esc(ui.jumpSearch)}</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button type="button" class="btn btn-primary btn-xs" id="top-add-lead" style="padding:6px 12px;">
              ${iconSvg('plus', 14)} <span class="hide-mobile">${esc(ui.addBtn)}</span>
            </button>
            <button type="button" class="v4-icon-btn ${runnerOn ? 'active' : ''}" id="top-runner-btn" title="Runner Vision Focus Mode (dim distractions)">
              ${iconSvg('flame', 15)}
            </button>
            <button type="button" class="v4-icon-btn hide-mobile" id="top-export-json" title="Export JSON backup">
              ${iconSvg('download', 15)}
            </button>
            <button type="button" class="v4-icon-btn hide-mobile" id="top-import-json" title="Restore or merge JSON backup">
              ${iconSvg('upload', 15)}
            </button>
            <button type="button" class="v4-icon-btn" id="top-sound" title="${isSoundEnabled() ? 'Mute tactile UI sounds' : 'Enable tactile UI sounds'}">
              ${iconSvg(isSoundEnabled() ? 'soundOn' : 'soundOff', 15)}
            </button>
            <div class="v4-theme-wrap">
              <button type="button" class="v4-icon-btn" id="top-theme-btn" title="Theme, Container & Cockpit Plug-In Chips">
                ${iconSvg('palette', 15)}
              </button>
              <div class="v4-theme-popover" id="theme-popover" role="menu" style="width:276px; max-height:80vh; overflow-y:auto;">
                <div style="font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted);">
                  Dark Palettes (7)
                </div>
                <div style="display:flex; flex-direction:column; gap:2px;">
                  ${THEME_OPTIONS.filter((o) => o.mode === 'dark')
                    .map((opt) => renderThemeOptionRow(opt, activePreset))
                    .join('')}
                </div>
                <div style="font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); margin-top:4px;">
                  Light Palettes (5)
                </div>
                <div style="display:flex; flex-direction:column; gap:2px;">
                  ${THEME_OPTIONS.filter((o) => o.mode === 'light')
                    .map((opt) => renderThemeOptionRow(opt, activePreset))
                    .join('')}
                </div>
                <div style="border-top:1px solid var(--border); padding-top:8px;">
                  <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); margin-bottom:6px;">
                    ${esc(ui.surfaceStyle)}
                  </div>
                  <div class="mode-switch" style="width:100%;">
                    <button type="button" class="mode-switch-btn ${activeContainer === 'hairline' ? 'active' : ''}" data-container-style="hairline" style="flex:1;">${esc(ui.surfaceHairline)}</button>
                    <button type="button" class="mode-switch-btn ${activeContainer === 'bento' ? 'active' : ''}" data-container-style="bento" style="flex:1;">${esc(ui.surfaceTactile)}</button>
                    <button type="button" class="mode-switch-btn ${activeContainer === 'glass' ? 'active' : ''}" data-container-style="glass" style="flex:1;">${esc(ui.surfaceGlass)}</button>
                  </div>
                </div>
                <div style="border-top:1px solid var(--border); padding-top:8px;">
                  <div style="font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); margin-bottom:6px;">
                    ${esc(ui.appLanguage)}
                  </div>
                  <div class="mode-switch" style="width:100%; margin-bottom:6px;">
                    <button type="button" class="mode-switch-btn ${lang === 'en' ? 'active' : ''}" data-global-lang="en" style="flex:1;">EN</button>
                    <button type="button" class="mode-switch-btn ${lang === 'bm' ? 'active' : ''}" data-global-lang="bm" style="flex:1;">BM</button>
                    <button type="button" class="mode-switch-btn ${lang === 'manglish' ? 'active' : ''}" data-global-lang="manglish" style="flex:1;">Manglish</button>
                  </div>
                  <div class="mode-switch" style="width:100%;">
                    <button type="button" class="mode-switch-btn ${cockpitMode === 'rookie' ? 'active' : ''}" data-cockpit-mode="rookie" style="flex:1;">${esc(ui.rookieFull)}</button>
                    <button type="button" class="mode-switch-btn ${cockpitMode === 'pro' ? 'active' : ''}" data-cockpit-mode="pro" style="flex:1;">${esc(ui.proFull)}</button>
                  </div>
                </div>
                <div style="border-top:1px solid var(--border); padding-top:8px;">
                  <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); margin-bottom:6px;">
                    ${esc(ui.cockpitChips)}
                  </div>
                  <div style="display:flex; flex-direction:column; gap:4px; font-size:12px;">
                    ${renderChipToggle('workdayWatch', 'Workday Chronometer', chips.workdayWatch)}
                    ${renderChipToggle('inlineCalendar', 'Embedded Calendar', chips.inlineCalendar)}
                    ${renderChipToggle('coachWhisper', 'Coach Whisper', chips.coachWhisper)}
                    ${renderChipToggle('quickDrop', 'Quick Drop (3s)', chips.quickDrop)}
                    ${renderChipToggle('momentumBar', 'Rejection Armor & Funnel', chips.momentumBar)}
                  </div>
                </div>
              </div>
            </div>
            <button type="button" class="v4-icon-btn ${opts.page === 'settings' ? 'active' : ''}" id="top-settings-btn" title="Advisor Settings & Data">
              ${iconSvg('settings', 15)}
            </button>
          </div>
        </div>
      </header>

      <div class="v4-workspace">
        <main class="v4-canvas ${opts.isFullBleed ? 'v4-canvas-fullbleed' : ''}" id="page-content"></main>
        <aside class="drawer" id="lead-drawer" aria-label="Lead inspector"></aside>
      </div>

      <nav class="v4-mobile-dock" style="grid-template-columns:repeat(5,minmax(0,1fr));" aria-label="Mobile navigation">
        ${renderMobileBtn(opts.page, 'today', ui.navToday, 'dashboard')}
        ${renderMobileBtn(opts.page, 'schedule', ui.navSchedule, 'calendar')}
        ${renderMobileBtn(opts.page, 'scout', ui.navScout, 'find')}
        ${renderMobileBtn(opts.page, 'pipeline', ui.navPipeline, 'pipeline')}
        ${renderMobileBtn(opts.page, 'studio', ui.navStudio, 'templates')}
      </nav>

      <div class="modal-backdrop" id="modal-backdrop"></div>
      <input type="file" id="json-import-input" accept=".json,application/json" style="display:none;" />
      <input type="file" id="pack-import-input" accept=".json,application/json" style="display:none;" />
    </div>
  `;
}

function renderThemeOptionRow(
  opt: (typeof THEME_OPTIONS)[number],
  activePreset: string,
): string {
  return `
    <button type="button" class="v4-theme-opt ${opt.id === activePreset ? 'active' : ''}" data-theme-preset="${escAttr(opt.id)}">
      <span style="display:inline-flex; gap:3px;">
        ${opt.swatches
          .map((hex) => `<span class="v4-theme-swatch" style="background:${escAttr(hex)}; width:11px; height:11px;"></span>`)
          .join('')}
      </span>
      <span>${esc(opt.label)}</span>
    </button>
  `;
}

function renderChipToggle(key: string, label: string, enabled: boolean): string {
  return `
    <label style="display:flex; align-items:center; justify-content:space-between; cursor:pointer; padding:2px 4px;">
      <span>${esc(label)}</span>
      <input type="checkbox" data-cockpit-chip="${escAttr(key)}" ${enabled ? 'checked' : ''} />
    </label>
  `;
}

function renderDockBtn(
  activePage: PageKey,
  key: PageKey,
  label: string,
  icon: 'dashboard' | 'calendar' | 'find' | 'pipeline' | 'templates',
  count?: number,
): string {
  return `
    <button type="button" class="v4-dock-btn ${activePage === key ? 'active' : ''}" data-nav="${key}">
      ${iconSvg(icon, 15)}
      <span>${esc(label)}</span>
      ${typeof count === 'number' && count > 0 ? `<span class="v4-dock-badge">${esc(count)}</span>` : ''}
    </button>
  `;
}

function renderMobileBtn(
  activePage: PageKey,
  key: PageKey,
  label: string,
  icon: 'dashboard' | 'calendar' | 'find' | 'pipeline' | 'templates',
): string {
  return `
    <button type="button" class="v4-mobile-btn ${activePage === key ? 'active' : ''}" data-nav="${key}">
      ${iconSvg(icon, 17)}
      <span>${esc(label)}</span>
    </button>
  `;
}

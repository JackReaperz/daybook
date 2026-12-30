import { esc } from '../html-utils';
import { isSoundEnabled } from '../services/tactile';
import type { AdvisorSettings, Lead } from '../types';
import { APP_VERSION } from '../version';
import { iconSvg } from './icons';

export type PageKey = 'today' | 'scout' | 'pipeline' | 'studio' | 'settings';

export interface ShellRenderOptions {
  page: PageKey;
  leads: Lead[];
  settings: AdvisorSettings;
  isFullBleed?: boolean;
}

export function renderAppShellHtml(opts: ShellRenderOptions): string {
  const activeCount = opts.leads.filter((l) => l.stage !== 'dead').length;

  return `
    <div class="v4-shell">
      <header class="v4-dock-bar">
        <div class="v4-dock-left">
          <button type="button" class="v4-brand-pill" id="top-version-btn" title="View patch notes">
            <span class="v4-brand-mark">LM</span>
            <span class="v4-brand-name">Lead Machine</span>
            <span class="v4-brand-ver">v${esc(APP_VERSION)}</span>
          </button>
        </div>

        <nav class="v4-dock-center" aria-label="Primary workspace navigation">
          <div class="v4-nav-dock">
            ${renderDockBtn(opts.page, 'today', 'Today', 'dashboard')}
            ${renderDockBtn(opts.page, 'scout', 'Scout', 'find')}
            ${renderDockBtn(opts.page, 'pipeline', 'Pipeline', 'pipeline', activeCount)}
            ${renderDockBtn(opts.page, 'studio', 'Studio', 'templates')}
          </div>
        </nav>

        <div class="v4-dock-right">
          <div class="v4-util-capsule">
            <button type="button" class="v4-cmd-pill" id="top-cmd-k" title="Search leads or run command (Ctrl+K)">
              ${iconSvg('search', 14)}
              <span>Jump...</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button type="button" class="btn btn-primary btn-xs" id="top-add-lead" style="padding:6px 12px;">
              ${iconSvg('plus', 14)} <span class="hide-mobile">Add</span>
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
            <button type="button" class="v4-icon-btn" id="top-theme" title="Toggle Warm Paper / Obsidian Brass mode">
              ${iconSvg(opts.settings.theme === 'dark' ? 'sun' : 'moon', 15)}
            </button>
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

      <nav class="v4-mobile-dock" aria-label="Mobile navigation">
        ${renderMobileBtn(opts.page, 'today', 'Today', 'dashboard')}
        ${renderMobileBtn(opts.page, 'scout', 'Scout', 'find')}
        ${renderMobileBtn(opts.page, 'pipeline', 'Pipeline', 'pipeline')}
        ${renderMobileBtn(opts.page, 'studio', 'Studio', 'templates')}
      </nav>

      <div class="modal-backdrop" id="modal-backdrop"></div>
      <input type="file" id="json-import-input" accept=".json,application/json" style="display:none;" />
      <input type="file" id="pack-import-input" accept=".json,application/json" style="display:none;" />
    </div>
  `;
}

function renderDockBtn(
  activePage: PageKey,
  key: PageKey,
  label: string,
  icon: 'dashboard' | 'find' | 'pipeline' | 'templates',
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
  icon: 'dashboard' | 'find' | 'pipeline' | 'templates',
): string {
  return `
    <button type="button" class="v4-mobile-btn ${activePage === key ? 'active' : ''}" data-nav="${key}">
      ${iconSvg(icon, 17)}
      <span>${esc(label)}</span>
    </button>
  `;
}

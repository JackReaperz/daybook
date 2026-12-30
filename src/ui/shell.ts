import { esc } from '../html-utils';
import { isSoundEnabled } from '../services/tactile';
import type { AdvisorSettings, Lead } from '../types';
import { APP_VERSION } from '../version';
import { iconSvg } from './icons';

export type PageKey =
  | 'dashboard'
  | 'map'
  | 'capture'
  | 'pipeline'
  | 'templates'
  | 'roleplay'
  | 'momentum'
  | 'settings';

export const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: 'Dashboard',
  map: 'Territory Map',
  capture: 'Capture & Import',
  pipeline: 'Pipeline',
  templates: 'Playbooks & Frameworks',
  roleplay: 'Buddy Roleplay Dojo',
  momentum: 'Momentum & Evidence',
  settings: 'Settings',
};

export interface ShellRenderOptions {
  page: PageKey;
  sidebarCollapsed: boolean;
  leads: Lead[];
  settings: AdvisorSettings;
}

export function renderAppShellHtml(opts: ShellRenderOptions): string {
  const apptCount = opts.leads.filter((l) => l.stage === 'appt').length;
  const goalPct = Math.min(
    100,
    Math.round((apptCount / Math.max(1, opts.settings.weeklyGoal)) * 100),
  );

  return `
    <div class="app-shell">
      <aside class="sidebar ${opts.sidebarCollapsed ? 'collapsed' : ''}" id="lm-sidebar">
        <div class="sidebar-head">
          <div class="brand">
            <div class="brand-mark">LM</div>
            <div class="sb-hide">
              <div class="brand-title">Lead Machine</div>
              <button type="button" class="brand-sub" id="sb-version-btn" title="View patch notes" style="background:none; border:none; padding:0; cursor:pointer; text-align:left; text-decoration:underline;">
                v${esc(APP_VERSION)} · Patch Notes
              </button>
            </div>
          </div>
          <button class="btn btn-secondary btn-icon" id="btn-collapse" title="Toggle sidebar">
            ${iconSvg(opts.sidebarCollapsed ? 'expand' : 'collapse', 15)}
          </button>
        </div>

        <nav class="sidebar-nav" aria-label="Main navigation">
          <div class="nav-group-label sb-hide">Daily Work</div>
          ${renderNavBtn(opts.page, 'dashboard', 'Dashboard', 'dashboard')}
          ${renderNavBtn(opts.page, 'map', 'Territory Map', 'find')}
          ${renderNavBtn(opts.page, 'capture', 'Capture & Import', 'inbox')}
          ${renderNavBtn(opts.page, 'pipeline', 'Pipeline', 'pipeline')}

          <div class="nav-group-label sb-hide">Practice &amp; Growth</div>
          ${renderNavBtn(opts.page, 'templates', 'Playbooks', 'templates')}
          ${renderNavBtn(opts.page, 'roleplay', 'Roleplay Dojo', 'roleplay')}
          ${renderNavBtn(opts.page, 'momentum', 'Momentum', 'flame')}

          <div class="nav-group-label sb-hide">System</div>
          ${renderNavBtn(opts.page, 'settings', 'Settings', 'settings')}
        </nav>

        <div class="sidebar-footer sb-hide">
          <div class="goal-row">
            <span>Weekly Goal</span>
            <strong>${esc(apptCount)} / ${esc(opts.settings.weeklyGoal)}</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${goalPct}%"></div>
          </div>
        </div>
      </aside>

      <div class="main-col">
        <header class="topbar">
          <div class="topbar-left">
            <h1 class="topbar-title" id="topbar-title">${esc(PAGE_TITLES[opts.page])}</h1>
            <button type="button" class="badge" id="top-version-btn" title="View patch notes" style="cursor:pointer;">
              v${esc(APP_VERSION)}
            </button>
          </div>
          <div class="topbar-actions">
            <button class="cmd-trigger" id="top-cmd-k" title="Search leads or run command (Ctrl+K)">
              ${iconSvg('search', 14)}
              <span>Search leads or jump...</span>
              <span class="cmd-kbd">Ctrl K</span>
            </button>
            <button class="btn btn-secondary btn-sm" id="top-export-json" title="Backup all leads & scripts to a file for phone transfer">
              ${iconSvg('download', 14)} <span class="hide-mobile">Backup</span>
            </button>
            <button class="btn btn-secondary btn-sm" id="top-import-json" title="Restore or merge a backup file from PC or phone">
              ${iconSvg('upload', 14)} <span class="hide-mobile">Restore</span>
            </button>
            <button class="btn btn-primary btn-sm" id="top-add-lead">
              ${iconSvg('plus', 14)} <span class="hide-mobile">Add Lead</span>
            </button>
            <button class="btn btn-secondary btn-icon" id="top-sound" title="${isSoundEnabled() ? 'Mute tactile UI sounds' : 'Enable tactile UI sounds'}">
              ${iconSvg(isSoundEnabled() ? 'soundOn' : 'soundOff', 15)}
            </button>
            <button class="btn btn-secondary btn-icon" id="top-theme" title="Toggle light or dark mode">
              ${iconSvg(opts.settings.theme === 'dark' ? 'sun' : 'moon', 15)}
            </button>
            <button class="btn btn-secondary btn-icon" id="top-settings-mobile" title="Settings">
              ${iconSvg('settings', 15)}
            </button>
          </div>
        </header>

        <div class="workspace-wrap">
          <main class="content-scroll ${opts.page === 'map' ? 'content-map-mode' : ''}" id="page-content"></main>
          <aside class="drawer" id="lead-drawer" aria-label="Lead details"></aside>
        </div>
      </div>

      <nav class="mobile-nav" aria-label="Mobile navigation">
        ${renderMobileNavBtn(opts.page, 'dashboard', 'Home', 'dashboard')}
        ${renderMobileNavBtn(opts.page, 'map', 'Map', 'find')}
        ${renderMobileNavBtn(opts.page, 'capture', 'Capture', 'inbox')}
        ${renderMobileNavBtn(opts.page, 'pipeline', 'Pipeline', 'pipeline')}
        ${renderMobileNavBtn(opts.page, 'templates', 'Playbooks', 'templates')}
      </nav>

      <div class="modal-backdrop" id="modal-backdrop"></div>
      <input type="file" id="json-import-input" accept=".json,application/json" style="display:none;" />
      <input type="file" id="pack-import-input" accept=".json,application/json" style="display:none;" />
    </div>
  `;
}

function renderNavBtn(
  activePage: PageKey,
  key: PageKey,
  label: string,
  icon: 'dashboard' | 'find' | 'inbox' | 'pipeline' | 'templates' | 'roleplay' | 'flame' | 'settings',
): string {
  return `
    <button class="nav-item ${activePage === key ? 'active' : ''}" data-nav="${key}" title="${esc(label)}">
      ${iconSvg(icon, 16)}
      <span class="sb-hide">${esc(label)}</span>
    </button>
  `;
}

function renderMobileNavBtn(
  activePage: PageKey,
  key: PageKey,
  label: string,
  icon: 'dashboard' | 'find' | 'inbox' | 'pipeline' | 'templates',
): string {
  return `
    <button class="mobile-nav-btn ${activePage === key ? 'active' : ''}" data-nav="${key}">
      ${iconSvg(icon, 18)}
      <span>${esc(label)}</span>
    </button>
  `;
}

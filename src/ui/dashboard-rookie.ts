import { esc } from '../html-utils';
import { setCockpitMode } from '../services/game-feel';
import { getUiCopy } from '../services/i18n';
import type { AdvisorSettings } from '../types';
import { iconSvg } from './icons';
import type { PageKey } from './shell';
import { showToast } from './toast';

export interface RookieDashParams {
  container: HTMLElement;
  greeting: string;
  advisorMissing: boolean;
  dossierHtml: string;
  callsToday: number;
  totalAppts: number;
  leadCount: number;
  dailyPct: number;
  settings: AdvisorSettings;
  onNavigate: (page: PageKey) => void;
  onSkipFocus: () => void;
  onAutoFind: () => void;
  onSelectLead: (leadId: string) => void;
}

export function renderRookieDashboard(p: RookieDashParams): void {
  const ui = getUiCopy();
  p.container.innerHTML = `
    <div class="v4-canvas-inner" style="max-width:780px; margin:0 auto;">
      <header class="today-header" style="margin-bottom:16px;">
        <div>
          <span class="dossier-kicker" style="color:var(--accent);">${esc(ui.rookieKicker)}</span>
          <h1 class="today-greeting" style="margin-top:2px;">${esc(p.greeting)}</h1>
        </div>
        <button type="button" class="btn btn-secondary btn-xs" id="rookie-upgrade-pro">${esc(ui.switchToPro)}</button>
      </header>

      ${
        p.advisorMissing
          ? `<div class="panel" style="margin-bottom:14px; border-left:4px solid var(--brass);">
              <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:10px 16px;">
                <div><strong>${esc(ui.step1Profile)}</strong> <span class="muted">${esc(ui.step1ProfileHint)}</span></div>
                <button class="btn btn-primary btn-xs" data-dash-nav="settings">${esc(ui.openSettings)}</button>
              </div>
            </div>`
          : ''
      }

      <div style="display:flex; flex-direction:column; gap:16px;">
        ${p.dossierHtml}

        <section class="rhythm-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <div>
              <div class="dossier-kicker" style="color:var(--text-muted);">${esc(ui.todaySimpleTarget)}</div>
              <div style="font-size:14px; margin-top:2px;">
                <strong class="mono">${esc(p.callsToday)} / ${esc(p.settings.dailyCallGoal)}</strong> ${esc(ui.callsTodayLabel)} ·
                <strong class="mono">${esc(p.totalAppts)} / ${esc(p.settings.weeklyGoal)}</strong> ${esc(ui.apptsWeekLabel)}
              </div>
            </div>
            <div class="row-actions">
              <button type="button" class="btn btn-secondary btn-xs" data-dash-nav="scout">${iconSvg('find', 13)} ${esc(ui.findLeadsBtn)}</button>
              <button type="button" class="btn btn-secondary btn-xs" data-dash-nav="pipeline">${iconSvg('pipeline', 13)} ${esc(ui.allLeadsBtn)} (${esc(p.leadCount)})</button>
            </div>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${p.dailyPct}%;"></div></div>
          <div class="muted" style="font-size:12px;">${esc(ui.rookieFocusHint)}</div>
        </section>
      </div>
    </div>
  `;

  p.container.querySelector('#rookie-upgrade-pro')?.addEventListener('click', () => {
    setCockpitMode('pro');
    showToast('Switched to Pro Cockpit');
    p.onNavigate('today');
  });
  p.container.querySelectorAll<HTMLElement>('[data-dash-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      const page = el.dataset.dashNav as PageKey | undefined;
      if (page) p.onNavigate(page);
    });
  });
  p.container.querySelector('#dash-skip-focus')?.addEventListener('click', p.onSkipFocus);
  p.container.querySelector('#dash-auto-find')?.addEventListener('click', p.onAutoFind);
  p.container.querySelectorAll<HTMLElement>('[data-dash-lead]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.dashLead;
      if (id) p.onSelectLead(id);
    });
  });
}

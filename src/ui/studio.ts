import { esc } from '../html-utils';
import { getUiCopy } from '../services/i18n';
import type { AdvisorSettings, Lead, ScriptTemplate } from '../types';
import { destroyMomentumChart, renderMomentumPage } from './momentum';
import { renderRoleplayDojo } from './roleplay';
import { renderTemplates, type TemplatesHandlers, type TemplatesState } from './templates';

export type StudioTab = 'playbooks' | 'frameworks' | 'roleplay' | 'momentum';

export interface StudioRenderOptions {
  activeTab: StudioTab;
  leads: Lead[];
  templates: ScriptTemplate[];
  settings: AdvisorSettings;
  templatesState: TemplatesState;
  templatesHandlers: TemplatesHandlers;
  onTabChange: (tab: StudioTab) => void;
  onStartSprint: () => void;
}

const STUDIO_TITLES: Record<StudioTab, { title: string; subtitle: string }> = {
  playbooks: {
    title: 'Field Playbooks',
    subtitle: 'B2B business owners and B2C personal Takaful scripts in BM, English, and Manglish.',
  },
  frameworks: {
    title: 'Sales Field Manual',
    subtitle: 'Authentic Challenger, SPIN, Sandler, and Voss principles tailored to Malaysia.',
  },
  roleplay: {
    title: 'Buddy Roleplay Dojo',
    subtitle: 'Step away from the dialer. Run a 15-minute face-to-face or call drill with a partner.',
  },
  momentum: {
    title: 'Momentum & Evidence',
    subtitle: 'Your 84-day proof-of-work heatmap, daily volume, and conversion ratios.',
  },
};

export function renderStudioHub(container: HTMLElement, opts: StudioRenderOptions): void {
  if (opts.activeTab !== 'momentum') destroyMomentumChart();

  const meta = STUDIO_TITLES[opts.activeTab];
  const ui = getUiCopy();

  container.innerHTML = `
    <div class="v4-canvas-inner studio-learning-zone" data-studio-module="${opts.activeTab}">
      <header class="studio-header studio-learning-banner">
        <div>
          <span class="studio-mode-badge">Learning &amp; Practice Space · Distinct From Dialer</span>
          <h1 class="serif-title" style="font-size:26px; margin-top:4px;">${esc(ui.studioTitle)} · ${esc(meta.title)}</h1>
          <p class="muted" style="font-size:13.5px; margin-top:2px;">${esc(ui.studioSub)}</p>
        </div>
        <div class="studio-subdock" role="tablist" aria-label="Studio modules">
          <button type="button" class="studio-tab ${opts.activeTab === 'playbooks' ? 'active' : ''}" data-studio-tab="playbooks">
            <span class="dot" style="background:#d97706;"></span> ${esc(ui.studioPlaybooks)}
          </button>
          <button type="button" class="studio-tab ${opts.activeTab === 'frameworks' ? 'active' : ''}" data-studio-tab="frameworks">
            <span class="dot" style="background:#6366f1;"></span> ${esc(ui.studioFrameworks)}
          </button>
          <button type="button" class="studio-tab ${opts.activeTab === 'roleplay' ? 'active' : ''}" data-studio-tab="roleplay">
            <span class="dot" style="background:#e11d48;"></span> ${esc(ui.studioRoleplay)}
          </button>
          <button type="button" class="studio-tab ${opts.activeTab === 'momentum' ? 'active' : ''}" data-studio-tab="momentum">
            <span class="dot" style="background:#059669;"></span> ${esc(ui.studioMomentum)}
          </button>
        </div>
      </header>
      <div id="studio-body-slot"></div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-studio-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.studioTab as StudioTab | undefined;
      if (next && next !== opts.activeTab) opts.onTabChange(next);
    });
  });

  const body = container.querySelector<HTMLElement>('#studio-body-slot');
  if (!body) return;

  if (opts.activeTab === 'roleplay') {
    renderRoleplayDojo(body);
    return;
  }

  if (opts.activeTab === 'momentum') {
    renderMomentumPage(body, opts.leads, opts.settings, opts.onStartSprint);
    return;
  }

  renderTemplates(
    body,
    opts.templates,
    opts.leads,
    opts.settings,
    {
      ...opts.templatesState,
      section: opts.activeTab === 'frameworks' ? 'frameworks' : 'battlecards',
    },
    opts.templatesHandlers,
  );
}

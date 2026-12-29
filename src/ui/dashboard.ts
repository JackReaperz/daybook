import { CATEGORY_MAP, PIPELINE_STAGES, STAGE_MAP } from '../data';
import { esc, escAttr } from '../html-utils';
import type { AdvisorSettings, Lead } from '../types';

export interface DashboardHandlers {
  onSelectLead: (leadId: string) => void;
  onNavigate: (page: 'find' | 'pipeline' | 'settings') => void;
}

const TWO_DAYS_MS = 2 * 86_400_000;

export function renderDashboard(
  container: HTMLElement,
  leads: Lead[],
  settings: AdvisorSettings,
  handlers: DashboardHandlers,
): void {
  const now = Date.now();
  const total = leads.length;
  const appts = leads.filter((l) => l.stage === 'appt').length;
  const infoSent = leads.filter((l) => l.stage === 'info').length;
  const dueLeads = leads.filter((l) => {
    if (l.stage === 'cold' || l.stage === 'appt' || l.stage === 'dead') return false;
    if (!l.lastContact) return true;
    return now - Date.parse(l.lastContact) > TWO_DAYS_MS;
  });

  const stageCounts = PIPELINE_STAGES.map((stage) => ({
    stage,
    count: leads.filter((l) => l.stage === stage.key).length,
  }));
  const maxCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const advisorMissing = !settings.advisorName.trim() || !settings.advisorPhone.trim();

  container.innerHTML = `
    ${
      advisorMissing
        ? `<div class="panel" style="margin-bottom:16px; border-color: var(--warm);">
            <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
              <div>
                <strong>Set your Advisor Profile</strong>
                <div class="muted">Add your name and phone in local Settings to auto-fill all call and WhatsApp scripts.</div>
              </div>
              <button class="btn btn-primary btn-sm" data-dash-nav="settings">Open Settings</button>
            </div>
          </div>`
        : ''
    }

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Total Leads</div>
        <div class="kpi-value">${esc(total)}</div>
        <div class="kpi-sub">saved in local Dexie DB</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Follow-Ups Due</div>
        <div class="kpi-value" style="color: var(--warm);">${esc(dueLeads.length)}</div>
        <div class="kpi-sub">need outreach today</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Info Sent</div>
        <div class="kpi-value" style="color: var(--accent);">${esc(infoSent)}</div>
        <div class="kpi-sub">awaiting prospect reply</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Appointments</div>
        <div class="kpi-value" style="color: var(--success);">${esc(appts)} / ${esc(settings.weeklyGoal)}</div>
        <div class="kpi-sub">weekly target progress</div>
      </div>
    </div>

    <div class="dash-grid">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Pipeline Stages</h2>
          <button class="btn btn-secondary btn-xs" data-dash-nav="pipeline">View All</button>
        </div>
        <div class="panel-body">
          ${stageCounts
            .map(
              ({ stage, count }) => `
              <div class="stage-bar-row">
                <div class="stage-bar-label">
                  <span class="dot" style="background:${escAttr(stage.color)}"></span>
                  <span>${esc(stage.label)}</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${Math.round((count / maxCount) * 100)}%; background:${escAttr(stage.color)};"></div>
                </div>
                <div class="stage-bar-count">${esc(count)}</div>
              </div>
            `,
            )
            .join('')}
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Needs Attention - What to do now</h2>
          <span class="muted">${esc(dueLeads.length)} due</span>
        </div>
        <div>
          ${
            total === 0
              ? `<div class="empty-state">
                  <p><strong>No leads in your pipeline yet.</strong></p>
                  <p class="muted" style="margin:6px 0 14px;">Import a CSV list or add your first lead to start calling.</p>
                  <button class="btn btn-primary btn-sm" data-dash-nav="find">Find or Import Leads</button>
                </div>`
              : dueLeads.length === 0
                ? `<div class="empty-state">
                    <p><strong>All caught up.</strong></p>
                    <p class="muted">No overdue follow-ups right now.</p>
                  </div>`
                : dueLeads
                    .slice(0, 10)
                    .map((lead) => {
                      const stage = STAGE_MAP[lead.stage];
                      const cat = CATEGORY_MAP[lead.category];
                      const days = lead.lastContact
                        ? `${Math.floor((now - Date.parse(lead.lastContact)) / 86_400_000)}d ago`
                        : 'Never contacted';
                      return `
                        <div class="attn-row" data-dash-lead="${escAttr(lead.id)}">
                          <div>
                            <div class="attn-name">${esc(lead.businessName)}</div>
                            <div class="attn-meta">${esc(cat.name)} · ${esc(lead.area || 'Malaysia')}</div>
                          </div>
                          <div>
                            <div class="attn-action">${esc(stage.nextAction)}</div>
                            <div class="attn-meta" style="text-align:right;">${esc(days)}</div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
          }
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll<HTMLElement>('[data-dash-lead]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.dashLead;
      if (id) handlers.onSelectLead(id);
    });
  });

  container.querySelectorAll<HTMLElement>('[data-dash-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.dataset.dashNav as 'find' | 'pipeline' | 'settings' | undefined;
      if (target) handlers.onNavigate(target);
    });
  });
}

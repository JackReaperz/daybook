import { CATEGORY_MAP, PIPELINE_STAGES, STAGE_MAP } from '../data';
import { esc, escAttr, safeUrl } from '../html-utils';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import type { AdvisorSettings, Lead } from '../types';
import { iconSvg } from './icons';

export interface DashboardHandlers {
  focusIndex: number;
  onSkipFocus: () => void;
  onSelectLead: (leadId: string) => void;
  onNavigate: (page: 'find' | 'pipeline' | 'settings') => void;
  onAutoFind: () => void;
}

const TWO_DAYS_MS = 2 * 86_400_000;

interface FocusTask {
  lead: Lead;
  priorityLabel: string;
  instruction: string;
}

function buildFocusQueue(leads: Lead[]): FocusTask[] {
  const now = Date.now();
  const queue: FocusTask[] = [];
  const seen = new Set<string>();

  // 1. Scheduled follow-ups due now or overdue
  for (const lead of leads) {
    if (lead.stage === 'dead' || lead.stage === 'appt') continue;
    if (lead.nextFollowUpAt && Date.parse(lead.nextFollowUpAt) <= now) {
      queue.push({
        lead,
        priorityLabel: 'Priority 1 · Scheduled Follow-Up Due',
        instruction: STAGE_MAP[lead.stage].nextAction,
      });
      seen.add(lead.id);
    }
  }

  // 2. Follow-up / Info sent > 2 days without explicit schedule
  for (const lead of leads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'follow' || lead.stage === 'info') {
      const overdue = !lead.lastContact || now - Date.parse(lead.lastContact) > TWO_DAYS_MS;
      if (overdue) {
        queue.push({
          lead,
          priorityLabel: 'Priority 2 · Follow Up Due',
          instruction: STAGE_MAP[lead.stage].nextAction,
        });
        seen.add(lead.id);
      }
    }
  }

  // 3. PIC reached or Gatekeeper callback
  for (const lead of leads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'pic' || lead.stage === 'gate') {
      queue.push({
        lead,
        priorityLabel: `Priority 3 · ${STAGE_MAP[lead.stage].label}`,
        instruction: STAGE_MAP[lead.stage].nextAction,
      });
      seen.add(lead.id);
    }
  }

  // 4. Cold leads with phone ready to dial
  for (const lead of leads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'cold' && lead.phone.trim()) {
      queue.push({
        lead,
        priorityLabel: 'Priority 4 · Ready to Cold Call',
        instruction: 'Open cockpit, read Gatekeeper script, and dial now.',
      });
      seen.add(lead.id);
    }
  }

  // 5. Cold leads needing phone enrichment via Google Maps
  for (const lead of leads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'cold' && !lead.phone.trim()) {
      queue.push({
        lead,
        priorityLabel: 'Priority 5 · Quick Enrich (10 sec)',
        instruction: 'Click Google Maps to grab phone/WhatsApp, paste into drawer, then call.',
      });
      seen.add(lead.id);
    }
  }

  return queue;
}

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

  const focusQueue = buildFocusQueue(leads);
  const currentFocus =
    focusQueue.length > 0 ? (focusQueue[handlers.focusIndex % focusQueue.length] ?? null) : null;

  const stageCounts = PIPELINE_STAGES.map((stage) => ({
    stage,
    count: leads.filter((l) => l.stage === stage.key).length,
  }));
  const maxCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const advisorMissing = !settings.advisorName.trim() || !settings.advisorPhone.trim();

  container.innerHTML = `
    ${renderFocusHero(currentFocus, focusQueue.length, handlers.focusIndex)}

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
        <div class="kpi-sub">in local Dexie DB</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Action Queue</div>
        <div class="kpi-value" style="color: var(--warm);">${esc(focusQueue.length)}</div>
        <div class="kpi-sub">${esc(dueLeads.length)} follow-ups due</div>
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
          <h2 class="panel-title">Up Next Queue</h2>
          <span class="muted">${esc(focusQueue.length)} ready</span>
        </div>
        <div>
          ${
            focusQueue.length === 0
              ? `<div class="empty-state">
                  <p><strong>Your queue is clear.</strong></p>
                  <p class="muted" style="margin:6px 0 14px;">Run a quick map search to pull fresh Malaysian prospects.</p>
                  <button class="btn btn-primary btn-sm" id="dash-auto-find-empty">Auto-Find High-Prob Leads</button>
                </div>`
              : focusQueue
                  .slice(0, 8)
                  .map(({ lead, priorityLabel, instruction }) => {
                    const cat = CATEGORY_MAP[lead.category];
                    return `
                      <div class="attn-row" data-dash-lead="${escAttr(lead.id)}">
                        <div>
                          <div class="attn-name">${esc(lead.businessName)}</div>
                          <div class="attn-meta">${esc(cat.name)} · ${esc(lead.area || 'Malaysia')} · ${esc(priorityLabel)}</div>
                        </div>
                        <div class="attn-action">${esc(instruction)}</div>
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

  container.querySelector('#focus-skip-btn')?.addEventListener('click', handlers.onSkipFocus);
  container.querySelector('#dash-auto-find')?.addEventListener('click', handlers.onAutoFind);
  container.querySelector('#dash-auto-find-empty')?.addEventListener('click', handlers.onAutoFind);
}

function renderFocusHero(
  task: FocusTask | null,
  totalInQueue: number,
  focusIndex: number,
): string {
  if (!task) {
    return `
      <section class="focus-hero">
        <div class="focus-eyebrow">Do This Next · Zero-Decision Mode</div>
        <div class="focus-main">
          <div>
            <div class="focus-title">Pull your next batch of high-probability Malaysian leads</div>
            <div class="muted">We will pick top-scoring Takaful categories around Kuala Lumpur so you can start calling in 1 click.</div>
          </div>
          <button class="btn btn-primary" id="dash-auto-find">${iconSvg('find', 16)} Auto-Find Leads</button>
        </div>
      </section>
    `;
  }

  const { lead, priorityLabel, instruction } = task;
  const cat = CATEGORY_MAP[lead.category];
  const norm = normalizeMyPhone(lead.phone);
  const waUrl = buildWhatsAppUrl(lead.phone);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.businessName} ${lead.area || 'Malaysia'}`.trim())}`;
  const pos = (focusIndex % totalInQueue) + 1;

  return `
    <section class="focus-hero">
      <div class="focus-eyebrow">Do This Next (${esc(pos)} of ${esc(totalInQueue)}) · ${esc(priorityLabel)}</div>
      <div class="focus-main">
        <div>
          <div class="focus-title">${esc(lead.businessName)}</div>
          <div class="muted">${esc(cat.name)} · ${esc(lead.area || 'Malaysia')} - ${esc(instruction)}</div>
        </div>
        <div class="row-actions">
          <button class="btn btn-primary btn-sm" data-dash-lead="${escAttr(lead.id)}">Open Cockpit</button>
          ${
            norm.telHref
              ? `<a class="btn btn-secondary btn-sm" href="${escAttr(safeUrl(norm.telHref))}">${iconSvg('phone', 14)} Call</a>`
              : ''
          }
          ${
            waUrl
              ? `<a class="btn btn-success btn-sm" href="${escAttr(safeUrl(waUrl))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 14)} WhatsApp</a>`
              : ''
          }
          <a class="btn btn-secondary btn-sm" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 14)} Google Maps</a>
          ${
            totalInQueue > 1
              ? `<button class="btn btn-secondary btn-sm" id="focus-skip-btn">Skip -></button>`
              : ''
          }
          <button class="btn btn-secondary btn-sm" id="dash-auto-find">${iconSvg('find', 14)} Find More</button>
        </div>
      </div>
    </section>
  `;
}

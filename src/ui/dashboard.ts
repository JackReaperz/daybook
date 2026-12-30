import { CATEGORY_MAP, PIPELINE_STAGES, STAGE_MAP } from '../data';
import { esc, escAttr, safeUrl } from '../html-utils';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import {
  buildDailyActivitySeries,
  computeActivityMetrics,
  formatWhatsAppScorecard,
} from '../services/reports';
import type { AdvisorSettings, Lead } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';
import { startGuidedTour } from './tour';

export interface DashboardHandlers {
  focusIndex: number;
  onSkipFocus: () => void;
  onSelectLead: (leadId: string) => void;
  onNavigate: (page: 'find' | 'pipeline' | 'momentum' | 'settings') => void;
  onAutoFind: () => void;
  onStartSprint: () => void;
  onOpenRoute: () => void;
  onOpenTriage: () => void;
  onExportBackup: () => Promise<void>;
}

const TWO_DAYS_MS = 2 * 86_400_000;
const SEVEN_DAYS_MS = 7 * 86_400_000;

interface FocusTask {
  lead: Lead;
  priorityLabel: string;
  instruction: string;
}

function buildFocusQueue(leads: Lead[]): FocusTask[] {
  const now = Date.now();
  const queue: FocusTask[] = [];
  const seen = new Set<string>();
  const activeLeads = leads.filter((l) => !l.doNotCall);

  for (const lead of activeLeads) {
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

  for (const lead of activeLeads) {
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

  for (const lead of activeLeads) {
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

  for (const lead of activeLeads) {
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

  for (const lead of activeLeads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'cold' && !lead.phone.trim()) {
      queue.push({
        lead,
        priorityLabel: 'Priority 5 · Quick Enrich (10 sec)',
        instruction: 'Click Google Maps, copy listing, then Paste & Enrich in drawer.',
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
  const metrics = computeActivityMetrics(leads);
  const focusQueue = buildFocusQueue(leads);
  const currentFocus =
    focusQueue.length > 0 ? (focusQueue[handlers.focusIndex % focusQueue.length] ?? null) : null;

  const stageCounts = PIPELINE_STAGES.map((stage) => ({
    stage,
    count: leads.filter((l) => l.stage === stage.key).length,
  }));
  const maxCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const advisorMissing = !settings.advisorName.trim() || !settings.advisorPhone.trim();
  const backupOverdue =
    leads.length >= 10 &&
    (!settings.lastBackupAt || Date.now() - Date.parse(settings.lastBackupAt) > SEVEN_DAYS_MS);
  const dailyPct = Math.min(
    100,
    Math.round((metrics.callsToday / Math.max(1, settings.dailyCallGoal)) * 100),
  );
  const last7 = buildDailyActivitySeries(leads, 7, settings.dailyCallGoal);

  container.innerHTML = `
    ${renderFocusHero(currentFocus, focusQueue.length, handlers.focusIndex)}

    ${
      leads.length === 0
        ? `<section class="panel" style="margin-bottom:14px;">
            <div class="panel-head"><h2 class="panel-title">First Win in 2 Minutes</h2></div>
            <div class="panel-body" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
              <div style="padding:10px; border:1px solid var(--border); border-radius:8px;">
                <div style="font-weight:700; font-size:13px;">1. Set Your Profile</div>
                <div class="muted" style="font-size:12px; margin:4px 0 8px;">Auto-fills your name &amp; number in every script.</div>
                <button class="btn btn-secondary btn-xs" data-dash-nav="settings">${advisorMissing ? 'Set Up Now' : 'Done'}</button>
              </div>
              <div style="padding:10px; border:1px solid var(--border); border-radius:8px;">
                <div style="font-weight:700; font-size:13px;">2. Pull 15 Local Leads</div>
                <div class="muted" style="font-size:12px; margin:4px 0 8px;">1 click pulls clinics or SMEs around KL.</div>
                <button class="btn btn-primary btn-xs" id="dash-onboard-find">Auto-Find Leads</button>
              </div>
              <div style="padding:10px; border:1px solid var(--border); border-radius:8px;">
                <div style="font-weight:700; font-size:13px;">3. Grab Phones &amp; Dial</div>
                <div class="muted" style="font-size:12px; margin:4px 0 8px;">Use Find Missing Phones, then start 10-Call Sprint.</div>
                <button class="btn btn-secondary btn-xs" id="dash-onboard-phones">Find Missing Phones</button>
              </div>
            </div>
          </section>`
        : ''
    }

    ${
      advisorMissing
        ? `<div class="panel" style="margin-bottom:14px; border-color: var(--warm);">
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

    ${
      backupOverdue
        ? `<div class="panel" style="margin-bottom:14px;">
            <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
              <div>
                <strong>Backup Reminder</strong>
                <div class="muted">You have ${esc(leads.length)} local leads without a recent JSON backup.</div>
              </div>
              <button class="btn btn-secondary btn-sm" id="dash-backup-now">${iconSvg('download', 14)} Export JSON Backup</button>
            </div>
          </div>`
        : ''
    }

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Today's Calls</div>
        <div class="kpi-value" style="color: var(--accent);">${esc(metrics.callsToday)} / ${esc(settings.dailyCallGoal)}</div>
        <div class="progress-track" style="margin-top:8px;">
          <div class="progress-fill" style="width:${dailyPct}%;"></div>
        </div>
        <div style="margin-top:8px;">
          <button type="button" class="week-strip" id="dash-week-strip" title="Click to open Momentum & 84-day proof-of-work heatmap">
            ${last7
              .map(
                (d) => `
                <span class="week-dot">
                  <span class="week-dot-circle ${d.count > 0 ? 'done' : ''} ${d.isSunday ? 'sun' : ''}"></span>
                  <span>${esc(d.dayShort)}</span>
                </span>
              `,
              )
              .join('')}
          </button>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Action Queue</div>
        <div class="kpi-value" style="color: var(--warm);">${esc(focusQueue.length)}</div>
        <div class="kpi-sub">${esc(leads.length)} total leads stored</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">7-Day Activity</div>
        <div class="kpi-value">${esc(metrics.callsThisWeek)}</div>
        <div class="kpi-sub">${esc(metrics.picsReachedWeek)} PICs · ${esc(metrics.infoSentWeek)} WA sent</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Appointments</div>
        <div class="kpi-value" style="color: var(--success);">${esc(metrics.totalAppts)} / ${esc(settings.weeklyGoal)}</div>
        <div class="kpi-sub">
          <button type="button" class="btn btn-secondary btn-xs" id="dash-copy-scorecard" style="margin-top:4px;">
            ${iconSvg('copy', 12)} Copy WA Scorecard
          </button>
        </div>
      </div>
    </div>

    <div class="dash-grid">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Pipeline Stages</h2>
          <div class="row-actions">
            <button class="btn btn-secondary btn-xs" id="dash-tour-btn">${iconSvg('help', 12)} 30s Tour</button>
            <button class="btn btn-secondary btn-xs" data-dash-nav="pipeline">View All</button>
          </div>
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
          <div class="row-actions">
            <button class="btn btn-secondary btn-xs" id="dash-open-route">${iconSvg('find', 12)} Today's Route</button>
            <button class="btn btn-secondary btn-xs" id="dash-open-triage">${iconSvg('copy', 12)} Find Missing Phones</button>
            <button class="btn btn-primary btn-xs" id="dash-start-sprint">${iconSvg('phone', 12)} 10-Call Sprint</button>
          </div>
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
      const target = el.dataset.dashNav as 'find' | 'pipeline' | 'momentum' | 'settings' | undefined;
      if (target) handlers.onNavigate(target);
    });
  });

  container.querySelector('#dash-week-strip')?.addEventListener('click', () => {
    handlers.onNavigate('momentum');
  });
  container.querySelector('#dash-tour-btn')?.addEventListener('click', () => {
    startGuidedTour();
  });

  container.querySelector('#focus-skip-btn')?.addEventListener('click', handlers.onSkipFocus);
  container.querySelector('#dash-auto-find')?.addEventListener('click', handlers.onAutoFind);
  container.querySelector('#dash-auto-find-empty')?.addEventListener('click', handlers.onAutoFind);
  container.querySelector('#dash-onboard-find')?.addEventListener('click', handlers.onAutoFind);
  container.querySelector('#dash-onboard-phones')?.addEventListener('click', handlers.onOpenTriage);
  container.querySelector('#dash-start-sprint')?.addEventListener('click', handlers.onStartSprint);
  container.querySelector('#hero-start-sprint')?.addEventListener('click', handlers.onStartSprint);
  container.querySelector('#dash-open-route')?.addEventListener('click', handlers.onOpenRoute);
  container.querySelector('#hero-open-route')?.addEventListener('click', handlers.onOpenRoute);
  container.querySelector('#dash-open-triage')?.addEventListener('click', handlers.onOpenTriage);
  container.querySelector('#dash-backup-now')?.addEventListener('click', () => {
    void handlers.onExportBackup();
  });

  container.querySelector('#dash-copy-scorecard')?.addEventListener('click', () => {
    const report = formatWhatsAppScorecard(leads, settings);
    navigator.clipboard?.writeText(report).then(
      () => showToast('WhatsApp Activity Scorecard copied'),
      () => showToast('Copy failed - copy manually'),
    );
  });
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
            <div class="muted">We will pick your highest-scoring unworked Takaful category and search OpenStreetMap in 1 click.</div>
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
          <button class="btn btn-secondary btn-sm" id="hero-start-sprint">${iconSvg('phone', 14)} 10-Call Sprint</button>
          ${
            norm.telHref
              ? `<a class="btn btn-secondary btn-sm" href="${escAttr(safeUrl(norm.telHref))}">${iconSvg('phone', 14)} Call</a>`
              : ''
          }
          ${
            norm.isMobile && waUrl
              ? `<a class="btn btn-success btn-sm" href="${escAttr(safeUrl(waUrl))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 14)} WhatsApp</a>`
              : ''
          }
          <button class="btn btn-secondary btn-sm" id="hero-open-route">${iconSvg('find', 14)} Route</button>
          <a class="btn btn-secondary btn-sm" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 14)} Maps</a>
          ${
            totalInQueue > 1
              ? `<button class="btn btn-secondary btn-sm" id="focus-skip-btn">Skip -></button>`
              : ''
          }
          <button class="btn btn-secondary btn-sm" id="dash-auto-find">${iconSvg('find', 14)} Auto-Find</button>
        </div>
      </div>
    </section>
  `;
}

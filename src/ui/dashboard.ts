import { CATEGORY_MAP, DEFAULT_TEMPLATES, PIPELINE_STAGES, STAGE_MAP, renderScriptTemplate } from '../data';
import { getDefaultTone, getPlaybookScripts } from '../data/playbooks';
import { esc, escAttr, safeUrl } from '../html-utils';
import type { NewLeadInput } from '../services/leads';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import {
  buildDailyActivitySeries,
  computeActivityMetrics,
  formatWhatsAppScorecard,
} from '../services/reports';
import { parseSmartPaste } from '../services/smart-paste';
import type { AdvisorSettings, Lead, ScriptTemplate } from '../types';
import { iconSvg } from './icons';
import type { PageKey } from './shell';
import { showToast } from './toast';
import { startGuidedTour } from './tour';

export interface DashboardHandlers {
  focusIndex: number;
  onSkipFocus: () => void;
  onSelectLead: (leadId: string) => void;
  onNavigate: (page: PageKey) => void;
  onOpenMomentum: () => void;
  onOpenCapture: () => void;
  onAutoFind: () => void;
  onStartSprint: () => void;
  onOpenRoute: () => void;
  onOpenTriage: () => void;
  onQuickAddLead: (input: NewLeadInput) => Promise<void>;
  onExportBackup: () => Promise<void>;
}

const TWO_DAYS_MS = 2 * 86_400_000;
const SEVEN_DAYS_MS = 7 * 86_400_000;
let quickCaptureMode: 'warm' | 'paste' = 'warm';

interface FocusTask {
  lead: Lead;
  priorityLabel: string;
  instruction: string;
}

function getGreeting(name: string): string {
  const hr = new Date().getHours();
  const salutation = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const cleanName = name.trim().split(' ')[0];
  return cleanName ? `${salutation}, ${cleanName}` : salutation;
}

function buildFocusQueue(leads: Lead[]): FocusTask[] {
  const now = Date.now();
  const queue: FocusTask[] = [];
  const seen = new Set<string>();
  const activeLeads = leads.filter((l) => !l.doNotCall);

  for (const lead of activeLeads) {
    if (lead.stage === 'dead' || lead.stage === 'appt' || lead.stage === 'client') continue;
    if (lead.nextFollowUpAt && Date.parse(lead.nextFollowUpAt) <= now) {
      queue.push({
        lead,
        priorityLabel: 'Scheduled Follow-Up Due',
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
          priorityLabel: 'Follow Up Due',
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
        priorityLabel: STAGE_MAP[lead.stage].label,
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
        priorityLabel: 'Ready to Cold Call',
        instruction: 'Read opening line below and dial now.',
      });
      seen.add(lead.id);
    }
  }

  for (const lead of activeLeads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'cold' && !lead.phone.trim()) {
      queue.push({
        lead,
        priorityLabel: 'Quick Enrich (10 sec)',
        instruction: 'Open Maps, copy listing, then Paste & Enrich in cockpit.',
      });
      seen.add(lead.id);
    }
  }

  return queue;
}

function buildLiveOpener(
  lead: Lead,
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
): string {
  const tmpl =
    templates.find((t) => t.key === lead.category) ??
    templates.find((t) => t.key === 'general') ??
    DEFAULT_TEMPLATES[0]!;
  const tone = getDefaultTone(lead.category);
  const scripts = getPlaybookScripts(tone, tmpl, true, lead.category);
  const raw = lead.stage === 'cold' || lead.stage === 'gate' ? scripts.gatekeeper : scripts.pic;
  return renderScriptTemplate(raw, lead, settings);
}

export function renderDashboard(
  container: HTMLElement,
  leads: Lead[],
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
  handlers: DashboardHandlers,
): void {
  const metrics = computeActivityMetrics(leads);
  const focusQueue = buildFocusQueue(leads);
  const activeIdx = focusQueue.length > 0 ? handlers.focusIndex % focusQueue.length : 0;
  const currentFocus = focusQueue[activeIdx] ?? null;
  const peekQueue = focusQueue
    .filter((_, idx) => idx !== activeIdx)
    .slice(0, 3);

  const stageCounts = PIPELINE_STAGES.filter((s) => s.key !== 'dead').map((stage) => ({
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
    <div class="v4-canvas-inner">
      <header class="today-header">
        <div>
          <h1 class="today-greeting">${esc(getGreeting(settings.advisorName))}</h1>
          <div class="today-subline">
            <span class="mono">${esc(focusQueue.length)} in queue</span>
            <span>·</span>
            <span class="mono">${esc(metrics.callsToday)}/${esc(settings.dailyCallGoal)} calls today</span>
            <span>·</span>
            <span class="mono">${esc(metrics.totalAppts)}/${esc(settings.weeklyGoal)} appts this week</span>
          </div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="dash-open-route">${iconSvg('find', 14)} Today's Route</button>
          <button type="button" class="btn btn-secondary btn-sm" id="dash-open-triage">${iconSvg('copy', 14)} Missing Phones</button>
          <button type="button" class="btn btn-primary btn-sm" id="dash-start-sprint">${iconSvg('phone', 14)} Start 10-Call Sprint</button>
        </div>
      </header>

      ${
        advisorMissing
          ? `<div class="panel" style="margin-bottom:16px; border-left:4px solid var(--brass);">
              <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:12px 18px;">
                <div>
                  <strong>Set your Advisor Profile</strong>
                  <span class="muted"> - Add your name and phone in Settings to auto-fill all scripts.</span>
                </div>
                <button class="btn btn-primary btn-xs" data-dash-nav="settings">Open Settings</button>
              </div>
            </div>`
          : ''
      }

      ${
        backupOverdue
          ? `<div class="panel" style="margin-bottom:16px;">
              <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:10px 18px;">
                <div>
                  <strong>Backup Reminder:</strong>
                  <span class="muted"> ${esc(leads.length)} local leads without a recent JSON backup.</span>
                </div>
                <button class="btn btn-secondary btn-xs" id="dash-backup-now">${iconSvg('download', 13)} Export JSON</button>
              </div>
            </div>`
          : ''
      }

      <div class="today-stage">
        <div class="dossier-stack">
          ${renderDossierCard(currentFocus, focusQueue.length, activeIdx, templates, settings)}

          ${
            peekQueue.length > 0
              ? `<div>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span class="dossier-kicker" style="color:var(--text-muted);">Up Next In Queue</span>
                    <button type="button" class="btn btn-secondary btn-xs" data-dash-nav="pipeline">View All ${esc(leads.length)}</button>
                  </div>
                  <div class="dossier-peek-list">
                    ${peekQueue
                      .map(({ lead, priorityLabel }) => {
                        const cat = CATEGORY_MAP[lead.category];
                        return `
                          <button type="button" class="dossier-peek-item" data-dash-lead="${escAttr(lead.id)}">
                            <div style="font-weight:700; font-size:13.5px; color:var(--text); margin-bottom:2px;">${esc(lead.businessName)}</div>
                            <div class="muted" style="font-size:12px;">${esc(cat.name)} · ${esc(lead.area || 'Malaysia')}</div>
                            <div style="margin-top:6px; font-family:var(--font-mono); font-size:10.5px; color:var(--brass);">${esc(priorityLabel)}</div>
                          </button>
                        `;
                      })
                      .join('')}
                  </div>
                </div>`
              : ''
          }
        </div>

        <div class="today-side-col">
          <section class="rhythm-card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div>
                <div class="dossier-kicker" style="color:var(--text-muted);">Daily Rhythm</div>
                <div class="serif-title" style="font-size:20px; margin-top:2px;">Momentum &amp; Funnel</div>
              </div>
              <button type="button" class="btn btn-secondary btn-xs" id="dash-tour-btn">${iconSvg('help', 12)} 30s Tour</button>
            </div>

            <div class="progress-track">
              <div class="progress-fill" style="width:${dailyPct}%;"></div>
            </div>

            <button type="button" class="week-strip" id="dash-week-strip" title="Open Studio > Momentum for your 84-day heatmap">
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

            <div class="rhythm-nums">
              <div class="rhythm-stat">
                <strong>${esc(metrics.callsThisWeek)}</strong>
                <span>7-Day Calls</span>
              </div>
              <div class="rhythm-stat">
                <strong>${esc(metrics.picsReachedWeek)}</strong>
                <span>PICs Reached</span>
              </div>
              <div class="rhythm-stat">
                <strong style="color:var(--success);">${esc(metrics.totalAppts)}/${esc(settings.weeklyGoal)}</strong>
                <span>Appointments</span>
              </div>
            </div>

            <div style="display:flex; flex-direction:column; gap:6px; padding-top:6px; border-top:1px solid var(--border);">
              ${stageCounts
                .map(
                  ({ stage, count }) => `
                  <div class="stage-bar-row" style="margin:0;">
                    <div class="stage-bar-label" style="width:94px; font-size:12px;">
                      <span class="dot" style="background:${escAttr(stage.color)}"></span>
                      <span>${esc(stage.shortLabel)}</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${Math.round((count / maxCount) * 100)}%; background:${escAttr(stage.color)};"></div>
                    </div>
                    <div class="stage-bar-count mono">${esc(count)}</div>
                  </div>
                `,
                )
                .join('')}
            </div>

            <div class="row-actions">
              <button type="button" class="btn btn-secondary btn-xs" id="dash-copy-scorecard">${iconSvg('copy', 12)} Copy WA Scorecard</button>
              <button type="button" class="btn btn-secondary btn-xs" id="dash-open-mom">Open Momentum -></button>
            </div>
          </section>

          <section class="rhythm-card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div>
                <div class="dossier-kicker" style="color:var(--text-muted);">Quick Drop</div>
                <div class="serif-title" style="font-size:18px; margin-top:1px;">Capture in 3 Seconds</div>
              </div>
              <div class="mode-switch">
                <button type="button" class="mode-switch-btn ${quickCaptureMode === 'warm' ? 'active' : ''}" data-qc-mode="warm">Warm</button>
                <button type="button" class="mode-switch-btn ${quickCaptureMode === 'paste' ? 'active' : ''}" data-qc-mode="paste">Paste</button>
              </div>
            </div>
            ${
              quickCaptureMode === 'warm'
                ? `<form id="dash-qc-warm" style="display:flex; flex-direction:column; gap:8px;">
                    <input class="input" id="qc-name" required placeholder="Friend, referral, or business name *" />
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                      <input class="input" id="qc-phone" placeholder="Phone (optional)" />
                      <input class="input" id="qc-area" placeholder="Area (e.g. Subang)" />
                    </div>
                    <input class="input" id="qc-ref" placeholder="Referred by or life event (optional)" />
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
                      <button type="button" class="btn btn-secondary btn-xs" id="dash-open-capture">Full Workbench -></button>
                      <button type="submit" class="btn btn-primary btn-xs">${iconSvg('plus', 13)} Save Lead</button>
                    </div>
                  </form>`
                : `<form id="dash-qc-paste" style="display:flex; flex-direction:column; gap:8px;">
                    <textarea class="textarea" id="qc-paste-raw" style="min-height:92px;" placeholder="Paste Google Maps highlight, WhatsApp number, or web contact block..."></textarea>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
                      <button type="button" class="btn btn-secondary btn-xs" id="dash-open-capture">CSV / Full Paste -></button>
                      <button type="submit" class="btn btn-primary btn-xs">${iconSvg('plus', 13)} Extract &amp; Save</button>
                    </div>
                  </form>`
            }
          </section>
        </div>
      </div>
    </div>
  `;

  bindDashboardEvents(container, leads, templates, settings, handlers);
}

function renderDossierCard(
  task: FocusTask | null,
  totalInQueue: number,
  activeIdx: number,
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
): string {
  if (!task) {
    return `
      <section class="dossier-card">
        <div class="dossier-kicker">Zero-Decision Stage · Queue Clear</div>
        <div class="dossier-lead-name">Ready to scout your next Malaysian territory</div>
        <p class="muted" style="max-width:56ch;">
          Hit Auto-Find to sweep your highest-probability Takaful category on the full-screen map, or drop a warm contact in Quick Drop on the right.
        </p>
        <div class="row-actions">
          <button class="btn btn-primary btn-sm" id="dash-auto-find">${iconSvg('find', 15)} Auto-Find Leads</button>
          <button class="btn btn-secondary btn-sm" data-dash-nav="scout">Open Scout Map</button>
        </div>
      </section>
    `;
  }

  const { lead, priorityLabel, instruction } = task;
  const cat = CATEGORY_MAP[lead.category];
  const norm = normalizeMyPhone(lead.phone);
  const waUrl = buildWhatsAppUrl(lead.phone);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.businessName} ${lead.area || 'Malaysia'}`.trim())}`;
  const liveOpener = buildLiveOpener(lead, templates, settings);

  return `
    <section class="dossier-card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="dossier-kicker">Dossier ${esc(activeIdx + 1)} of ${esc(totalInQueue)} · ${esc(priorityLabel)}</span>
        ${totalInQueue > 1 ? `<button class="btn btn-secondary btn-xs" id="focus-skip-btn">Next Dossier -></button>` : ''}
      </div>

      <div>
        <div class="dossier-lead-name">${esc(lead.businessName)}</div>
        <div class="muted" style="margin-top:4px; font-size:13.5px;">
          ${esc(cat.name)} · ${esc(lead.area || 'Malaysia')} · ${esc(instruction)}
        </div>
      </div>

      <div class="dossier-script-sheet">
        <div class="dossier-kicker" style="color:var(--accent); margin-bottom:4px;">Live Opening Line</div>
        <div>"${esc(liveOpener)}"</div>
      </div>

      ${
        lead.notes
          ? `<div class="muted" style="font-size:12.5px;"><strong>Last note:</strong> ${esc(lead.notes.slice(0, 140))}</div>`
          : ''
      }

      <div class="row-actions" style="padding-top:4px;">
        <button class="btn btn-primary btn-sm" data-dash-lead="${escAttr(lead.id)}">Open Cockpit</button>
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
        <a class="btn btn-secondary btn-sm" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 14)} Maps</a>
        <button class="btn btn-secondary btn-sm" id="dash-auto-find">${iconSvg('find', 14)} Auto-Find</button>
      </div>
    </section>
  `;
}

function bindDashboardEvents(
  container: HTMLElement,
  leads: Lead[],
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
  handlers: DashboardHandlers,
): void {
  container.querySelectorAll<HTMLElement>('[data-dash-lead]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.dashLead;
      if (id) handlers.onSelectLead(id);
    });
  });

  container.querySelectorAll<HTMLElement>('[data-dash-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.dataset.dashNav as PageKey | undefined;
      if (target) handlers.onNavigate(target);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-qc-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.qcMode as 'warm' | 'paste' | undefined;
      if (mode && mode !== quickCaptureMode) {
        quickCaptureMode = mode;
        renderDashboard(container, leads, templates, settings, handlers);
      }
    });
  });

  container.querySelector<HTMLFormElement>('#dash-qc-warm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = container.querySelector<HTMLInputElement>('#qc-name')?.value.trim() ?? '';
    if (!name) return;
    const phone = container.querySelector<HTMLInputElement>('#qc-phone')?.value.trim() ?? '';
    const area = container.querySelector<HTMLInputElement>('#qc-area')?.value.trim() ?? '';
    const ref = container.querySelector<HTMLInputElement>('#qc-ref')?.value.trim() ?? '';
    await handlers.onQuickAddLead({
      businessName: name,
      picName: name,
      phone,
      area,
      referredBy: ref,
      category: 'other',
      source: ref ? 'referral' : 'warm',
      notes: ref ? `Context: ${ref}` : '',
    });
  });

  container.querySelector<HTMLFormElement>('#dash-qc-paste')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const raw = container.querySelector<HTMLTextAreaElement>('#qc-paste-raw')?.value.trim() ?? '';
    if (!raw) return;
    const parsed = parseSmartPaste(raw);
    if (!parsed.businessName) {
      showToast('Could not detect a business name - try Full Workbench');
      return;
    }
    await handlers.onQuickAddLead({
      businessName: parsed.businessName,
      phone: parsed.phone,
      email: parsed.email,
      address: parsed.address,
      area: parsed.area,
      category: parsed.category,
      website: parsed.website,
      source: 'smart-paste',
    });
  });

  container.querySelector('#dash-week-strip')?.addEventListener('click', handlers.onOpenMomentum);
  container.querySelector('#dash-open-mom')?.addEventListener('click', handlers.onOpenMomentum);
  container.querySelector('#dash-open-capture')?.addEventListener('click', handlers.onOpenCapture);
  container.querySelector('#dash-tour-btn')?.addEventListener('click', () => startGuidedTour());
  container.querySelector('#focus-skip-btn')?.addEventListener('click', handlers.onSkipFocus);
  container.querySelector('#dash-auto-find')?.addEventListener('click', handlers.onAutoFind);
  container.querySelector('#dash-start-sprint')?.addEventListener('click', handlers.onStartSprint);
  container.querySelector('#dash-open-route')?.addEventListener('click', handlers.onOpenRoute);
  container.querySelector('#dash-open-triage')?.addEventListener('click', handlers.onOpenTriage);
  container.querySelector('#dash-backup-now')?.addEventListener('click', () => void handlers.onExportBackup());

  container.querySelector('#dash-copy-scorecard')?.addEventListener('click', () => {
    const report = formatWhatsAppScorecard(leads, settings);
    navigator.clipboard?.writeText(report).then(
      () => showToast('WhatsApp Activity Scorecard copied'),
      () => showToast('Copy failed - copy manually'),
    );
  });
}

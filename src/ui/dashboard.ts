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
import type { PageKey } from './shell';
import { iconSvg } from './icons';
import { showToast } from './toast';
import { startGuidedTour } from './tour';

export interface DashboardHandlers {
  focusIndex: number;
  onSkipFocus: () => void;
  onSelectLead: (leadId: string) => void;
  onNavigate: (page: PageKey) => void;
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
        priorityLabel: 'Priority 5 · Quick Enrich (10 sec)',
        instruction: 'Click Maps, copy listing, then Paste & Enrich in cockpit.',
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
  const currentFocus =
    focusQueue.length > 0 ? (focusQueue[handlers.focusIndex % focusQueue.length] ?? null) : null;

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
    ${
      advisorMissing
        ? `<div class="panel" style="margin-bottom:14px; border-left:3px solid var(--warm);">
            <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:12px 16px;">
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
        ? `<div class="panel" style="margin-bottom:14px;">
            <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:10px 16px;">
              <div>
                <strong>Backup Reminder:</strong>
                <span class="muted"> ${esc(leads.length)} local leads without a recent JSON backup.</span>
              </div>
              <button class="btn btn-secondary btn-xs" id="dash-backup-now">${iconSvg('download', 13)} Export JSON</button>
            </div>
          </div>`
        : ''
    }

    <div class="bento-grid">
      ${renderFocusBentoCard(currentFocus, focusQueue.length, handlers.focusIndex, templates, settings)}

      <section class="bento-card bento-span-5">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div>
            <div class="kpi-label" style="margin:0;">Today's Pulse</div>
            <div style="font-size:24px; font-weight:700; color:var(--accent); line-height:1.2; margin-top:2px;">
              ${esc(metrics.callsToday)} <span style="font-size:14px; color:var(--text-muted); font-weight:500;">/ ${esc(settings.dailyCallGoal)} calls</span>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="dash-start-sprint">
            ${iconSvg('phone', 14)} 10-Call Sprint
          </button>
        </div>

        <div class="progress-track">
          <div class="progress-fill" style="width:${dailyPct}%;"></div>
        </div>

        <button type="button" class="week-strip" id="dash-week-strip" title="Open Momentum & 84-day proof-of-work heatmap">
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

        <div class="bento-pulse-grid">
          <div class="bento-mini-stat">
            <strong>${esc(metrics.callsThisWeek)}</strong>
            <span>7-Day Calls</span>
          </div>
          <div class="bento-mini-stat">
            <strong>${esc(metrics.picsReachedWeek)}</strong>
            <span>PICs Reached</span>
          </div>
          <div class="bento-mini-stat">
            <strong style="color:var(--success);">${esc(metrics.totalAppts)}/${esc(settings.weeklyGoal)}</strong>
            <span>Appointments</span>
          </div>
        </div>

        <div class="row-actions" style="margin-top:auto;">
          <button type="button" class="btn btn-secondary btn-xs" id="dash-open-route">${iconSvg('find', 12)} Today's Route</button>
          <button type="button" class="btn btn-secondary btn-xs" id="dash-copy-scorecard">${iconSvg('copy', 12)} Copy Scorecard</button>
          <button type="button" class="btn btn-secondary btn-xs" id="dash-tour-btn">${iconSvg('help', 12)} 30s Tour</button>
        </div>
      </section>

      <section class="bento-card bento-span-4">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <h2 class="panel-title">Hot &amp; Due Today (${esc(focusQueue.length)})</h2>
          <button class="btn btn-secondary btn-xs" id="dash-open-triage">${iconSvg('copy', 12)} Missing Phones</button>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px; flex:1;">
          ${
            focusQueue.length === 0
              ? `<div class="empty-state" style="padding:20px 8px;">
                  <p class="muted" style="margin-bottom:10px;">Queue is clear. Sweep a Malaysian area to load fresh leads.</p>
                  <button class="btn btn-primary btn-xs" id="dash-auto-find-empty">Auto-Find Leads</button>
                </div>`
              : focusQueue
                  .slice(0, 5)
                  .map(({ lead, priorityLabel }) => {
                    const cat = CATEGORY_MAP[lead.category];
                    return `
                      <div class="attn-row" data-dash-lead="${escAttr(lead.id)}" style="padding:8px 10px; border:1px solid var(--border); border-radius:var(--radius-sm);">
                        <div style="min-width:0;">
                          <div class="attn-name" style="font-size:13px;">${esc(lead.businessName)}</div>
                          <div class="attn-meta">${esc(cat.name)} · ${esc(lead.area || 'Malaysia')}</div>
                        </div>
                        <span class="badge" style="font-size:10.5px;">${esc(priorityLabel.split('·')[1]?.trim() || STAGE_MAP[lead.stage].shortLabel)}</span>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      </section>

      <section class="bento-card bento-span-4">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <h2 class="panel-title">Pipeline Funnel</h2>
          <button class="btn btn-secondary btn-xs" data-dash-nav="pipeline">Open Pipeline</button>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px; flex:1; justify-content:center;">
          ${stageCounts
            .map(
              ({ stage, count }) => `
              <div class="stage-bar-row" style="margin:0;">
                <div class="stage-bar-label" style="width:105px;">
                  <span class="dot" style="background:${escAttr(stage.color)}"></span>
                  <span>${esc(stage.shortLabel)}</span>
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

      <section class="bento-card bento-span-4">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <h2 class="panel-title">Quick Capture</h2>
          <div class="mode-switch">
            <button type="button" class="mode-switch-btn ${quickCaptureMode === 'warm' ? 'active' : ''}" data-qc-mode="warm">Warm</button>
            <button type="button" class="mode-switch-btn ${quickCaptureMode === 'paste' ? 'active' : ''}" data-qc-mode="paste">Paste</button>
          </div>
        </div>
        ${
          quickCaptureMode === 'warm'
            ? `<form id="dash-qc-warm" style="display:flex; flex-direction:column; gap:8px; flex:1;">
                <input class="input" id="qc-name" required placeholder="Friend, referral, or business name *" />
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                  <input class="input" id="qc-phone" placeholder="Phone (optional)" />
                  <input class="input" id="qc-area" placeholder="Area (e.g. Subang)" />
                </div>
                <input class="input" id="qc-ref" placeholder="Referred by / life event (optional)" />
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto;">
                  <button type="button" class="btn btn-secondary btn-xs" data-dash-nav="capture">Full Capture -></button>
                  <button type="submit" class="btn btn-primary btn-xs">${iconSvg('plus', 13)} Save Lead</button>
                </div>
              </form>`
            : `<form id="dash-qc-paste" style="display:flex; flex-direction:column; gap:8px; flex:1;">
                <textarea class="textarea" id="qc-paste-raw" style="min-height:92px;" placeholder="Paste Google Maps highlight, WhatsApp number, or web contact block..."></textarea>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto;">
                  <button type="button" class="btn btn-secondary btn-xs" data-dash-nav="capture">CSV / Full Paste -></button>
                  <button type="submit" class="btn btn-primary btn-xs">${iconSvg('plus', 13)} Extract &amp; Save</button>
                </div>
              </form>`
        }
      </section>
    </div>
  `;

  bindDashboardEvents(container, leads, templates, settings, handlers);
}

function renderFocusBentoCard(
  task: FocusTask | null,
  totalInQueue: number,
  focusIndex: number,
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
): string {
  if (!task) {
    return `
      <section class="bento-card bento-span-7 bento-focus">
        <div>
          <div class="focus-eyebrow">Focus Now · Zero-Decision Mode</div>
          <div class="focus-title" style="margin-top:4px;">Pull your next batch of Malaysian leads</div>
          <p class="muted" style="margin-top:6px;">
            1 click picks your highest-probability unworked Takaful category and sweeps OpenStreetMap, or use Quick Capture on the right to log warm contacts.
          </p>
        </div>
        <div class="row-actions">
          <button class="btn btn-primary btn-sm" id="dash-auto-find">${iconSvg('find', 15)} Auto-Find Leads</button>
          <button class="btn btn-secondary btn-sm" data-dash-nav="map">Open Territory Map</button>
          <button class="btn btn-secondary btn-sm" data-dash-nav="capture">Open Capture &amp; Import</button>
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
  const liveOpener = buildLiveOpener(lead, templates, settings);

  return `
    <section class="bento-card bento-span-7 bento-focus">
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div class="focus-eyebrow" style="margin:0;">Focus Now (${esc(pos)}/${esc(totalInQueue)}) · ${esc(priorityLabel)}</div>
          ${totalInQueue > 1 ? `<button class="btn btn-secondary btn-xs" id="focus-skip-btn">Next Lead -></button>` : ''}
        </div>
        <div>
          <div class="focus-title">${esc(lead.businessName)}</div>
          <div class="muted">${esc(cat.name)} · ${esc(lead.area || 'Malaysia')} · ${esc(instruction)}</div>
        </div>
        <div class="bento-script-preview">
          <div class="muted" style="font-size:11px; font-weight:700; text-transform:uppercase; margin-bottom:3px;">Live Opener</div>
          <div>"${esc(liveOpener)}"</div>
        </div>
        ${lead.notes ? `<div class="muted" style="font-size:12px;"><strong>Last note:</strong> ${esc(lead.notes.slice(0, 120))}</div>` : ''}
      </div>

      <div class="row-actions">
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
      showToast('Could not detect a business name - try Full Capture');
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

  container.querySelector('#dash-week-strip')?.addEventListener('click', () => handlers.onNavigate('momentum'));
  container.querySelector('#dash-tour-btn')?.addEventListener('click', () => startGuidedTour());
  container.querySelector('#focus-skip-btn')?.addEventListener('click', handlers.onSkipFocus);
  container.querySelector('#dash-auto-find')?.addEventListener('click', handlers.onAutoFind);
  container.querySelector('#dash-auto-find-empty')?.addEventListener('click', handlers.onAutoFind);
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

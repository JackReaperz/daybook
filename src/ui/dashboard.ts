import { CATEGORY_MAP, DEFAULT_TEMPLATES, PIPELINE_STAGES, STAGE_MAP, renderScriptTemplate } from '../data';
import { getPlaybookScripts } from '../data/playbooks';
import { esc, escAttr, safeUrl } from '../html-utils';
import {
  computeRejectionArmor,
  computeWorkdaySnapshot,
  getCoachWhisper,
  getCockpitChips,
  getCockpitMode,
  getGlobalLanguage,
  getLeadIntelGaps,
  getLeadRigState,
  getWorkdayConfig,
  saveWorkdayConfig,
} from '../services/game-feel';
import { getUiCopy } from '../services/i18n';
import { setZenDismissedThisSession } from '../services/zen';
import type { NewLeadInput } from '../services/leads';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import {
  buildDailyActivitySeries,
  computeActivityMetrics,
  formatWhatsAppScorecard,
} from '../services/reports';
import { parseSmartPaste } from '../services/smart-paste';
import type { AdvisorSettings, Lead, LeadStage, ScheduleEvent, ScriptTemplate } from '../types';
import { renderEmbeddedCalendarWidget } from './calendar';
import { renderRookieDashboard } from './dashboard-rookie';
import { iconSvg } from './icons';
import type { PageKey } from './shell';
import { showToast } from './toast';
import { startGuidedTour } from './tour';

export interface DashboardHandlers {
  focusIndex: number;
  sessionCombo: number;
  onSkipFocus: () => void;
  onSelectLead: (leadId: string) => void;
  onNavigate: (page: PageKey) => void;
  onOpenMomentum: () => void;
  onOpenCapture: () => void;
  onOpenPipelineStage: (stage: LeadStage) => void;
  onAutoFind: () => void;
  onStartSprint: () => void;
  onOpenRoute: () => void;
  onOpenTriage: () => void;
  onQuickAddLead: (input: NewLeadInput) => Promise<void>;
  onScheduleLead: (leadId: string, isoDate: string, markAppt: boolean) => Promise<void>;
  onExportBackup: () => Promise<void>;
}

const TWO_DAYS_MS = 2 * 86_400_000;
const SEVEN_DAYS_MS = 7 * 86_400_000;
let quickCaptureMode: 'warm' | 'paste' = 'warm';
let clockTimer: ReturnType<typeof setInterval> | null = null;

interface FocusTask {
  lead: Lead;
  priorityLabel: string;
  instruction: string;
}

export function stopDashboardClock(): void {
  if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
}

function getGreeting(name: string): string {
  const ui = getUiCopy();
  const hr = new Date().getHours();
  const salutation = hr < 12 ? ui.greetMorning : hr < 18 ? ui.greetAfternoon : ui.greetEvening;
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
      queue.push({ lead, priorityLabel: 'Scheduled Follow-Up Due', instruction: STAGE_MAP[lead.stage].nextAction });
      seen.add(lead.id);
    }
  }
  for (const lead of activeLeads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'follow' || lead.stage === 'info') {
      if (!lead.lastContact || now - Date.parse(lead.lastContact) > TWO_DAYS_MS) {
        queue.push({ lead, priorityLabel: 'Follow Up Due', instruction: STAGE_MAP[lead.stage].nextAction });
        seen.add(lead.id);
      }
    }
  }
  for (const lead of activeLeads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'pic' || lead.stage === 'gate') {
      queue.push({ lead, priorityLabel: STAGE_MAP[lead.stage].label, instruction: STAGE_MAP[lead.stage].nextAction });
      seen.add(lead.id);
    }
  }
  for (const lead of activeLeads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'cold' && lead.phone.trim()) {
      queue.push({ lead, priorityLabel: 'Ready to Cold Call', instruction: 'Read opening line below and dial now.' });
      seen.add(lead.id);
    }
  }
  for (const lead of activeLeads) {
    if (seen.has(lead.id)) continue;
    if (lead.stage === 'cold' && !lead.phone.trim()) {
      queue.push({ lead, priorityLabel: 'Quick Enrich (10 sec)', instruction: 'Open Maps, copy listing, then Paste & Enrich.' });
      seen.add(lead.id);
    }
  }
  return queue;
}

function buildLiveOpener(lead: Lead, templates: ScriptTemplate[], settings: AdvisorSettings): string {
  const tmpl =
    templates.find((t) => t.key === lead.category) ??
    templates.find((t) => t.key === 'general') ??
    DEFAULT_TEMPLATES[0]!;
  const tone = getGlobalLanguage();
  const scripts = getPlaybookScripts(tone, tmpl, false, lead.category);
  const raw = lead.stage === 'cold' || lead.stage === 'gate' ? scripts.gatekeeper : scripts.pic;
  return renderScriptTemplate(raw, lead, settings);
}

export function renderDashboard(
  container: HTMLElement,
  leads: Lead[],
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
  handlers: DashboardHandlers,
  customEvents: ScheduleEvent[] = [],
): void {
  stopDashboardClock();
  const metrics = computeActivityMetrics(leads);
  const armor = computeRejectionArmor(leads);
  const chips = getCockpitChips();
  const isRookie = getCockpitMode() === 'rookie';
  const ui = getUiCopy();
  const wdCfg = getWorkdayConfig();
  const wdSnap = computeWorkdaySnapshot(wdCfg);

  const focusQueue = buildFocusQueue(leads);
  const activeIdx = focusQueue.length > 0 ? handlers.focusIndex % focusQueue.length : 0;
  const currentFocus = focusQueue[activeIdx] ?? null;
  const peekQueue = focusQueue.filter((_, idx) => idx !== activeIdx).slice(0, 3);

  const stageCounts = PIPELINE_STAGES.filter((s) => s.key !== 'dead').map((stage) => ({
    stage,
    count: leads.filter((l) => l.stage === stage.key).length,
  }));
  const maxCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const advisorMissing = !settings.advisorName.trim() || !settings.advisorPhone.trim();
  const backupOverdue =
    leads.length >= 10 &&
    (!settings.lastBackupAt || Date.now() - Date.parse(settings.lastBackupAt) > SEVEN_DAYS_MS);
  const dailyPct = Math.min(100, Math.round((metrics.callsToday / Math.max(1, settings.dailyCallGoal)) * 100));
  const last7 = buildDailyActivitySeries(leads, 7, settings.dailyCallGoal);

  if (isRookie) {
    renderRookieDashboard({
      container, greeting: getGreeting(settings.advisorName), advisorMissing,
      dossierHtml: renderDossierCard(currentFocus, focusQueue.length, activeIdx, templates, settings, true),
      callsToday: metrics.callsToday, totalAppts: metrics.totalAppts, leadCount: leads.length,
      dailyPct, settings, onNavigate: handlers.onNavigate, onSkipFocus: handlers.onSkipFocus,
      onAutoFind: handlers.onAutoFind, onSelectLead: handlers.onSelectLead,
    });
    return;
  }

  container.innerHTML = `
    <div class="v4-canvas-inner">
      ${
        chips.workdayWatch
          ? `<section class="workday-watch" id="workday-watch-bar">
              <div class="watch-time-block">
                <span class="watch-clock" id="watch-live-time">${esc(wdSnap.timeText)}</span>
                <span class="watch-date" id="watch-live-date">${esc(wdSnap.dateText)}</span>
              </div>
              <div class="watch-meter-wrap">
                <div class="watch-meter-meta">
                  <span>Workday (${esc(wdSnap.rangeLabel)}) · <strong id="watch-pct">${esc(wdSnap.pctElapsed)}%</strong> ${esc(ui.elapsed)}</span>
                  <span id="watch-rem">${esc(wdSnap.remainingText)}</span>
                </div>
                <div class="watch-track">
                  <div class="watch-fill" id="watch-fill" style="width:${wdSnap.pctElapsed}%;"></div>
                </div>
              </div>
              <div class="row-actions">
                <span class="mono" style="font-size:12px;">${esc(ui.quotaLabel)} <strong>${esc(metrics.callsToday)}/${esc(settings.dailyCallGoal)}</strong></span>
                <details style="position:relative;">
                  <summary class="btn btn-secondary btn-xs" style="list-style:none; cursor:pointer;">${esc(ui.setHours)}</summary>
                  <form id="watch-hours-form" style="position:absolute; right:0; top:calc(100% + 6px); z-index:40; background:var(--surface); border:1px solid var(--border-strong); border-radius:var(--radius-sm); padding:10px; box-shadow:var(--shadow-lg); display:flex; align-items:center; gap:6px; white-space:nowrap;">
                    <input type="time" class="input" id="watch-start-in" value="${escAttr(`${String(wdCfg.startHour).padStart(2, '0')}:${String(wdCfg.startMin).padStart(2, '0')}`)}" style="width:106px; padding:4px 6px;" />
                    <span class="muted">to</span>
                    <input type="time" class="input" id="watch-end-in" value="${escAttr(`${String(wdCfg.endHour).padStart(2, '0')}:${String(wdCfg.endMin).padStart(2, '0')}`)}" style="width:106px; padding:4px 6px;" />
                    <button type="submit" class="btn btn-primary btn-xs">Save</button>
                  </form>
                </details>
              </div>
            </section>`
          : ''
      }

      <header class="today-header" style="margin-bottom:16px;">
        <div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <h1 class="today-greeting">${esc(getGreeting(settings.advisorName))}</h1>
            ${handlers.sessionCombo >= 2 ? `<span class="combo-pill">Flow Combo x${esc(handlers.sessionCombo)}</span>` : ''}
          </div>
          <div class="today-subline">
            <span class="mono">${esc(focusQueue.length)} ${esc(ui.inQueue)}</span>
            <span>·</span>
            <span class="mono">${esc(metrics.totalAppts)}/${esc(settings.weeklyGoal)} ${esc(ui.apptsWeekLabel)}</span>
            <span>·</span>
            <span class="mono">${esc(armor.remainingToNextYes)} rejections to next booking pace</span>
          </div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="dash-open-zen" title="Return to Momentum Zen Launchpad">Zen</button>
          <button type="button" class="btn btn-secondary btn-sm" id="dash-open-route">${iconSvg('find', 14)} ${esc(ui.routeClipboard)}</button>
          <button type="button" class="btn btn-secondary btn-sm" id="dash-open-triage">${iconSvg('copy', 14)} ${esc(ui.missingPhones)}</button>
          <button type="button" class="btn btn-primary btn-sm" id="dash-start-sprint">${iconSvg('phone', 14)} ${esc(ui.tenCallSprint)}</button>
        </div>
      </header>

      ${
        advisorMissing
          ? `<div class="panel" style="margin-bottom:14px; border-left:4px solid var(--brass);">
              <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:10px 16px;">
                <div><strong>Set your Advisor Profile</strong> <span class="muted">- Auto-fills your name &amp; phone in every script.</span></div>
                <button class="btn btn-primary btn-xs" data-dash-nav="settings">Open Settings</button>
              </div>
            </div>`
          : ''
      }

      ${
        backupOverdue
          ? `<div class="panel" style="margin-bottom:14px;">
              <div class="panel-body" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:10px 16px;">
                <div><strong>Backup Reminder:</strong> <span class="muted">${esc(leads.length)} local leads without a recent JSON backup.</span></div>
                <button class="btn btn-secondary btn-xs" id="dash-backup-now">${iconSvg('download', 13)} Export JSON</button>
              </div>
            </div>`
          : ''
      }

      <div class="today-v5-grid">
        <div class="dossier-stack">
          ${renderDossierCard(currentFocus, focusQueue.length, activeIdx, templates, settings, chips.coachWhisper)}

          ${
            peekQueue.length > 0
              ? `<div>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span class="dossier-kicker" style="color:var(--text-muted);">${esc(ui.upNextInQueue)}</span>
                    <button type="button" class="btn btn-secondary btn-xs" data-dash-nav="pipeline">${esc(ui.viewAll)} ${esc(leads.length)}</button>
                  </div>
                  <div class="dossier-peek-list">
                    ${peekQueue
                      .map(({ lead, priorityLabel }) => {
                        const cat = CATEGORY_MAP[lead.category];
                        const rig = getLeadRigState(lead);
                        return `
                          <button type="button" class="dossier-peek-item rig-${rig}" data-dash-lead="${escAttr(lead.id)}">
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

        ${chips.inlineCalendar ? `<div id="dash-embedded-cal"></div>` : ''}
      </div>

      ${
        chips.quickDrop || chips.momentumBar
          ? `<div class="today-v5-bottom">
              ${
                chips.quickDrop
                  ? `<section class="rhythm-card">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <div>
                          <div class="dossier-kicker" style="color:var(--text-muted);">${esc(ui.quickDropKicker)}</div>
                          <div class="serif-title" style="font-size:18px; margin-top:1px;">${esc(ui.capture3Sec)}</div>
                        </div>
                        <div class="mode-switch">
                          <button type="button" class="mode-switch-btn ${quickCaptureMode === 'warm' ? 'active' : ''}" data-qc-mode="warm">${esc(ui.friendRefTab)}</button>
                          <button type="button" class="mode-switch-btn ${quickCaptureMode === 'paste' ? 'active' : ''}" data-qc-mode="paste">${esc(ui.pasteMapsTab)}</button>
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
                                <button type="button" class="btn btn-secondary btn-xs" id="dash-open-capture">Full Capture -></button>
                                <button type="submit" class="btn btn-primary btn-xs">${iconSvg('plus', 13)} Save Lead</button>
                              </div>
                            </form>`
                          : `<form id="dash-qc-paste" style="display:flex; flex-direction:column; gap:8px;">
                              <textarea class="textarea" id="qc-paste-raw" style="min-height:84px;" placeholder="Paste Google Maps highlight or website contact block..."></textarea>
                              <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
                                <button type="button" class="btn btn-secondary btn-xs" id="dash-open-capture">CSV / Full Paste -></button>
                                <button type="submit" class="btn btn-primary btn-xs">${iconSvg('plus', 13)} Extract &amp; Save</button>
                              </div>
                            </form>`
                      }
                    </section>`
                  : ''
              }

              ${
                chips.momentumBar
                  ? `<section class="rhythm-card">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                        <div>
                          <div class="dossier-kicker" style="color:var(--text-muted);">Hades Rejection Armor · Momentum</div>
                          <div style="font-size:13.5px; margin-top:2px;">
                            <strong class="mono">${esc(armor.progressInCycle)}/${esc(armor.cycleTarget)}</strong> no's cleared in current cycle · <strong class="mono">${esc(metrics.callsToday)}/${esc(settings.dailyCallGoal)}</strong> today
                          </div>
                        </div>
                        <div class="row-actions">
                          <button type="button" class="btn btn-secondary btn-xs" id="dash-copy-scorecard">${iconSvg('copy', 12)} Scorecard</button>
                          <button type="button" class="btn btn-secondary btn-xs" id="dash-tour-btn">${iconSvg('help', 12)} Tour</button>
                          <button type="button" class="btn btn-secondary btn-xs" id="dash-open-mom">Momentum -></button>
                        </div>
                      </div>
                      <div class="progress-track"><div class="progress-fill" style="width:${dailyPct}%;"></div></div>
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
                        <button type="button" class="week-strip" id="dash-week-strip" title="Open Studio > Momentum">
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
                        <div class="row-actions" style="font-size:12px;">
                          ${stageCounts
                            .slice(0, 5)
                            .map(
                              ({ stage, count }) => `
                              <button type="button" class="badge mono" data-dash-stage="${escAttr(stage.key)}" style="font-size:11px; cursor:pointer;" title="Open ${escAttr(stage.label)} leads in Pipeline">
                                <span class="dot" style="background:${escAttr(stage.color)}"></span>
                                ${esc(stage.shortLabel)} ${esc(count)}/${esc(maxCount > 0 ? leads.length : 0)}
                              </button>
                            `,
                            )
                            .join('')}
                        </div>
                      </div>
                    </section>`
                  : ''
              }
            </div>`
          : ''
      }
    </div>
  `;

  const calSlot = container.querySelector<HTMLElement>('#dash-embedded-cal');
  if (calSlot) {
    renderEmbeddedCalendarWidget(calSlot, leads, settings, {
      onSelectLead: handlers.onSelectLead,
      onScheduleLead: handlers.onScheduleLead,
      onOpenFullSchedule: () => handlers.onNavigate('schedule'),
    }, customEvents);
  }

  if (chips.workdayWatch) {
    clockTimer = setInterval(() => {
      const live = computeWorkdaySnapshot(getWorkdayConfig());
      const tEl = container.querySelector('#watch-live-time');
      const pEl = container.querySelector('#watch-pct');
      const rEl = container.querySelector('#watch-rem');
      const fEl = container.querySelector<HTMLElement>('#watch-fill');
      if (tEl) tEl.textContent = live.timeText;
      if (pEl) pEl.textContent = `${live.pctElapsed}%`;
      if (rEl) rEl.textContent = live.remainingText;
      if (fEl) fEl.style.width = `${live.pctElapsed}%`;
    }, 30_000);
  }

  bindDashboardEvents(container, leads, templates, settings, handlers);
}

function renderDossierCard(
  task: FocusTask | null,
  totalInQueue: number,
  activeIdx: number,
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
  showWhisper: boolean,
): string {
  if (!task) {
    return `
      <section class="dossier-card rig-ready">
        <div class="dossier-kicker">Zero-Decision Stage · Queue Clear</div>
        <div class="dossier-lead-name">Ready to scout your next Malaysian territory</div>
        <p class="muted" style="max-width:56ch;">
          Hit Auto-Find to sweep your highest-probability Takaful category on the full-screen map, or drop a warm contact in Quick Drop below.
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
  const rig = getLeadRigState(lead);
  const intel = getLeadIntelGaps(lead);
  const whisper = getCoachWhisper(lead);
  const norm = normalizeMyPhone(lead.phone);
  const waUrl = buildWhatsAppUrl(lead.phone);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.businessName} ${lead.area || 'Malaysia'}`.trim())}`;
  const liveOpener = buildLiveOpener(lead, templates, settings);

  return `
    <section class="dossier-card rig-${rig}">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="dossier-kicker">Dossier ${esc(activeIdx + 1)} of ${esc(totalInQueue)} · ${esc(priorityLabel)}</span>
        <div class="intel-row">
          ${intel
            .map(
              (item) => `<span class="intel-chip ${item.found ? '' : 'missing'}">${item.found ? '✓' : '?'} ${esc(item.label)}</span>`,
            )
            .join('')}
          ${totalInQueue > 1 ? `<button class="btn btn-secondary btn-xs" id="focus-skip-btn">Next -></button>` : ''}
        </div>
      </div>

      <div>
        <div class="dossier-lead-name">${esc(lead.businessName)}</div>
        <div class="muted" style="margin-top:4px; font-size:13.5px;">
          ${esc(cat.name)} · ${esc(lead.area || 'Malaysia')} · ${esc(instruction)}
        </div>
      </div>

      ${
        showWhisper
          ? `<div class="coach-whisper">
              <span class="coach-voice-tag">${esc(whisper.voice)}</span>
              <span>${esc(whisper.cue)}</span>
            </div>`
          : ''
      }

      <div class="dossier-script-sheet">
        <div class="dossier-kicker" style="color:var(--accent); margin-bottom:4px;">Live Opening Line</div>
        <div>"${esc(liveOpener)}"</div>
      </div>

      ${lead.notes ? `<div class="muted" style="font-size:12.5px;"><strong>Last note:</strong> ${esc(lead.notes.slice(0, 140))}</div>` : ''}

      <div class="row-actions" style="padding-top:4px;">
        <button class="btn btn-primary btn-sm" data-dash-lead="${escAttr(lead.id)}">Open Cockpit &amp; Book</button>
        ${norm.telHref ? `<a class="btn btn-secondary btn-sm" href="${escAttr(safeUrl(norm.telHref))}">${iconSvg('phone', 14)} Call</a>` : ''}
        ${norm.isMobile && waUrl ? `<a class="btn btn-success btn-sm" href="${escAttr(safeUrl(waUrl))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 14)} WhatsApp</a>` : ''}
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
  container.querySelector<HTMLFormElement>('#watch-hours-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = container.querySelector<HTMLInputElement>('#watch-start-in')?.value ?? '09:00';
    const en = container.querySelector<HTMLInputElement>('#watch-end-in')?.value ?? '18:00';
    const [sh, sm] = s.split(':').map(Number);
    const [eh, em] = en.split(':').map(Number);
    if (!Number.isFinite(sh) || !Number.isFinite(eh)) return;
    saveWorkdayConfig({ startHour: sh!, startMin: sm || 0, endHour: eh!, endMin: em || 0 });
    renderDashboard(container, leads, templates, settings, handlers);
    showToast('Workday hours updated');
  });

  container.querySelectorAll<HTMLButtonElement>('[data-dash-stage]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const st = btn.dataset.dashStage as LeadStage | undefined;
      if (st) handlers.onOpenPipelineStage(st);
    });
  });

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
      businessName: name, picName: name, phone, area, referredBy: ref,
      category: 'other', source: ref ? 'referral' : 'warm', notes: ref ? `Context: ${ref}` : '',
    });
  });

  container.querySelector<HTMLFormElement>('#dash-qc-paste')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const raw = container.querySelector<HTMLTextAreaElement>('#qc-paste-raw')?.value.trim() ?? '';
    if (!raw) return;
    const parsed = parseSmartPaste(raw);
    if (!parsed.businessName) { showToast('Could not detect a business name - try Full Capture'); return; }
    await handlers.onQuickAddLead({
      businessName: parsed.businessName, phone: parsed.phone, email: parsed.email,
      address: parsed.address, area: parsed.area, category: parsed.category, website: parsed.website, source: 'smart-paste',
    });
  });

  container.querySelector('#dash-week-strip')?.addEventListener('click', handlers.onOpenMomentum);
  container.querySelector('#dash-open-mom')?.addEventListener('click', handlers.onOpenMomentum);
  container.querySelector('#dash-open-capture')?.addEventListener('click', handlers.onOpenCapture);
  container.querySelector('#dash-tour-btn')?.addEventListener('click', () => startGuidedTour());
  container.querySelector('#focus-skip-btn')?.addEventListener('click', handlers.onSkipFocus);
  container.querySelector('#dash-auto-find')?.addEventListener('click', handlers.onAutoFind);
  container.querySelector('#dash-start-sprint')?.addEventListener('click', handlers.onStartSprint);
  container.querySelector('#dash-open-zen')?.addEventListener('click', () => {
    setZenDismissedThisSession(false);
    handlers.onNavigate('today');
  });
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

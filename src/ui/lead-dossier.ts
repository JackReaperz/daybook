import { CATEGORY_MAP, STAGE_MAP } from '../data';
import { esc, escAttr } from '../html-utils';
import { DEFAULT_FNA } from '../schemas';
import { compilePipelineIntelligence } from '../services/analytics';
import { getUiCopy } from '../services/i18n';
import { CALL_OUTCOME_PRESETS } from '../services/leads';
import type { AdvisorSettings, CallOutcome, FactFindData, Lead, ScriptTemplate } from '../types';
import { renderLeadDrawer, type DrawerHandlers } from './drawer';
import { iconSvg } from './icons';
import { showToast } from './toast';

const QUICK_OBJECTION_TAGS = [
  'Already have agent / policy',
  'Too busy / call later',
  'Send WhatsApp / brochure',
  'No budget / expensive',
  'Need to ask spouse / partner',
  'Gatekeeper blocked',
  'Not interested',
];

export interface LeadDossierHandlers {
  drawerHandlers: DrawerHandlers;
  onBackToPipeline: () => void;
  onLogDetailedCall: (leadId: string, outcome: CallOutcome, note: string, objectionTag: string) => Promise<void>;
}

export function renderLeadDossierPage(
  container: HTMLElement,
  lead: Lead,
  allLeads: Lead[],
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
  handlers: LeadDossierHandlers,
): void {
  const cat = CATEGORY_MAP[lead.category];
  const stage = STAGE_MAP[lead.stage];
  const fna: FactFindData = { ...DEFAULT_FNA, ...(lead.fna ?? {}) };
  const readyCount = [fna.gapAgreed, fna.budgetCleared, fna.decisionMakerAligned].filter(Boolean).length;
  const intel = compilePipelineIntelligence(allLeads);
  const catStat = intel.byCategory.find((c) => c.category === lead.category);
  const ui = getUiCopy();

  let selectedObjTag = '';

  container.innerHTML = `
    <div class="v4-canvas-inner">
      <div class="dossier-page-bar">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" id="dossier-back-btn">
            ${iconSvg('collapse', 14)} ${esc(ui.backToPipeline)}
          </button>
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <h1 class="serif-title" style="font-size:21px; margin:0;">${esc(lead.businessName)}</h1>
              <span class="badge"><span class="dot" style="background:${escAttr(stage.color)}"></span>${esc(stage.label)}</span>
              <span class="badge">${esc(cat.name)} · Score ${esc(cat.score)}</span>
            </div>
            <div class="muted" style="font-size:12px;">
              ${esc(lead.area || 'Malaysia')} · ${esc(lead.callCount ?? 0)} call${(lead.callCount ?? 0) === 1 ? '' : 's'}
              · ${esc(ui.dossierDockHint)}
            </div>
          </div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="dossier-prev-btn" ${handlers.drawerHandlers.hasPrev ? '' : 'disabled'}>
            ${iconSvg('collapse', 14)} ${esc(ui.prevBtn)}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="dossier-next-btn" ${handlers.drawerHandlers.hasNext ? '' : 'disabled'}>
            ${esc(ui.nextBtn)} ${iconSvg('expand', 14)}
          </button>
        </div>
      </div>

      <div class="lead-dossier-grid">
        <section class="panel dossier-embedded-host" id="dossier-main-drawer"></section>

        <div class="dossier-intel-col">
          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">${esc(ui.logCallNoteTitle)}</h2>
              <span class="muted" style="font-size:11.5px;">${esc(ui.autoCompiledHint)}</span>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
              <textarea class="textarea" id="dossier-call-note" style="min-height:72px;" placeholder="${escAttr(ui.whatDidTheySayPlaceholder)}"></textarea>
              <div>
                <div class="field-label" style="margin-bottom:5px;">${esc(ui.tagObjectionLabel)}</div>
                <div class="pill-group" id="dossier-obj-pills">
                  ${QUICK_OBJECTION_TAGS.map(
                    (tag) => `<button type="button" class="pill" data-dossier-obj="${escAttr(tag)}">${esc(tag)}</button>`,
                  ).join('')}
                </div>
              </div>
              <div>
                <div class="field-label" style="margin-bottom:5px;">${esc(ui.logOutcomeLabel)}</div>
                <div class="pill-group">
                  ${CALL_OUTCOME_PRESETS.map(
                    (p) => `<button type="button" class="btn btn-secondary btn-xs" data-dossier-outcome="${escAttr(p.outcome)}">${esc(p.label)}</button>`,
                  ).join('')}
                </div>
              </div>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">${esc(ui.savedFnaSnapshot)}</h2>
              <span class="badge" style="color:${readyCount === 3 ? 'var(--success)' : 'var(--accent)'};">Ready ${esc(readyCount)}/3</span>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:6px; font-size:12.5px;">
              <div><span class="muted">Priority:</span> <strong>${esc(fna.primaryGoal || 'Not set')}</strong></div>
              <div><span class="muted">Income / Overhead:</span> <strong>${esc(fna.monthlyProtect || 'Not set')}</strong></div>
              <div><span class="muted">Comfort Budget:</span> <strong>${esc(fna.comfortBudget || 'Not set')}</strong></div>
              <div><span class="muted">Dependants / Existing:</span> <strong>${esc([fna.dependants, fna.existingCoverage].filter(Boolean).join(' · ') || 'Not set')}</strong></div>
              <div><span class="muted">Profile:</span> <strong>${esc([fna.ageBand, fna.smoker, fna.healthFlag].filter(Boolean).join(' · ') || 'Not set')}</strong></div>
              ${fna.gapNote ? `<div style="margin-top:4px; padding:8px 10px; background:var(--surface-subtle); border-left:3px solid var(--accent); border-radius:var(--radius-sm);">"${esc(fna.gapNote)}"</div>` : ''}
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">${esc(ui.callQuoteTimeline)} (${esc((lead.callLog ?? []).length)})</h2>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:8px; max-height:260px; overflow-y:auto;">
              ${
                (lead.callLog ?? []).length === 0
                  ? `<div class="muted" style="font-size:12.5px;">${esc(ui.noCallsLoggedYet)}</div>`
                  : (lead.callLog ?? [])
                      .map((entry) => {
                        const preset = CALL_OUTCOME_PRESETS.find((p) => p.outcome === entry.outcome);
                        const when = new Date(entry.at).toLocaleString('en-MY', { dateStyle: 'short', timeStyle: 'short' });
                        return `
                          <div class="dossier-log-item">
                            <div style="display:flex; justify-content:space-between; gap:8px; font-size:11.5px;">
                              <strong>${esc(preset?.label ?? entry.outcome)}</strong>
                              <span class="muted mono">${esc(when)}</span>
                            </div>
                            ${entry.objectionTag ? `<span class="badge" style="color:var(--warm); font-size:10.5px; margin-top:3px;">${esc(entry.objectionTag)}</span>` : ''}
                            ${entry.note ? `<div style="font-size:12.5px; color:var(--text-secondary); margin-top:4px;">"${esc(entry.note)}"</div>` : ''}
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          </section>

          ${
            catStat
              ? `<section class="panel">
                  <div class="panel-head">
                    <h2 class="panel-title">${esc(cat.name)} Benchmark</h2>
                    <span class="mono" style="font-size:11.5px; color:var(--accent);">${esc(catStat.connectRatePct)}% connect</span>
                  </div>
                  <div class="panel-body" style="font-size:12.5px; color:var(--text-secondary);">
                    Called <strong>${esc(catStat.called)}</strong> of <strong>${esc(catStat.total)}</strong> ${esc(cat.name)} leads (${esc(catStat.uncalled)} uncalled · ${esc(catStat.booked)} booked).
                  </div>
                </section>`
              : ''
          }
        </div>
      </div>
    </div>
  `;

  const mainDrawerHost = container.querySelector<HTMLElement>('#dossier-main-drawer');
  if (mainDrawerHost) {
    renderLeadDrawer(mainDrawerHost, lead, templates, settings, {
      ...handlers.drawerHandlers,
      isOverlayMode: false,
      onClose: handlers.onBackToPipeline,
    });
  }

  container.querySelector('#dossier-back-btn')?.addEventListener('click', handlers.onBackToPipeline);
  container.querySelector('#dossier-prev-btn')?.addEventListener('click', handlers.drawerHandlers.onPrevLead);
  container.querySelector('#dossier-next-btn')?.addEventListener('click', handlers.drawerHandlers.onNextLead);

  container.querySelectorAll<HTMLButtonElement>('[data-dossier-obj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tag = btn.dataset.dossierObj ?? '';
      selectedObjTag = selectedObjTag === tag ? '' : tag;
      container.querySelectorAll<HTMLButtonElement>('[data-dossier-obj]').forEach((b) => {
        b.classList.toggle('active', b.dataset.dossierObj === selectedObjTag);
      });
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-dossier-outcome]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const outcome = btn.dataset.dossierOutcome as CallOutcome | undefined;
      if (!outcome) return;
      const note = container.querySelector<HTMLTextAreaElement>('#dossier-call-note')?.value.trim() ?? '';
      await handlers.onLogDetailedCall(lead.id, outcome, note, selectedObjTag);
      showToast('Call logged & compiled to Insights');
    });
  });
}

export function renderPipelineInsights(
  container: HTMLElement,
  leads: Lead[],
  onSelectLead: (leadId: string) => void,
): void {
  const intel = compilePipelineIntelligence(leads);
  const ui = getUiCopy();

  container.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:16px;">
      <div class="pipe-predict-strip">
        <div class="panel" style="padding:12px 14px;">
          <div class="muted" style="font-size:11px; text-transform:uppercase;">${esc(ui.calledVsUncalled)}</div>
          <div class="mono" style="font-size:20px; font-weight:700; margin-top:2px;">${esc(intel.calledLeads)} <span class="muted" style="font-size:13px;">/ ${esc(intel.totalLeads)}</span></div>
          <div class="muted" style="font-size:11.5px;">${esc(intel.uncalledLeads)} leads still uncalled</div>
        </div>
        <div class="panel" style="padding:12px 14px;">
          <div class="muted" style="font-size:11px; text-transform:uppercase;">${esc(ui.totalCallsLogged)}</div>
          <div class="mono" style="font-size:20px; font-weight:700; margin-top:2px;">${esc(intel.totalCalls)}</div>
          <div class="muted" style="font-size:11.5px;">Across ${esc(intel.byCategory.length)} categories</div>
        </div>
        <div class="panel" style="padding:12px 14px;">
          <div class="muted" style="font-size:11px; text-transform:uppercase;">${esc(ui.picConnectRate)}</div>
          <div class="mono" style="font-size:20px; font-weight:700; color:var(--accent); margin-top:2px;">${esc(intel.connectRatePct)}%</div>
          <div class="muted" style="font-size:11.5px;">Reached PIC / Info / Appt</div>
        </div>
        <div class="panel" style="padding:12px 14px;">
          <div class="muted" style="font-size:11px; text-transform:uppercase;">${esc(ui.bookedClients)}</div>
          <div class="mono" style="font-size:20px; font-weight:700; color:var(--success); margin-top:2px;">${esc(intel.bookedCount)}</div>
          <div class="muted" style="font-size:11.5px;">Active appointments &amp; clients</div>
        </div>
      </div>

      <div class="capture-grid">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">${esc(ui.autoCategorizedTitle)}</h2>
            <span class="muted" style="font-size:12px;">${esc(ui.calledVsUncalled)}</span>
          </div>
          <div class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
            ${
              intel.byCategory.length === 0
                ? `<div class="muted">No leads yet. Scout an area to start building category stats.</div>`
                : intel.byCategory
                    .map((c) => {
                      const pct = c.total > 0 ? Math.round((c.called / c.total) * 100) : 0;
                      return `
                        <div>
                          <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:4px;">
                            <strong>${esc(c.name)}</strong>
                            <span class="mono muted">${esc(c.called)}/${esc(c.total)} called · ${esc(c.connectRatePct)}% connect · ${esc(c.booked)} appt</span>
                          </div>
                          <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">${esc(ui.topRecurringObjections)}</h2>
            <span class="muted" style="font-size:12px;">${esc(ui.autoCompiledHint)}</span>
          </div>
          <div class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
            ${
              intel.topObjections.length === 0
                ? `<div class="muted" style="font-size:13px;">No objections logged yet. Open any lead in Pipeline and tag what they say after calling.</div>`
                : intel.topObjections
                    .map(
                      (o) => `
                        <div>
                          <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:4px;">
                            <strong>${esc(o.tag)}</strong>
                            <span class="mono" style="color:var(--warm);">${esc(o.count)}x (${esc(o.pct)}%)</span>
                          </div>
                          <div class="progress-track"><div class="progress-fill" style="width:${o.pct}%; background:var(--warm);"></div></div>
                          <div class="muted" style="font-size:11px; margin-top:2px;">Heard in: ${esc(o.categories.join(', '))}</div>
                        </div>
                      `,
                    )
                    .join('')
            }
          </div>
        </section>
      </div>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">${esc(ui.compiledQuotesTitle)} (${esc(intel.recentQuotes.length)})</h2>
          <span class="muted" style="font-size:12px;">Click any entry to open that lead's Dossier</span>
        </div>
        <div class="panel-body" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:10px;">
          ${
            intel.recentQuotes.length === 0
              ? `<div class="muted" style="font-size:13px;">Notes and Fact-Find client words will automatically compile here as you call.</div>`
              : intel.recentQuotes
                  .map(
                    (q) => `
                      <button type="button" class="dossier-peek-item" data-insight-lead="${escAttr(q.leadId)}" style="text-align:left;">
                        <div style="display:flex; justify-content:space-between; gap:8px;">
                          <strong style="font-size:13px; color:var(--text);">${esc(q.businessName)}</strong>
                          <span class="badge" style="font-size:10px;">${esc(q.categoryName)}</span>
                        </div>
                        <div style="font-size:12.5px; color:var(--text-secondary); margin-top:5px;">"${esc(q.text)}"</div>
                        ${q.objectionTag ? `<div style="margin-top:6px;"><span class="badge" style="color:var(--warm); font-size:10.5px;">${esc(q.objectionTag)}</span></div>` : ''}
                      </button>
                    `,
                  )
                  .join('')
          }
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll<HTMLElement>('[data-insight-lead]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.insightLead;
      if (id) onSelectLead(id);
    });
  });
}

import { renderScriptTemplate } from '../data';
import { WARM_REFERRAL_ASK_BY_LANG } from '../data/roleplay';
import { esc, escAttr } from '../html-utils';
import { DEFAULT_FNA } from '../schemas';
import { getGlobalLanguage } from '../services/game-feel';
import { getUiCopy } from '../services/i18n';
import type { AdvisorSettings, FactFindData, Lead, SubmissionStatus } from '../types';
import { iconSvg } from './icons';

const DEPENDANT_CHIPS = ['Single', 'Married', '1-2 Kids', '3+ Kids', 'Supporting Parents'];
const PROTECT_CHIPS = ['RM1.5k-2.5k', 'RM3k-4.5k', 'RM5k-8k', 'RM10k-15k', 'RM20k+'];
const COVERAGE_CHIPS = ['None', 'Medical Only', 'Company Group', 'Has CI / Income'];
const BUDGET_CHIPS = ['RM80-150', 'RM150-250', 'RM250-400', 'RM400-700', 'RM700+'];
const MAKER_CHIPS = ['Solo', 'With Spouse', 'Business Partner'];
const AGE_CHIPS = ['20-29', '30-39', '40-49', '50+'];
const SMOKER_CHIPS = ['Non-Smoker', 'Smoker / Vape'];
const HEALTH_CHIPS = ['Healthy', 'Minor / Controlled', 'Check Underwriting'];
const GOAL_CHIPS = ['Medical Card', 'Income / CI', 'Family Hibah', 'Mortgage MLTT', 'Education / Savings'];

const SUBMISSION_OPTS: Array<{ key: SubmissionStatus; label: string }> = [
  { key: 'none', label: 'Not Submitted' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'pending_medical', label: 'Pending Medical' },
  { key: 'approved', label: 'Approved / In-Force' },
];

export function formatFactFindSummary(lead: Lead): string {
  const fna: FactFindData = { ...DEFAULT_FNA, ...(lead.fna ?? {}) };
  const lines = [
    `*Fact-Find Summary: ${lead.businessName}${lead.picName ? ` (${lead.picName})` : ''}*`,
    fna.primaryGoal ? `Priority: ${fna.primaryGoal}` : '',
    fna.monthlyProtect ? `Income / Overhead: ${fna.monthlyProtect}` : '',
    fna.comfortBudget ? `Comfort Budget: ${fna.comfortBudget}/mo` : '',
    fna.dependants ? `Dependants: ${fna.dependants}` : '',
    fna.ageBand || fna.smoker ? `Profile: ${[fna.ageBand, fna.smoker, fna.healthFlag].filter(Boolean).join(' · ')}` : '',
    fna.existingCoverage ? `Existing: ${fna.existingCoverage}` : '',
    fna.decisionMaker ? `Decision Maker: ${fna.decisionMaker}` : '',
    fna.gapNote ? `Agreed Gap: ${fna.gapNote}` : '',
  ].filter(Boolean);
  return lines.join('\n');
}

export function renderFactFindTab(lead: Lead, settings: AdvisorSettings): string {
  const fna: FactFindData = { ...DEFAULT_FNA, ...(lead.fna ?? {}) };
  const readyCount = [fna.gapAgreed, fna.budgetCleared, fna.decisionMakerAligned].filter(Boolean).length;
  const lang = getGlobalLanguage();
  const ui = getUiCopy(lang);
  const referralAsk = renderScriptTemplate(WARM_REFERRAL_ASK_BY_LANG[lang], lead, settings);
  const fnaSummary = formatFactFindSummary(lead);
  const customProtectVal = PROTECT_CHIPS.includes(fna.monthlyProtect) ? '' : fna.monthlyProtect;

  return `
    <div class="drawer-section">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
        <span class="section-label" style="margin:0;">${esc(ui.fnaHeader)}</span>
        <div class="row-actions">
          <span class="badge" style="color:var(--success); font-size:10.5px;">${esc(ui.autoSavedBadge)}</span>
          <button type="button" class="btn btn-secondary btn-xs" data-copy-script="${escAttr(fnaSummary)}">
            ${iconSvg('copy', 12)} ${esc(ui.copySummary)}
          </button>
          <span class="badge" style="color:${readyCount === 3 ? 'var(--success)' : 'var(--accent)'};">
            ${esc(ui.readinessLabel)} ${esc(readyCount)} / 3
          </span>
        </div>
      </div>

      ${renderChipRow(ui.fnaPriority, 'primaryGoal', GOAL_CHIPS, fna.primaryGoal ?? '')}
      ${renderChipRow(ui.fnaIncome, 'monthlyProtect', PROTECT_CHIPS, fna.monthlyProtect)}

      <div style="display:flex; gap:6px; margin:-4px 0 12px;">
        <input class="input" id="fna-custom-income" value="${escAttr(customProtectVal)}" placeholder="Or exact custom amount (e.g. RM2,200/mo)" style="padding:5px 8px; font-size:12px;" />
        <button type="button" class="btn btn-secondary btn-xs" id="fna-save-custom-income">Set</button>
      </div>

      ${renderChipRow(ui.fnaBudget, 'comfortBudget', BUDGET_CHIPS, fna.comfortBudget)}
      ${renderChipRow(ui.fnaDependants, 'dependants', DEPENDANT_CHIPS, fna.dependants)}
      ${renderChipRow(ui.fnaExisting, 'existingCoverage', COVERAGE_CHIPS, fna.existingCoverage)}
      ${renderChipRow(ui.fnaAge, 'ageBand', AGE_CHIPS, fna.ageBand ?? '')}
      ${renderChipRow(ui.fnaSmoker, 'smoker', SMOKER_CHIPS, fna.smoker ?? '')}
      ${renderChipRow(ui.fnaHealth, 'healthFlag', HEALTH_CHIPS, fna.healthFlag ?? '')}
      ${renderChipRow(ui.fnaDecisionMaker, 'decisionMaker', MAKER_CHIPS, fna.decisionMaker)}

      <div style="margin-top:12px;">
        <div class="field-label" style="margin-bottom:6px;">${esc(ui.fnaReadinessCheck)}</div>
        <div class="pill-group">
          <button type="button" class="pill ${fna.gapAgreed ? 'active' : ''}" data-fna-bool="gapAgreed">
            ${fna.gapAgreed ? '✓ ' : ''}Gap Agreed
          </button>
          <button type="button" class="pill ${fna.budgetCleared ? 'active' : ''}" data-fna-bool="budgetCleared">
            ${fna.budgetCleared ? '✓ ' : ''}Budget Cleared
          </button>
          <button type="button" class="pill ${fna.decisionMakerAligned ? 'active' : ''}" data-fna-bool="decisionMakerAligned">
            ${fna.decisionMakerAligned ? '✓ ' : ''}Decision Maker Aligned
          </button>
        </div>
      </div>

      <div class="form-field" style="margin-top:12px;">
        <label class="field-label" for="fna-gap-note">${esc(ui.fnaClientWords)}</label>
        <div style="display:flex; gap:6px;">
          <input class="input" id="fna-gap-note" value="${escAttr(fna.gapNote)}" placeholder="e.g. Wants RM3k/mo income cover if warded..." />
          <button type="button" class="btn btn-primary btn-sm" id="fna-save-note">${esc(ui.saveAndSync)}</button>
        </div>
      </div>
      <div style="margin-top:10px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding-top:8px; border-top:1px solid var(--border);">
        <span class="muted" style="font-size:11.5px;">${esc(ui.fnaAutoSaveHint)}</span>
        <button type="button" class="btn btn-primary btn-xs" id="fna-save-all">${esc(ui.saveFnaToPipeline)}</button>
      </div>
    </div>

    <div class="drawer-section jpos-handoff-box ${readyCount >= 2 || lead.stage === 'appt' || lead.stage === 'info' ? 'ready' : ''}">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
        <span class="section-label" style="margin:0; color:var(--brass);">Proposal Step · Create Quotation Summary in JPOS</span>
        <span class="badge" style="color:${fna.jposSent ? 'var(--success)' : fna.jposCreated ? 'var(--accent)' : 'var(--brass)'};">
          ${fna.jposSent ? 'Sent to Client ✓' : fna.jposCreated ? 'Created in JPOS' : readyCount >= 2 ? 'Ready for JPOS ->' : 'After Fact-Find'}
        </span>
      </div>
      <div class="muted" style="font-size:12px; margin-bottom:8px;">
        Once Fact-Find is clear, copy this brief, open <strong>JPOS Studio</strong> to generate the clean quotation summary, and send it to the client.
      </div>
      <div class="pill-group" style="margin-bottom:8px;">
        <button type="button" class="pill ${fna.jposCreated ? 'active' : ''}" data-fna-bool="jposCreated">
          ${fna.jposCreated ? '✓ ' : ''}1. Created in JPOS
        </button>
        <button type="button" class="pill ${fna.jposSent ? 'active' : ''}" data-fna-bool="jposSent">
          ${fna.jposSent ? '✓ ' : ''}2. Sent Quotation to Client
        </button>
      </div>
      <div class="row-actions">
        <button type="button" class="btn btn-primary btn-xs" data-copy-script="${escAttr(fnaSummary)}">
          ${iconSvg('copy', 12)} Copy Brief for JPOS
        </button>
      </div>
    </div>

    <div class="drawer-section">
      <div class="section-label">Certificate Submission &amp; Referral Loop</div>
      <div class="pill-group" style="margin-bottom:12px;">
        ${SUBMISSION_OPTS.map(
          (opt) => `
          <button type="button" class="pill ${lead.submissionStatus === opt.key ? 'active' : ''}" data-sub-status="${escAttr(opt.key)}">
            ${esc(opt.label)}
          </button>
        `,
        ).join('')}
      </div>

      <div style="margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
          <span style="font-size:12px; font-weight:600; color:var(--text-secondary);">Warm Referral Ask (${esc(lang.toUpperCase())})</span>
          <button type="button" class="btn btn-secondary btn-xs" data-copy-script="${escAttr(referralAsk)}">
            ${iconSvg('copy', 12)} Copy
          </button>
        </div>
        <div class="script-box">${esc(referralAsk)}</div>
      </div>

      <form id="drawer-add-referral-form" style="padding:10px; border:1px solid var(--border); border-radius:var(--radius-sm); background:var(--surface-subtle);">
        <div class="field-label" style="margin-bottom:6px;">+ Add Referral from ${esc(lead.businessName)}</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <input class="input" id="ref-new-name" required placeholder="Referred friend / contact name *" style="flex:1; min-width:140px;" />
          <input class="input" id="ref-new-phone" placeholder="Phone (optional)" style="flex:1; min-width:120px;" />
          <button type="submit" class="btn btn-primary btn-sm">${iconSvg('plus', 14)} Add Referral</button>
        </div>
      </form>
    </div>
  `;
}

function renderChipRow(
  label: string,
  field: keyof FactFindData,
  options: string[],
  selected: string,
): string {
  return `
    <div style="margin-bottom:10px;">
      <div class="field-label" style="margin-bottom:5px;">${esc(label)}</div>
      <div class="pill-group">
        ${options
          .map(
            (opt) => `
            <button type="button" class="pill ${selected === opt ? 'active' : ''}" data-fna-field="${escAttr(field)}" data-fna-val="${escAttr(opt)}">
              ${esc(opt)}
            </button>
          `,
          )
          .join('')}
      </div>
    </div>
  `;
}

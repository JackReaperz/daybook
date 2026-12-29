import { renderScriptTemplate } from '../data';
import { WARM_REFERRAL_ASK_SCRIPT } from '../data/roleplay';
import { esc, escAttr } from '../html-utils';
import { DEFAULT_FNA } from '../schemas';
import type { AdvisorSettings, FactFindData, Lead, SubmissionStatus } from '../types';
import { iconSvg } from './icons';

const DEPENDANT_CHIPS = ['Single', 'Married', '1-2 Kids', '3+ Kids', 'Supporting Parents'];
const PROTECT_CHIPS = ['RM5k/mo', 'RM10k/mo', 'RM20k/mo', 'RM30k+/mo'];
const COVERAGE_CHIPS = ['None', 'Medical Only', 'Company Group', 'Has CI / Income'];
const BUDGET_CHIPS = ['RM150-250', 'RM250-400', 'RM400-700', 'RM700+'];
const MAKER_CHIPS = ['Solo', 'With Spouse', 'Business Partner'];

const SUBMISSION_OPTS: Array<{ key: SubmissionStatus; label: string }> = [
  { key: 'none', label: 'Not Submitted' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'pending_medical', label: 'Pending Medical' },
  { key: 'approved', label: 'Approved / In-Force' },
];

export function renderFactFindTab(lead: Lead, settings: AdvisorSettings): string {
  const fna: FactFindData = { ...DEFAULT_FNA, ...(lead.fna ?? {}) };
  const readyCount = [fna.gapAgreed, fna.budgetCleared, fna.decisionMakerAligned].filter(Boolean).length;
  const referralAsk = renderScriptTemplate(WARM_REFERRAL_ASK_SCRIPT, lead, settings);

  return `
    <div class="drawer-section">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span class="section-label" style="margin:0;">1-Tap Mid-Call Fact-Find (Zero Typing)</span>
        <span class="badge" style="color:${readyCount === 3 ? 'var(--success)' : 'var(--accent)'};">
          Closing Readiness: ${esc(readyCount)} / 3
        </span>
      </div>

      ${renderChipRow('Dependants', 'dependants', DEPENDANT_CHIPS, fna.dependants)}
      ${renderChipRow('Monthly Income / Overhead to Protect', 'monthlyProtect', PROTECT_CHIPS, fna.monthlyProtect)}
      ${renderChipRow('Existing Coverage', 'existingCoverage', COVERAGE_CHIPS, fna.existingCoverage)}
      ${renderChipRow('Comfort Budget / Month', 'comfortBudget', BUDGET_CHIPS, fna.comfortBudget)}
      ${renderChipRow('Decision Maker', 'decisionMaker', MAKER_CHIPS, fna.decisionMaker)}

      <div style="margin-top:12px;">
        <div class="field-label" style="margin-bottom:6px;">3-Point Closing Readiness Check</div>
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
        <label class="field-label" for="fna-gap-note">1-Line Agreed Gap / Client's Own Words</label>
        <div style="display:flex; gap:6px;">
          <input class="input" id="fna-gap-note" value="${escAttr(fna.gapNote)}" placeholder="e.g. Wants RM10k/mo income cover if warded..." />
          <button type="button" class="btn btn-primary btn-sm" id="fna-save-note">Save</button>
        </div>
      </div>
    </div>

    <div class="drawer-section">
      <div class="section-label">Closed Client Submission &amp; Referral Loop</div>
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
          <span style="font-size:12px; font-weight:600; color:var(--text-secondary);">Warm Referral Ask Script (Post-Approval)</span>
          <button type="button" class="btn btn-secondary btn-xs" data-copy-script="${escAttr(referralAsk)}">
            ${iconSvg('copy', 12)} Copy
          </button>
        </div>
        <div class="script-box">${esc(referralAsk)}</div>
      </div>

      <form id="drawer-add-referral-form" style="padding:10px; border:1px solid var(--border); border-radius:8px; background:var(--surface-subtle);">
        <div class="field-label" style="margin-bottom:6px;">+ Add Referral from ${esc(lead.businessName)}</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <input class="input" id="ref-new-name" required placeholder="Referred friend / doctor name *" style="flex:1; min-width:140px;" />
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

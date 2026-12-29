import { CATEGORY_MAP, renderScriptTemplate } from '../data';
import { QUICK_OBJECTIONS } from '../data/objections';
import { esc, escAttr, safeUrl } from '../html-utils';
import { CALL_OUTCOME_PRESETS } from '../services/leads';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import type { AdvisorSettings, CallOutcome, Lead, ScriptTemplate } from '../types';
import { iconSvg } from './icons';

export interface SprintOptions {
  leads: Lead[];
  templates: ScriptTemplate[];
  settings: AdvisorSettings;
  targetCalls?: number;
  onLogOutcome: (leadId: string, outcome: CallOutcome, note?: string) => Promise<void>;
  onOpenFindPhones: () => void;
  onOpenAutoFind: () => void;
  onComplete: () => void;
}

export function openPowerHourSprint(
  backdrop: HTMLElement,
  opts: SprintOptions,
): void {
  const queue = opts.leads.filter(
    (l) => !l.doNotCall && l.stage !== 'dead' && l.stage !== 'appt' && Boolean(l.phone.trim()),
  );
  const missingPhoneCount = opts.leads.filter(
    (l) => !l.doNotCall && l.stage !== 'dead' && l.stage !== 'appt' && !l.phone.trim(),
  ).length;

  if (queue.length === 0) {
    backdrop.classList.add('open');
    backdrop.innerHTML = `
      <div class="modal-card" style="max-width:520px;">
        <div class="panel-head">
          <h2 class="panel-title">No Phone-Ready Leads Yet</h2>
          <button class="btn btn-secondary btn-icon" id="sp-empty-close">${iconSvg('close', 16)}</button>
        </div>
        <div class="panel-body">
          <p class="muted" style="margin-bottom:14px;">
            ${
              missingPhoneCount > 0
                ? `You have <strong>${esc(missingPhoneCount)}</strong> leads waiting for phone numbers. Grab their numbers in 10 seconds each, then start dialing.`
                : 'Your pipeline has no callable leads yet. Pull your first batch of local prospects in 1 click.'
            }
          </p>
          <div class="row-actions">
            ${
              missingPhoneCount > 0
                ? `<button class="btn btn-primary btn-sm" id="sp-go-phones">${iconSvg('copy', 14)} Find Missing Phones (${esc(missingPhoneCount)})</button>`
                : ''
            }
            <button class="btn btn-secondary btn-sm" id="sp-go-autofind">${iconSvg('find', 14)} Auto-Find Local Leads</button>
          </div>
        </div>
      </div>
    `;
    const closeEmpty = () => {
      backdrop.classList.remove('open');
      backdrop.innerHTML = '';
    };
    backdrop.querySelector('#sp-empty-close')?.addEventListener('click', closeEmpty);
    backdrop.querySelector('#sp-go-phones')?.addEventListener('click', () => {
      closeEmpty();
      opts.onOpenFindPhones();
    });
    backdrop.querySelector('#sp-go-autofind')?.addEventListener('click', () => {
      closeEmpty();
      opts.onOpenAutoFind();
    });
    return;
  }

  const target = Math.min(opts.targetCalls ?? 10, queue.length);
  let index = 0;
  let completed = 0;
  let activeObjectionId: string | null = null;

  const close = () => {
    backdrop.classList.remove('open');
    backdrop.innerHTML = '';
    opts.onComplete();
  };

  const render = () => {
    backdrop.classList.add('open');

    if (completed >= target || index >= queue.length) {
      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="panel-head">
            <h2 class="panel-title">Power-Hour Sprint Complete</h2>
            <button class="btn btn-secondary btn-icon" id="sprint-close">${iconSvg('close', 16)}</button>
          </div>
          <div class="panel-body" style="text-align:center; padding:32px 20px;">
            <h3 style="font-size:22px; margin-bottom:8px;">${esc(completed)} / ${esc(target)} Calls Logged</h3>
            <p class="muted" style="margin-bottom:18px;">Strong momentum. Every outcome and follow-up date is saved in your pipeline.</p>
            <button class="btn btn-primary" id="sprint-done-btn">Back to Dashboard</button>
          </div>
        </div>
      `;
      backdrop.querySelector('#sprint-close')?.addEventListener('click', close);
      backdrop.querySelector('#sprint-done-btn')?.addEventListener('click', close);
      return;
    }

    const lead = queue[index]!;
    const cat = CATEGORY_MAP[lead.category];
    const tmpl =
      opts.templates.find((t) => t.key === lead.category) ??
      opts.templates.find((t) => t.key === 'other') ??
      opts.templates[0];
    const gateScript = tmpl ? renderScriptTemplate(tmpl.gatekeeper, lead, opts.settings) : '';
    const picScript = tmpl ? renderScriptTemplate(tmpl.pic, lead, opts.settings) : '';
    const missedWa = renderScriptTemplate(
      'Salam [Nama], saya [Advisor Name] dari [Agency Name]. Baru cuba call [Business Name] tadi tapi tak sempat bercakap. Boleh saya hantar ringkasan pendek di sini?\n\nTel: [Your number]',
      lead,
      opts.settings,
    );
    const norm = normalizeMyPhone(lead.phone);
    const missedWaHref = buildWhatsAppUrl(lead.phone, missedWa);
    const activeObj = QUICK_OBJECTIONS.find((o) => o.id === activeObjectionId) ?? null;

    backdrop.innerHTML = `
      <div class="modal-card" style="max-width:700px;">
        <div class="panel-head">
          <div>
            <div class="focus-eyebrow" style="margin:0;">Power-Hour Sprint · Call ${esc(completed + 1)} of ${esc(target)}</div>
            <h2 style="font-size:18px; margin-top:2px;">${esc(lead.businessName)}</h2>
            <div class="muted">${esc(cat.name)} · ${esc(lead.area || 'Malaysia')} · ${esc(lead.phone)}</div>
          </div>
          <button class="btn btn-secondary btn-icon" id="sprint-close" aria-label="Exit sprint">${iconSvg('close', 16)}</button>
        </div>

        <div class="panel-body" style="display:flex; flex-direction:column; gap:14px;">
          <div class="progress-track">
            <div class="progress-fill" style="width:${Math.round((completed / target) * 100)}%"></div>
          </div>

          <div style="padding:8px 11px; border-radius:6px; background:var(--accent-soft); font-size:12.5px;">
            <strong>Mindset Cue:</strong> Your only goal is a 15-minute appointment, not selling a policy on the phone. "No" is completely fine.
          </div>

          <div class="row-actions">
            <a class="btn btn-primary" href="${escAttr(safeUrl(norm.telHref))}">${iconSvg('phone', 15)} Dial ${esc(lead.phone)} ${norm.isMobile ? '(Mobile)' : '(Landline)'}</a>
            ${
              norm.isMobile && missedWaHref
                ? `<a class="btn btn-success btn-sm" id="sprint-no-ans-wa" href="${escAttr(safeUrl(missedWaHref))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 14)} No Answer -> Intro WA</a>`
                : `<span class="badge">Landline - ask for PIC WhatsApp</span>`
            }
            <button class="btn btn-secondary btn-sm" id="sprint-skip" style="margin-left:auto;">Skip -></button>
          </div>

          <div>
            <div class="section-label">Gatekeeper Script</div>
            <div class="script-box">${esc(gateScript)}</div>
          </div>

          <div>
            <div class="section-label">PIC Opening (First 30s)</div>
            <div class="script-box">${esc(picScript)}</div>
          </div>

          <div>
            <div class="section-label">Live Objection Rebuttals</div>
            <div class="pill-group">
              ${QUICK_OBJECTIONS.map(
                (o) => `
                  <button type="button" class="pill ${activeObjectionId === o.id ? 'active' : ''}" data-sprint-obj="${escAttr(o.id)}">
                    ${esc(o.chip)}
                  </button>
                `,
              ).join('')}
            </div>
            ${
              activeObj
                ? `<div class="script-box" style="margin-top:8px; border-color:var(--accent);">${esc(activeObj.rebuttal)}</div>`
                : ''
            }
          </div>

          <div style="padding-top:10px; border-top:1px solid var(--border);">
            <div class="section-label">Quick Call Note (optional, saved with outcome)</div>
            <input class="input" id="sprint-quick-note" placeholder="e.g. Call back Thu 3pm, wife handles policies..." style="margin-bottom:10px;" />
            <div class="section-label">Log Outcome & Auto-Advance</div>
            <div class="pill-group">
              ${CALL_OUTCOME_PRESETS.map(
                (p) => `
                  <button type="button" class="btn btn-secondary btn-sm" data-sprint-outcome="${escAttr(p.outcome)}">
                    ${esc(p.label)}
                  </button>
                `,
              ).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    backdrop.querySelector('#sprint-close')?.addEventListener('click', close);
    backdrop.querySelector('#sprint-skip')?.addEventListener('click', () => {
      index += 1;
      activeObjectionId = null;
      render();
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-sprint-obj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.sprintObj ?? null;
        activeObjectionId = activeObjectionId === id ? null : id;
        render();
      });
    });

    backdrop.querySelector('#sprint-no-ans-wa')?.addEventListener('click', async () => {
      await opts.onLogOutcome(lead.id, 'no_answer');
      completed += 1;
      index += 1;
      activeObjectionId = null;
      render();
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-sprint-outcome]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const outcome = btn.dataset.sprintOutcome as CallOutcome | undefined;
        if (!outcome) return;
        const note = backdrop.querySelector<HTMLInputElement>('#sprint-quick-note')?.value.trim() || undefined;
        await opts.onLogOutcome(lead.id, outcome, note);
        completed += 1;
        index += 1;
        activeObjectionId = null;
        render();
      });
    });
  };

  render();
}

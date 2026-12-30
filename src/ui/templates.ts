import { DEFAULT_TEMPLATES, renderScriptTemplate } from '../data';
import { B2C_PLAYBOOKS } from '../data/b2c-playbooks';
import { SALES_FRAMEWORKS } from '../data/frameworks';
import {
  getDefaultTone,
  getPlaybookScripts,
  type ScriptTone,
} from '../data/playbooks';
import { esc, escAttr, safeUrl } from '../html-utils';
import { buildWhatsAppUrl } from '../services/phone';
import type { AdvisorSettings, CategoryKey, Lead, ScriptTemplate } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export type TemplateTab = 'gatekeeper' | 'pic' | 'whatsapp';
export type PlaybookSection = 'battlecards' | 'frameworks';
export type PlaybookAudience = 'b2b' | 'b2c';

export interface TemplatesState {
  section: PlaybookSection;
  audience: PlaybookAudience;
  selectedKey: string;
  selectedB2cKey: string;
  tone: ScriptTone | null;
  editMode: boolean;
  activeTab: TemplateTab;
  previewLeadId: string | null;
}

export interface TemplatesHandlers {
  onSectionChange: (section: PlaybookSection) => void;
  onAudienceChange: (audience: PlaybookAudience) => void;
  onSelectTemplate: (key: string) => void;
  onSelectB2cKey: (key: string) => void;
  onSelectTone: (tone: ScriptTone) => void;
  onToggleEditMode: () => void;
  onSelectTab: (tab: TemplateTab) => void;
  onSelectPreviewLead: (leadId: string | null) => void;
  onSaveTemplate: (template: ScriptTemplate) => Promise<void>;
  onAddTemplate: (template: ScriptTemplate) => Promise<void>;
  onResetDefaults: () => Promise<void>;
}

const VARIABLES = [
  '[Nama]',
  '[Name]',
  '[Business Name]',
  '[Area]',
  '[Advisor Name]',
  '[Agency Name]',
  '[Your number]',
];

const SAMPLE_LEAD: Pick<Lead, 'businessName' | 'picName' | 'area' | 'phone'> = {
  businessName: 'Klinik Dr. Ahmad',
  picName: 'Dr. Ahmad',
  area: 'Wangsa Maju',
  phone: '',
};

const TONE_LABELS: Array<{ key: ScriptTone; label: string }> = [
  { key: 'bm', label: 'BM' },
  { key: 'en', label: 'English' },
  { key: 'manglish', label: 'Manglish' },
];

export function renderTemplates(
  container: HTMLElement,
  templates: ScriptTemplate[],
  leads: Lead[],
  settings: AdvisorSettings,
  state: TemplatesState,
  handlers: TemplatesHandlers,
): void {
  const current =
    templates.find((t) => t.key === state.selectedKey) ?? templates[0] ?? DEFAULT_TEMPLATES[0];
  if (!current) return;

  const activeTone = state.tone ?? (state.audience === 'b2c' ? 'bm' : getDefaultTone(current.key as CategoryKey));
  const previewLead = leads.find((l) => l.id === state.previewLeadId) ?? leads[0] ?? null;
  const previewTarget = previewLead ?? SAMPLE_LEAD;

  container.innerHTML = `
    <div class="panel">
      <div class="tab-bar" style="justify-content:space-between; align-items:center;">
        <div style="display:flex; gap:4px;">
          <button class="tab-btn ${state.section === 'battlecards' ? 'active' : ''}" data-pb-sec="battlecards">
            Battlecards (B2B &amp; B2C)
          </button>
          <button class="tab-btn ${state.section === 'frameworks' ? 'active' : ''}" data-pb-sec="frameworks">
            Sales Frameworks
          </button>
        </div>
        ${
          state.section === 'battlecards'
            ? `<div class="row-actions" style="padding:6px 0; align-items:center;">
                <div class="mode-switch">
                  <button type="button" class="mode-switch-btn ${state.audience === 'b2b' ? 'active' : ''}" data-pb-aud="b2b">B2B (Business)</button>
                  <button type="button" class="mode-switch-btn ${state.audience === 'b2c' ? 'active' : ''}" data-pb-aud="b2c">B2C (Personal)</button>
                </div>
                ${
                  state.audience === 'b2b'
                    ? `<button class="btn btn-secondary btn-xs" id="tmpl-edit-toggle">
                        ${state.editMode ? 'Back to Cards' : 'Customize'}
                      </button>
                      <button class="btn btn-primary btn-xs" id="tmpl-add-btn">+ New</button>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>

      <div class="panel-body">
        ${
          state.section === 'frameworks'
            ? renderFrameworksView()
            : state.audience === 'b2c'
              ? renderB2cView(leads, previewLead, previewTarget, settings, activeTone, state)
              : renderB2bView(templates, current, leads, previewLead, previewTarget, settings, activeTone, state)
        }
      </div>
    </div>
  `;

  bindPlaybookEvents(container, templates, current, previewTarget, settings, state, handlers);
}

function renderB2cView(
  leads: Lead[],
  previewLead: Lead | null,
  previewTarget: Pick<Lead, 'businessName' | 'picName' | 'area' | 'phone'>,
  settings: AdvisorSettings,
  activeTone: ScriptTone,
  state: TemplatesState,
): string {
  const currentB2c =
    B2C_PLAYBOOKS.find((p) => p.key === state.selectedB2cKey) ?? B2C_PLAYBOOKS[0]!;
  const set = currentB2c.scripts[activeTone];
  const f2f = renderScriptTemplate(set.faceToFace, previewTarget, settings);
  const phone = renderScriptTemplate(set.phone, previewTarget, settings);
  const wa = renderScriptTemplate(set.whatsapp, previewTarget, settings);
  const ghost = renderScriptTemplate(set.ghosting, previewTarget, settings);
  const waHref = previewLead ? buildWhatsAppUrl(previewLead.phone, wa) : '';
  const ghostHref = previewLead ? buildWhatsAppUrl(previewLead.phone, ghost) : '';

  return `
    <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px; padding-bottom:14px; border-bottom:1px solid var(--border);">
      <div class="pill-group">
        ${B2C_PLAYBOOKS.map(
          (p) =>
            `<button type="button" class="pill ${p.key === currentB2c.key ? 'active' : ''}" data-b2c-key="${escAttr(p.key)}">${esc(p.name)}</button>`,
        ).join('')}
      </div>
      <div class="muted" style="font-size:13px;"><strong>Angle:</strong> ${esc(currentB2c.angle)}</div>
      ${renderToneAndPreviewBar(activeTone, leads, previewLead)}
    </div>

    <div class="battlecard-grid">
      ${renderBattlecard('1. Face-to-Face / Cafe Opener', 'Warm Transition + Sandler Upfront Contract', f2f)}
      ${renderBattlecard('2. Phone / Call Opener', 'Calm Direct Introduction', phone)}
      ${renderBattlecard('3. WhatsApp First Touch', 'Curiosity + Value Offer', wa, waHref)}
      ${renderBattlecard('4. Ghosting Revival (3+ Days)', 'Voss No-Oriented Question', ghost, ghostHref)}
    </div>
  `;
}

function renderB2bView(
  templates: ScriptTemplate[],
  current: ScriptTemplate,
  leads: Lead[],
  previewLead: Lead | null,
  previewTarget: Pick<Lead, 'businessName' | 'picName' | 'area' | 'phone'>,
  settings: AdvisorSettings,
  activeTone: ScriptTone,
  state: TemplatesState,
): string {
  const scripts = getPlaybookScripts(
    activeTone,
    current,
    state.tone === null,
    current.key as CategoryKey,
  );
  const walkIn = renderScriptTemplate(scripts.walkIn, previewTarget, settings);
  const gate = renderScriptTemplate(scripts.gatekeeper, previewTarget, settings);
  const pic = renderScriptTemplate(scripts.pic, previewTarget, settings);
  const wa = renderScriptTemplate(scripts.whatsapp, previewTarget, settings);
  const ghost = renderScriptTemplate(scripts.ghosting, previewTarget, settings);

  const waHref = previewLead ? buildWhatsAppUrl(previewLead.phone, wa) : '';
  const ghostHref = previewLead ? buildWhatsAppUrl(previewLead.phone, ghost) : '';

  const topControls = `
    <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px; padding-bottom:14px; border-bottom:1px solid var(--border);">
      <div class="pill-group">
        ${templates
          .map(
            (t) =>
              `<button type="button" class="pill ${t.key === current.key ? 'active' : ''}" data-tmpl-key="${escAttr(t.key)}">${esc(t.name)}</button>`,
          )
          .join('')}
      </div>
      ${renderToneAndPreviewBar(activeTone, leads, previewLead)}
    </div>
  `;

  if (state.editMode) {
    const livePreview = renderScriptTemplate(current[state.activeTab], previewTarget, settings);
    return `
      ${topControls}
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
        <div class="pill-group">
          <button class="pill ${state.activeTab === 'gatekeeper' ? 'active' : ''}" data-tmpl-tab="gatekeeper">Gatekeeper</button>
          <button class="pill ${state.activeTab === 'pic' ? 'active' : ''}" data-tmpl-tab="pic">PIC Opening</button>
          <button class="pill ${state.activeTab === 'whatsapp' ? 'active' : ''}" data-tmpl-tab="whatsapp">WhatsApp</button>
        </div>
        <div class="row-actions">
          <button class="btn btn-secondary btn-xs" id="tmpl-reset-btn">Reset Defaults</button>
          <button class="btn btn-primary btn-sm" id="tmpl-save-btn">Save Custom Script</button>
        </div>
      </div>
      <div class="studio-split">
        <div>
          <textarea class="textarea" id="tmpl-textarea" style="min-height:200px;">${esc(current[state.activeTab])}</textarea>
          <div class="pill-group" style="margin-top:8px;">
            ${VARIABLES.map(
              (v) => `<button type="button" class="pill" data-insert-var="${escAttr(v)}">${esc(v)}</button>`,
            ).join('')}
          </div>
        </div>
        <div class="preview-bubble" id="tmpl-live-preview">${esc(livePreview)}</div>
      </div>
    `;
  }

  return `
    ${topControls}
    <div class="battlecard-grid">
      ${renderBattlecard('1. Physical Walk-In Direct Approach', 'Voss Label + Sandler Upfront Contract', walkIn)}
      ${renderBattlecard('2. Phone Gatekeeper + PIC Opening', 'SPIN Implication & Pattern Interrupt', `GATEKEEPER:\n${gate}\n\nPIC (FIRST 30s):\n${pic}`)}
      ${renderBattlecard('3. WhatsApp First Touch', 'Challenger Commercial Insight', wa, waHref)}
      ${renderBattlecard('4. Ghosting Revival (3+ Days Blue Ticks)', 'Voss No-Oriented Question', ghost, ghostHref)}
    </div>
  `;
}

function renderToneAndPreviewBar(
  activeTone: ScriptTone,
  leads: Lead[],
  previewLead: Lead | null,
): string {
  return `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
      <div class="pill-group">
        ${TONE_LABELS.map(
          (t) =>
            `<button type="button" class="pill ${activeTone === t.key ? 'active' : ''}" data-pb-tone="${escAttr(t.key)}">${esc(t.label)}</button>`,
        ).join('')}
      </div>
      <div style="display:flex; align-items:center; gap:8px;">
        <span class="muted">Preview lead:</span>
        <select class="select" id="tmpl-preview-lead" style="width:auto; max-width:220px; padding:5px 8px; font-size:12.5px;">
          ${
            leads.length === 0
              ? `<option value="">Sample: Klinik Dr. Ahmad</option>`
              : leads
                  .slice(0, 30)
                  .map(
                    (l) =>
                      `<option value="${escAttr(l.id)}" ${previewLead?.id === l.id ? 'selected' : ''}>${esc(l.businessName)}</option>`,
                  )
                  .join('')
          }
        </select>
      </div>
    </div>
  `;
}

function renderBattlecard(
  title: string,
  subtitle: string,
  text: string,
  waHref = '',
): string {
  return `
    <article class="battlecard">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:8px;">
        <div>
          <div style="font-weight:700; font-size:13.5px;">${esc(title)}</div>
          <div class="muted" style="font-size:12px;">${esc(subtitle)}</div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-secondary btn-xs" data-pb-copy="${escAttr(text)}">${iconSvg('copy', 12)} Copy</button>
          ${
            waHref
              ? `<a class="btn btn-success btn-xs" href="${escAttr(safeUrl(waHref))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 12)} Send</a>`
              : ''
          }
        </div>
      </div>
      <div class="script-box">${esc(text)}</div>
    </article>
  `;
}

function renderFrameworksView(): string {
  return `
    <div style="display:flex; flex-direction:column; gap:18px;">
      <p style="font-size:14px; color:var(--text-secondary); max-width:68ch;">
        Read these before field sessions. High-contrast editorial reference preserving the authentic edge of each methodology for Malaysian Takaful conversations.
      </p>
      <div class="framework-grid">
        ${SALES_FRAMEWORKS.map(
          (fw) => `
          <article class="framework-paper">
            <div>
              <div class="focus-eyebrow" style="margin:0;">${esc(fw.author)}</div>
              <h3 style="font-size:18px; margin-top:4px; color:var(--text);">${esc(fw.name)}</h3>
              <div style="font-size:13px; color:var(--text-secondary); margin-top:4px;"><strong>Best for:</strong> ${esc(fw.bestFor)}</div>
            </div>
            <div class="framework-rule">
              <strong>Core Rule:</strong> ${esc(fw.coreRule)}
            </div>
            <div style="display:flex; flex-direction:column; gap:10px;">
              ${fw.steps
                .map(
                  (step) => `
                  <div class="framework-step">
                    <div class="framework-step-title">${esc(step.stage)}</div>
                    <div class="framework-step-desc">${esc(step.principle)}</div>
                    <div class="framework-step-quote">${esc(step.malaysianExample)}</div>
                  </div>
                `,
                )
                .join('')}
            </div>
            <div class="framework-never">
              <strong>Never Do:</strong> ${esc(fw.neverDo)}
            </div>
          </article>
        `,
        ).join('')}
      </div>
    </div>
  `;
}

function bindPlaybookEvents(
  container: HTMLElement,
  templates: ScriptTemplate[],
  current: ScriptTemplate,
  previewTarget: Pick<Lead, 'businessName' | 'picName' | 'area' | 'phone'>,
  settings: AdvisorSettings,
  state: TemplatesState,
  handlers: TemplatesHandlers,
): void {
  container.querySelectorAll<HTMLButtonElement>('[data-pb-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = btn.dataset.pbSec as PlaybookSection | undefined;
      if (sec) handlers.onSectionChange(sec);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-pb-aud]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const aud = btn.dataset.pbAud as PlaybookAudience | undefined;
      if (aud) handlers.onAudienceChange(aud);
    });
  });

  container.querySelector('#tmpl-edit-toggle')?.addEventListener('click', handlers.onToggleEditMode);

  container.querySelectorAll<HTMLButtonElement>('[data-tmpl-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.tmplKey;
      if (key) handlers.onSelectTemplate(key);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-b2c-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.b2cKey;
      if (key) handlers.onSelectB2cKey(key);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-pb-tone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tone = btn.dataset.pbTone as ScriptTone | undefined;
      if (tone) handlers.onSelectTone(tone);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-tmpl-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tmplTab as TemplateTab | undefined;
      if (tab) handlers.onSelectTab(tab);
    });
  });

  container.querySelector<HTMLSelectElement>('#tmpl-preview-lead')?.addEventListener('change', (e) => {
    handlers.onSelectPreviewLead((e.target as HTMLSelectElement).value || null);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-pb-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.pbCopy ?? '').then(
        () => showToast('Script copied'),
        () => showToast('Copy failed'),
      );
    });
  });

  const ta = container.querySelector<HTMLTextAreaElement>('#tmpl-textarea');
  const previewEl = container.querySelector<HTMLElement>('#tmpl-live-preview');
  ta?.addEventListener('input', () => {
    if (previewEl) previewEl.textContent = renderScriptTemplate(ta.value, previewTarget, settings);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-insert-var]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const token = btn.dataset.insertVar ?? '';
      if (!ta) return;
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? ta.value.length;
      ta.value = `${ta.value.slice(0, start)}${token}${ta.value.slice(end)}`;
      ta.selectionStart = ta.selectionEnd = start + token.length;
      ta.focus();
      if (previewEl) previewEl.textContent = renderScriptTemplate(ta.value, previewTarget, settings);
    });
  });

  container.querySelector('#tmpl-save-btn')?.addEventListener('click', () => {
    if (!ta) return;
    void handlers.onSaveTemplate({ ...current, [state.activeTab]: ta.value });
  });

  container.querySelector('#tmpl-add-btn')?.addEventListener('click', () => {
    const name = window.prompt('New playbook name (e.g. "Veterinary Clinic"):')?.trim();
    if (!name) return;
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (templates.some((t) => t.key === key)) {
      showToast('A playbook with that key already exists');
      return;
    }
    void handlers.onAddTemplate({ key, name, gatekeeper: '', pic: '', whatsapp: '' });
  });

  container.querySelector('#tmpl-reset-btn')?.addEventListener('click', () => {
    if (window.confirm('Restore all 9 built-in Malaysian playbooks to defaults?')) {
      void handlers.onResetDefaults();
    }
  });
}

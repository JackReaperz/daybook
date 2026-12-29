import { DEFAULT_TEMPLATES, renderScriptTemplate } from '../data';
import { esc, escAttr, safeUrl } from '../html-utils';
import { buildWhatsAppUrl } from '../services/phone';
import type { AdvisorSettings, Lead, ScriptTemplate } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export type TemplateTab = 'gatekeeper' | 'pic' | 'whatsapp';

export interface TemplatesState {
  selectedKey: string;
  activeTab: TemplateTab;
  previewLeadId: string | null;
}

export interface TemplatesHandlers {
  onSelectTemplate: (key: string) => void;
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

const SAMPLE_PREVIEW_LEAD: Pick<Lead, 'businessName' | 'picName' | 'area' | 'phone'> = {
  businessName: 'Klinik Dr. Ahmad',
  picName: 'Dr. Ahmad',
  area: 'Wangsa Maju',
  phone: '',
};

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

  const previewLead =
    leads.find((l) => l.id === state.previewLeadId) ?? leads[0] ?? null;
  const activePreviewSource = previewLead ?? SAMPLE_PREVIEW_LEAD;
  const renderedPreview = renderScriptTemplate(
    current[state.activeTab],
    activePreviewSource,
    settings,
  );
  const waHref = previewLead ? buildWhatsAppUrl(previewLead.phone, renderedPreview) : '';

  container.innerHTML = `
    <div class="templates-grid">
      <aside class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Playbooks (${esc(templates.length)})</h2>
          <button class="btn btn-primary btn-xs" id="tmpl-add-btn">+ New</button>
        </div>
        <div style="padding:8px;">
          ${templates
            .map(
              (t) => `
              <button
                class="nav-item ${t.key === current.key ? 'active' : ''}"
                data-tmpl-key="${escAttr(t.key)}"
                style="margin-bottom:2px;"
              >
                ${esc(t.name)}
              </button>
            `,
            )
            .join('')}
        </div>
      </aside>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">${esc(current.name)} Playbook</h2>
            <div class="muted">Edit script on the left, test live rendered copy on the right.</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-secondary btn-xs" id="tmpl-reset-btn">Reset Defaults</button>
            <button class="btn btn-primary btn-sm" id="tmpl-save-btn">Save Script</button>
          </div>
        </div>

        <div class="tab-bar">
          <button class="tab-btn ${state.activeTab === 'gatekeeper' ? 'active' : ''}" data-tmpl-tab="gatekeeper">1. Gatekeeper</button>
          <button class="tab-btn ${state.activeTab === 'pic' ? 'active' : ''}" data-tmpl-tab="pic">2. PIC Opening</button>
          <button class="tab-btn ${state.activeTab === 'whatsapp' ? 'active' : ''}" data-tmpl-tab="whatsapp">3. WhatsApp</button>
        </div>

        <div class="panel-body">
          <div class="studio-split">
            <div>
              <div class="section-label">Script Template</div>
              <textarea class="textarea" id="tmpl-textarea" style="min-height:220px;">${esc(current[state.activeTab])}</textarea>
              <div style="margin-top:10px;">
                <div class="muted" style="margin-bottom:6px;">Insert variable at cursor:</div>
                <div class="pill-group">
                  ${VARIABLES.map(
                    (v) => `<button type="button" class="pill" data-insert-var="${escAttr(v)}">${esc(v)}</button>`,
                  ).join('')}
                </div>
              </div>
            </div>

            <div>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px;">
                <span class="section-label" style="margin:0;">Live Preview</span>
                <select class="select" id="tmpl-preview-lead" style="width:auto; max-width:220px; padding:4px 8px; font-size:12px;">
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
              <div class="preview-bubble" id="tmpl-live-preview">${esc(renderedPreview)}</div>
              <div class="row-actions" style="margin-top:10px;">
                <button type="button" class="btn btn-secondary btn-sm" id="tmpl-copy-preview">
                  ${iconSvg('copy', 14)} Copy Rendered
                </button>
                ${
                  waHref
                    ? `<a class="btn btn-success btn-sm" id="tmpl-wa-preview" href="${escAttr(safeUrl(waHref))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 14)} Send via WhatsApp</a>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-tmpl-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.tmplKey;
      if (key) handlers.onSelectTemplate(key);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-tmpl-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tmplTab as TemplateTab | undefined;
      if (tab) handlers.onSelectTab(tab);
    });
  });

  container.querySelector<HTMLSelectElement>('#tmpl-preview-lead')?.addEventListener('change', (e) => {
    const val = (e.target as HTMLSelectElement).value || null;
    handlers.onSelectPreviewLead(val);
  });

  const ta = container.querySelector<HTMLTextAreaElement>('#tmpl-textarea');
  const previewEl = container.querySelector<HTMLElement>('#tmpl-live-preview');

  const syncPreview = () => {
    if (!ta || !previewEl) return;
    const live = renderScriptTemplate(ta.value, activePreviewSource, settings);
    previewEl.textContent = live;
    const waLink = container.querySelector<HTMLAnchorElement>('#tmpl-wa-preview');
    if (waLink && previewLead) {
      waLink.href = safeUrl(buildWhatsAppUrl(previewLead.phone, live));
    }
  };

  ta?.addEventListener('input', syncPreview);

  container.querySelectorAll<HTMLButtonElement>('[data-insert-var]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const token = btn.dataset.insertVar ?? '';
      if (!ta) return;
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? ta.value.length;
      ta.value = `${ta.value.slice(0, start)}${token}${ta.value.slice(end)}`;
      ta.selectionStart = ta.selectionEnd = start + token.length;
      ta.focus();
      syncPreview();
    });
  });

  container.querySelector('#tmpl-copy-preview')?.addEventListener('click', () => {
    const text = previewEl?.textContent ?? '';
    navigator.clipboard?.writeText(text).then(
      () => showToast('Rendered script copied'),
      () => showToast('Copy failed - copy manually'),
    );
  });

  container.querySelector('#tmpl-save-btn')?.addEventListener('click', () => {
    if (!ta) return;
    void handlers.onSaveTemplate({
      ...current,
      [state.activeTab]: ta.value,
    });
  });

  container.querySelector('#tmpl-add-btn')?.addEventListener('click', () => {
    const name = window.prompt('New playbook name (e.g. "Veterinary Clinic"):')?.trim();
    if (!name) return;
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (templates.some((t) => t.key === key)) {
      showToast('A playbook with that key already exists');
      return;
    }
    void handlers.onAddTemplate({
      key,
      name,
      gatekeeper: '',
      pic: '',
      whatsapp: '',
    });
  });

  container.querySelector('#tmpl-reset-btn')?.addEventListener('click', () => {
    if (window.confirm('Restore all 9 built-in Malaysian playbooks to defaults?')) {
      void handlers.onResetDefaults();
    }
  });
}

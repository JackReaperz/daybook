import { DEFAULT_TEMPLATES } from '../data';
import { esc, escAttr } from '../html-utils';
import type { ScriptTemplate } from '../types';
import { showToast } from './toast';

export type TemplateTab = 'gatekeeper' | 'pic' | 'whatsapp';

export interface TemplatesState {
  selectedKey: string;
  activeTab: TemplateTab;
}

export interface TemplatesHandlers {
  onSelectTemplate: (key: string) => void;
  onSelectTab: (tab: TemplateTab) => void;
  onSaveTemplate: (template: ScriptTemplate) => Promise<void>;
  onAddTemplate: (template: ScriptTemplate) => Promise<void>;
  onResetDefaults: () => Promise<void>;
}

const VARIABLES = [
  '[Nama]',
  '[Name]',
  '[Nama Klinik]',
  '[Business Name]',
  '[Advisor Name]',
  '[Agency Name]',
  '[Your number]',
];

export function renderTemplates(
  container: HTMLElement,
  templates: ScriptTemplate[],
  state: TemplatesState,
  handlers: TemplatesHandlers,
): void {
  const current =
    templates.find((t) => t.key === state.selectedKey) ?? templates[0] ?? DEFAULT_TEMPLATES[0];

  if (!current) return;

  container.innerHTML = `
    <div class="templates-grid">
      <aside class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Categories</h2>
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
          <h2 class="panel-title">${esc(current.name)}</h2>
          <div class="row-actions">
            <button class="btn btn-secondary btn-xs" id="tmpl-reset-btn">Reset Defaults</button>
            <button class="btn btn-primary btn-sm" id="tmpl-save-btn">Save Script</button>
          </div>
        </div>
        <div class="tab-bar">
          <button class="tab-btn ${state.activeTab === 'gatekeeper' ? 'active' : ''}" data-tmpl-tab="gatekeeper">Gatekeeper</button>
          <button class="tab-btn ${state.activeTab === 'pic' ? 'active' : ''}" data-tmpl-tab="pic">PIC Opening</button>
          <button class="tab-btn ${state.activeTab === 'whatsapp' ? 'active' : ''}" data-tmpl-tab="whatsapp">WhatsApp</button>
        </div>
        <div class="panel-body">
          <textarea class="textarea" id="tmpl-textarea" style="min-height:220px;">${esc(current[state.activeTab])}</textarea>
          <div style="margin-top:12px;">
            <div class="muted" style="margin-bottom:6px;">Click a variable to insert at cursor:</div>
            <div class="pill-group">
              ${VARIABLES.map(
                (v) => `<button type="button" class="pill" data-insert-var="${escAttr(v)}">${esc(v)}</button>`,
              ).join('')}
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

  const ta = container.querySelector<HTMLTextAreaElement>('#tmpl-textarea');

  container.querySelectorAll<HTMLButtonElement>('[data-insert-var]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const token = btn.dataset.insertVar ?? '';
      if (!ta) return;
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? ta.value.length;
      ta.value = `${ta.value.slice(0, start)}${token}${ta.value.slice(end)}`;
      ta.selectionStart = ta.selectionEnd = start + token.length;
      ta.focus();
    });
  });

  container.querySelector('#tmpl-save-btn')?.addEventListener('click', () => {
    if (!ta) return;
    const updated: ScriptTemplate = {
      ...current,
      [state.activeTab]: ta.value,
    };
    void handlers.onSaveTemplate(updated);
  });

  container.querySelector('#tmpl-add-btn')?.addEventListener('click', () => {
    const name = window.prompt('New template name (e.g. "Veterinary Clinic"):')?.trim();
    if (!name) return;
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (templates.some((t) => t.key === key)) {
      showToast('A template with that key already exists');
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
    if (window.confirm('Reset built-in templates back to defaults?')) {
      void handlers.onResetDefaults();
    }
  });
}

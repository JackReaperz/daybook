import { BUSINESS_CATEGORIES } from '../data';
import { PATCH_NOTES } from '../data/patch-notes';
import { esc, escAttr } from '../html-utils';
import { forceRefreshApp } from '../services/updater';
import { APP_VERSION } from '../version';
import {
  CSV_TARGET_FIELDS,
  detectCsvColumnMapping,
  mapCsvRowsToLeads,
  parseCsvText,
  type CsvColumnMapping,
  type CsvTargetField,
} from '../services/csv';
import type { NewLeadInput } from '../services/leads';
import type { CategoryKey } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export function openAddLeadModal(
  backdrop: HTMLElement,
  onSubmit: (input: NewLeadInput) => Promise<void>,
): void {
  backdrop.classList.add('open');
  backdrop.innerHTML = `
    <div class="modal-card">
      <div class="panel-head">
        <h2 class="panel-title">Add New Lead</h2>
        <button class="btn btn-secondary btn-icon" id="modal-close" aria-label="Close">
          ${iconSvg('close', 16)}
        </button>
      </div>
      <form class="panel-body" id="add-lead-form">
        <div class="form-grid">
          <div class="form-field full">
            <label class="field-label" for="al-biz">Business Name *</label>
            <input class="input" id="al-biz" required placeholder="e.g. Klinik Dr. Ahmad" />
          </div>
          <div class="form-field">
            <label class="field-label" for="al-cat">Category</label>
            <select class="select" id="al-cat">
              ${BUSINESS_CATEGORIES.map(
                (c) => `<option value="${escAttr(c.key)}">${esc(c.name)}</option>`,
              ).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="field-label" for="al-area">Area / Town</label>
            <input class="input" id="al-area" placeholder="e.g. Wangsa Maju, KL" />
          </div>
          <div class="form-field">
            <label class="field-label" for="al-phone">Phone</label>
            <input class="input" id="al-phone" placeholder="03-0000 0000" />
          </div>
          <div class="form-field">
            <label class="field-label" for="al-pic">PIC Name</label>
            <input class="input" id="al-pic" placeholder="e.g. Encik Farid" />
          </div>
          <div class="form-field">
            <label class="field-label" for="al-email">Email</label>
            <input class="input" id="al-email" type="email" placeholder="contact@example.com" />
          </div>
          <div class="form-field">
            <label class="field-label" for="al-website">Website</label>
            <input class="input" id="al-website" placeholder="https://..." />
          </div>
          <div class="form-field full">
            <label class="field-label" for="al-address">Address</label>
            <input class="input" id="al-address" placeholder="Street address" />
          </div>
          <div class="form-field full">
            <label class="field-label" for="al-notes">Notes</label>
            <textarea class="textarea" id="al-notes" placeholder="Context before first call..."></textarea>
          </div>
        </div>
        <div class="row-actions" style="margin-top:14px;">
          <button type="submit" class="btn btn-primary btn-sm">Add to Pipeline</button>
          <button type="button" class="btn btn-secondary btn-sm" id="modal-cancel">Cancel</button>
        </div>
      </form>
    </div>
  `;

  const close = () => {
    backdrop.classList.remove('open');
    backdrop.innerHTML = '';
  };

  backdrop.querySelector('#modal-close')?.addEventListener('click', close);
  backdrop.querySelector('#modal-cancel')?.addEventListener('click', close);

  backdrop.querySelector<HTMLFormElement>('#add-lead-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = (id: string) =>
      backdrop.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(`#${id}`)
        ?.value.trim() ?? '';

    await onSubmit({
      businessName: val('al-biz'),
      category: (val('al-cat') as CategoryKey) || 'other',
      area: val('al-area'),
      phone: val('al-phone'),
      picName: val('al-pic'),
      email: val('al-email'),
      website: val('al-website'),
      address: val('al-address'),
      notes: val('al-notes'),
      source: 'manual',
    });
    close();
  });
}

const FIELD_LABELS: Record<CsvTargetField, string> = {
  businessName: 'Business Name *',
  picName: 'PIC Name',
  phone: 'Phone',
  email: 'Email',
  address: 'Address',
  area: 'Area / Town',
  category: 'Category',
  stage: 'Stage',
  notes: 'Notes',
  website: 'Website',
  mapsUrl: 'Maps URL',
};

export function openCsvImportModal(
  backdrop: HTMLElement,
  onImport: (inputs: NewLeadInput[]) => Promise<{ added: number; skipped: number }>,
): void {
  let parsedRows: Record<string, string>[] = [];
  let headers: string[] = [];
  let mapping: CsvColumnMapping = {};
  let defaultCategory: CategoryKey = 'other';

  const close = () => {
    backdrop.classList.remove('open');
    backdrop.innerHTML = '';
  };

  const render = () => {
    backdrop.classList.add('open');
    backdrop.innerHTML = `
      <div class="modal-card">
        <div class="panel-head">
          <h2 class="panel-title">Import Leads from CSV</h2>
          <button class="btn btn-secondary btn-icon" id="csv-close" aria-label="Close">
            ${iconSvg('close', 16)}
          </button>
        </div>
        <div class="panel-body">
          <div class="form-field" style="margin-bottom:14px;">
            <label class="field-label" for="csv-file">Upload CSV file (MOH/CKAPS clinic list, Foursquare Places, or spreadsheet)</label>
            <input class="input" type="file" id="csv-file" accept=".csv,text/csv" />
          </div>

          ${
            headers.length > 0
              ? `
                <div class="muted" style="margin-bottom:10px;">
                  Detected <strong>${esc(parsedRows.length)}</strong> rows and <strong>${esc(headers.length)}</strong> columns. Map columns below:
                </div>
                <div class="form-grid" style="margin-bottom:14px;">
                  ${CSV_TARGET_FIELDS.map(
                    (field) => `
                    <div class="form-field">
                      <label class="field-label" for="map-${escAttr(field)}">${esc(FIELD_LABELS[field])}</label>
                      <select class="select" id="map-${escAttr(field)}" data-csv-map="${escAttr(field)}">
                        <option value="">(Skip)</option>
                        ${headers
                          .map(
                            (h) =>
                              `<option value="${escAttr(h)}" ${mapping[field] === h ? 'selected' : ''}>${esc(h)}</option>`,
                          )
                          .join('')}
                      </select>
                    </div>
                  `,
                  ).join('')}
                  <div class="form-field">
                    <label class="field-label" for="csv-def-cat">Default Category (if blank)</label>
                    <select class="select" id="csv-def-cat">
                      ${BUSINESS_CATEGORIES.map(
                        (c) =>
                          `<option value="${escAttr(c.key)}" ${defaultCategory === c.key ? 'selected' : ''}>${esc(c.name)}</option>`,
                      ).join('')}
                    </select>
                  </div>
                </div>
                <div class="row-actions">
                  <button class="btn btn-primary btn-sm" id="csv-run-import">Import & Deduplicate (${esc(parsedRows.length)} rows)</button>
                  <button class="btn btn-secondary btn-sm" id="csv-cancel">Cancel</button>
                </div>
              `
              : `<p class="muted">Select a .csv file to map columns and preview before importing.</p>`
          }
        </div>
      </div>
    `;

    backdrop.querySelector('#csv-close')?.addEventListener('click', close);
    backdrop.querySelector('#csv-cancel')?.addEventListener('click', close);

    backdrop.querySelector<HTMLInputElement>('#csv-file')?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      const parsed = parseCsvText(text);
      headers = parsed.headers;
      parsedRows = parsed.rows;
      mapping = detectCsvColumnMapping(headers);
      render();
    });

    backdrop.querySelectorAll<HTMLSelectElement>('[data-csv-map]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const field = sel.dataset.csvMap as CsvTargetField | undefined;
        if (!field) return;
        mapping[field] = sel.value || undefined;
      });
    });

    backdrop.querySelector<HTMLSelectElement>('#csv-def-cat')?.addEventListener('change', (e) => {
      defaultCategory = (e.target as HTMLSelectElement).value as CategoryKey;
    });

    backdrop.querySelector('#csv-run-import')?.addEventListener('click', async () => {
      if (!mapping.businessName) {
        showToast('Please map the Business Name column first');
        return;
      }
      const inputs = mapCsvRowsToLeads(parsedRows, mapping, defaultCategory);
      const res = await onImport(inputs);
      showToast(`Imported ${res.added} new leads (${res.skipped} duplicates skipped)`);
      close();
    });
  };

  render();
}

export function openPatchNotesModal(backdrop: HTMLElement): void {
  backdrop.classList.add('open');
  backdrop.innerHTML = `
    <div class="modal-card">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Daybook Patch Notes</h2>
          <div class="muted">Running v${esc(APP_VERSION)}</div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-secondary btn-xs" id="pn-force-refresh" title="Clear cache and load latest build">
            ${iconSvg('reset', 12)} Force Refresh
          </button>
          <button class="btn btn-secondary btn-icon" id="pn-close" aria-label="Close">
            ${iconSvg('close', 16)}
          </button>
        </div>
      </div>
      <div class="panel-body" style="display:flex; flex-direction:column; gap:18px;">
        ${PATCH_NOTES.map(
          (rel) => `
          <article style="padding-bottom:16px; border-bottom:1px solid var(--border);">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
              <h3 style="font-size:15px;">Patch v${esc(rel.version)} - "${esc(rel.title)}"</h3>
              <span class="badge">${esc(rel.date)}</span>
            </div>
            ${
              rel.added?.length
                ? `<div class="section-label" style="margin-top:8px;">New & Improved</div>
                   <ul style="padding-left:18px; font-size:13px;">
                     ${rel.added.map((item) => `<li style="margin-bottom:4px;">${esc(item)}</li>`).join('')}
                   </ul>`
                : ''
            }
            ${
              rel.fixed?.length
                ? `<div class="section-label" style="margin-top:10px;">Fixed</div>
                   <ul style="padding-left:18px; font-size:13px;">
                     ${rel.fixed.map((item) => `<li style="margin-bottom:4px;">${esc(item)}</li>`).join('')}
                   </ul>`
                : ''
            }
            ${
              rel.qol?.length
                ? `<div class="section-label" style="margin-top:10px;">Quality of Life</div>
                   <ul style="padding-left:18px; font-size:13px;">
                     ${rel.qol.map((item) => `<li style="margin-bottom:4px;">${esc(item)}</li>`).join('')}
                   </ul>`
                : ''
            }
            ${
              rel.underTheHood
                ? `<p class="muted" style="margin-top:8px; font-style:italic;">Under the Hood: ${esc(rel.underTheHood)}</p>`
                : ''
            }
          </article>
        `,
        ).join('')}
      </div>
    </div>
  `;

  backdrop.querySelector('#pn-force-refresh')?.addEventListener('click', () => {
    void forceRefreshApp();
  });

  backdrop.querySelector('#pn-close')?.addEventListener('click', () => {
    backdrop.classList.remove('open');
    backdrop.innerHTML = '';
  });
}

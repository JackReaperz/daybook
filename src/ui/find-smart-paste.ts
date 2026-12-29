import { BUSINESS_CATEGORIES } from '../data';
import { esc, escAttr } from '../html-utils';
import { findDuplicate } from '../services/dedupe';
import { normalizeMyPhone } from '../services/phone';
import { parseSmartPaste } from '../services/smart-paste';
import type { CategoryKey, Lead } from '../types';
import type { FindHandlers, FindState } from './find';
import { showToast } from './toast';

export function renderSmartPasteTab(
  body: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  const draft = state.smartPasteDraft;
  const dup = draft
    ? findDuplicate(
        {
          businessName: draft.businessName,
          area: draft.area ?? '',
          phone: draft.phone ?? '',
          phoneNormalized: normalizeMyPhone(draft.phone ?? '').e164,
          dedupeKey: '',
        },
        existingLeads,
      )
    : null;

  body.innerHTML = `
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:16px;">
      <div>
        <div class="section-label">1. Paste Google Maps Highlight / Facebook About / Website Text</div>
        <textarea
          class="textarea"
          id="sp-raw"
          style="min-height:220px;"
          placeholder="Highlight and copy any Google Maps business panel (including ratings, address, wa.me links, Plus Codes) and paste here..."
        >${esc(state.smartPasteRaw)}</textarea>
        <div class="row-actions" style="margin-top:10px;">
          <button class="btn btn-primary btn-sm" id="sp-extract-btn">Extract Details</button>
          <button class="btn btn-secondary btn-sm" id="sp-clear-btn">Clear</button>
        </div>
      </div>

      <div>
        <div class="section-label">2. Verify & Save to Pipeline</div>
        ${
          draft
            ? `
              ${
                dup
                  ? `<div style="padding:8px 10px; margin-bottom:10px; border-radius:6px; background:var(--warm-soft); color:var(--warm); font-size:12.5px;">
                      Possible duplicate of <strong>${esc(dup.existing.businessName)}</strong> (matched by ${esc(dup.reason)}).
                    </div>`
                  : ''
              }
              <form id="sp-save-form" class="form-grid">
                <div class="form-field full">
                  <label class="field-label" for="sp-biz">Business Name *</label>
                  <input class="input" id="sp-biz" required value="${escAttr(draft.businessName)}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-pic">PIC Name</label>
                  <input class="input" id="sp-pic" value="${escAttr(draft.picName ?? '')}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-cat">Category</label>
                  <select class="select" id="sp-cat">
                    ${BUSINESS_CATEGORIES.map(
                      (c) => `<option value="${escAttr(c.key)}" ${draft.category === c.key ? 'selected' : ''}>${esc(c.name)}</option>`,
                    ).join('')}
                  </select>
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-phone">Phone</label>
                  <input class="input" id="sp-phone" value="${escAttr(draft.phone ?? '')}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-email">Email</label>
                  <input class="input" id="sp-email" value="${escAttr(draft.email ?? '')}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-area">Area</label>
                  <input class="input" id="sp-area" value="${escAttr(draft.area ?? '')}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-web">Website</label>
                  <input class="input" id="sp-web" value="${escAttr(draft.website ?? '')}" />
                </div>
                <div class="form-field full">
                  <label class="field-label" for="sp-addr">Address</label>
                  <input class="input" id="sp-addr" value="${escAttr(draft.address ?? '')}" />
                </div>
                <div class="form-field full">
                  <button type="submit" class="btn btn-primary btn-sm">Save to Pipeline</button>
                </div>
              </form>
            `
            : `<p class="muted">Paste any Google Maps listing or website text on the left and click Extract Details. Automatically strips Maps UI noise, extracts wa.me numbers, Malaysian addresses, area, and category.</p>`
        }
      </div>
    </div>
  `;

  body.querySelector('#sp-extract-btn')?.addEventListener('click', () => {
    const raw = body.querySelector<HTMLTextAreaElement>('#sp-raw')?.value ?? '';
    state.smartPasteRaw = raw;
    if (!raw.trim()) {
      showToast('Paste some text first');
      return;
    }
    state.smartPasteDraft = parseSmartPaste(raw);
    handlers.onStateChange();
  });

  body.querySelector('#sp-clear-btn')?.addEventListener('click', () => {
    state.smartPasteRaw = '';
    state.smartPasteDraft = null;
    handlers.onStateChange();
  });

  body.querySelector<HTMLFormElement>('#sp-save-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = (id: string) =>
      body.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)?.value.trim() ?? '';
    await handlers.onAddSingleLead({
      businessName: val('sp-biz'),
      picName: val('sp-pic'),
      category: (val('sp-cat') as CategoryKey) || 'other',
      phone: val('sp-phone'),
      email: val('sp-email'),
      area: val('sp-area'),
      website: val('sp-web'),
      address: val('sp-addr'),
      source: 'smart-paste',
    });
    state.smartPasteRaw = '';
    state.smartPasteDraft = null;
    handlers.onStateChange();
  });
}

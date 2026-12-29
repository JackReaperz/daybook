import {
  BUSINESS_CATEGORIES,
  PIPELINE_STAGES,
  getPrepKitForCategory,
  renderScriptTemplate,
} from '../data';
import { esc, escAttr, safeUrl } from '../html-utils';
import {
  generateCalendarIcs,
  generateVCard,
  triggerFileDownload,
} from '../services/exports';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import type {
  AdvisorSettings,
  CategoryKey,
  Lead,
  LeadSource,
  LeadStage,
  ScriptTemplate,
} from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export interface DrawerHandlers {
  onClose: () => void;
  onSave: (leadId: string, patch: Partial<Omit<Lead, 'id' | 'createdAt'>>) => Promise<void>;
  onStageChange: (leadId: string, stage: LeadStage) => Promise<void>;
  onDelete: (leadId: string) => Promise<void>;
}

const LEAD_SOURCES: LeadSource[] = ['osm', 'csv', 'smart-paste', 'manual', 'import'];

export function renderLeadDrawer(
  drawerEl: HTMLElement,
  lead: Lead | null,
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
  handlers: DrawerHandlers,
): void {
  if (!lead) {
    drawerEl.classList.remove('open');
    drawerEl.innerHTML = '';
    return;
  }

  drawerEl.classList.add('open');

  const tmpl =
    templates.find((t) => t.key === lead.category) ??
    templates.find((t) => t.key === 'other') ??
    templates[0];

  const gateScript = tmpl ? renderScriptTemplate(tmpl.gatekeeper, lead, settings) : '';
  const picScript = tmpl ? renderScriptTemplate(tmpl.pic, lead, settings) : '';
  const waScript = tmpl ? renderScriptTemplate(tmpl.whatsapp, lead, settings) : '';

  const normPhone = normalizeMyPhone(lead.phone);
  const waHref = buildWhatsAppUrl(lead.phone, waScript);
  const prep = getPrepKitForCategory(lead.category);

  const googleEmailUrl = `https://www.google.com/search?q=${encodeURIComponent(`"${lead.businessName}" Malaysia email`)}`;
  const googlePhoneUrl = `https://www.google.com/search?q=${encodeURIComponent(`"${lead.businessName}" ${lead.area || 'Malaysia'} phone`)}`;
  const facebookUrl = `https://www.google.com/search?q=${encodeURIComponent(`"${lead.businessName}" site:facebook.com`)}`;
  const linkedinUrl = `https://www.google.com/search?q=${encodeURIComponent(`"${lead.businessName}" site:linkedin.com`)}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.businessName} ${lead.area || 'Malaysia'}`.trim())}`;

  const defaultAppt = new Date(Date.now() + 86_400_000);
  defaultAppt.setHours(10, 0, 0, 0);
  const defaultApptVal = new Date(
    defaultAppt.getTime() - defaultAppt.getTimezoneOffset() * 60_000,
  )
    .toISOString()
    .slice(0, 16);

  drawerEl.innerHTML = `
    <div class="drawer-head">
      <div style="min-width:0;">
        <h2 style="font-size:18px; line-height:1.25;">${esc(lead.businessName)}</h2>
        <div class="muted">${esc(lead.area || 'Malaysia')} · Source: ${esc(lead.source)}</div>
      </div>
      <button class="btn btn-secondary btn-icon" id="drawer-close" aria-label="Close drawer">
        ${iconSvg('close', 16)}
      </button>
    </div>

    <div class="drawer-body">
      <div class="drawer-section">
        <div class="row-actions" style="margin-bottom:12px;">
          ${
            normPhone.telHref
              ? `<a class="btn btn-primary btn-sm" href="${escAttr(safeUrl(normPhone.telHref))}">${iconSvg('phone', 14)} Call</a>`
              : `<a class="btn btn-primary btn-sm" href="${escAttr(googlePhoneUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 14)} Find Phone</a>`
          }
          ${
            waHref
              ? `<a class="btn btn-success btn-sm" href="${escAttr(safeUrl(waHref))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 14)} WhatsApp</a>`
              : `<button class="btn btn-secondary btn-sm" disabled>${iconSvg('whatsapp', 14)} WhatsApp</button>`
          }
          <a class="btn btn-secondary btn-sm" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 14)} Google Maps</a>
        </div>

        <div id="drawer-ics-box" style="display:none; margin-bottom:12px; padding:10px; border:1px solid var(--border); border-radius:8px; background:var(--surface-subtle);">
          <div class="form-grid">
            <div class="form-field">
              <label class="field-label" for="ics-start">Appointment Date & Time</label>
              <input class="input" type="datetime-local" id="ics-start" value="${escAttr(defaultApptVal)}" />
            </div>
            <div class="form-field">
              <label class="field-label" for="ics-dur">Duration (mins)</label>
              <select class="select" id="ics-dur">
                <option value="20">20 mins</option>
                <option value="30" selected>30 mins</option>
                <option value="45">45 mins</option>
                <option value="60">60 mins</option>
              </select>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" id="drawer-ics-download" style="margin-top:8px;">
            Download Calendar Event (.ics)
          </button>
        </div>

        <div class="section-label">Pipeline Stage</div>
        <div class="pill-group">
          ${PIPELINE_STAGES.map(
            (s) => `
              <button class="pill ${lead.stage === s.key ? 'active' : ''}" data-drawer-stage="${escAttr(s.key)}">
                ${esc(s.label)}
              </button>
            `,
          ).join('')}
        </div>
      </div>

      <div class="drawer-section">
        <div class="section-label">OSINT Quick Lookup</div>
        <div class="row-actions">
          <a class="btn btn-secondary btn-xs" href="${escAttr(googleEmailUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 12)} Email Search</a>
          <a class="btn btn-secondary btn-xs" href="${escAttr(facebookUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 12)} Facebook</a>
          <a class="btn btn-secondary btn-xs" href="${escAttr(linkedinUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 12)} LinkedIn</a>
          <a class="btn btn-secondary btn-xs" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 12)} Google Maps</a>
        </div>
      </div>

      <form class="drawer-section" id="drawer-edit-form">
        <div class="section-label">Lead Details (All Fields Editable)</div>
        <div class="form-grid">
          <div class="form-field full">
            <label class="field-label" for="df-businessName">Business Name</label>
            <input class="input" id="df-businessName" required value="${escAttr(lead.businessName)}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-picName">PIC Name</label>
            <input class="input" id="df-picName" value="${escAttr(lead.picName)}" placeholder="e.g. Dr. Ahmad" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-category">Category</label>
            <select class="select" id="df-category">
              ${BUSINESS_CATEGORIES.map(
                (cat) =>
                  `<option value="${escAttr(cat.key)}" ${lead.category === cat.key ? 'selected' : ''}>${esc(cat.name)}</option>`,
              ).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="field-label" for="df-phone">
              <span>Phone</span>
              ${
                !lead.phone
                  ? `<a href="${escAttr(googlePhoneUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-size:11px;">Search Google</a>`
                  : ''
              }
            </label>
            <input class="input" id="df-phone" value="${escAttr(lead.phone)}" placeholder="03-0000 0000" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-email">
              <span>Email</span>
              ${
                !lead.email
                  ? `<a href="${escAttr(googleEmailUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-size:11px;">Search Google</a>`
                  : ''
              }
            </label>
            <input class="input" id="df-email" type="email" value="${escAttr(lead.email)}" placeholder="contact@example.com" />
          </div>
          <div class="form-field full">
            <label class="field-label" for="df-address">Address</label>
            <input class="input" id="df-address" value="${escAttr(lead.address)}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-area">Area / Town</label>
            <input class="input" id="df-area" value="${escAttr(lead.area)}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-source">Source</label>
            <select class="select" id="df-source">
              ${LEAD_SOURCES.map(
                (src) =>
                  `<option value="${escAttr(src)}" ${lead.source === src ? 'selected' : ''}>${esc(src)}</option>`,
              ).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="field-label" for="df-lat">Latitude</label>
            <input class="input" id="df-lat" type="number" step="any" value="${escAttr(lead.lat ?? '')}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-lng">Longitude</label>
            <input class="input" id="df-lng" type="number" step="any" value="${escAttr(lead.lng ?? '')}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-website">Website</label>
            <input class="input" id="df-website" value="${escAttr(lead.website)}" placeholder="https://..." />
          </div>
          <div class="form-field">
            <label class="field-label" for="df-mapsUrl">Google Maps URL</label>
            <input class="input" id="df-mapsUrl" value="${escAttr(lead.mapsUrl)}" />
          </div>
          <div class="form-field full">
            <label class="field-label" for="df-lastContact">Last Contact</label>
            <input class="input" id="df-lastContact" type="datetime-local" value="${escAttr(toLocalDatetimeValue(lead.lastContact))}" />
          </div>
          <div class="form-field full">
            <label class="field-label" for="df-notes">Notes</label>
            <textarea class="textarea" id="df-notes" placeholder="Call notes, objections, next steps...">${esc(lead.notes)}</textarea>
          </div>
        </div>
        <div class="row-actions" style="margin-top:12px;">
          <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
          <button type="button" class="btn btn-danger btn-sm" id="drawer-delete">${iconSvg('trash', 14)} Delete Lead</button>
        </div>
      </form>

      <div class="drawer-section">
        <div class="section-label">Call & WhatsApp Scripts</div>
        ${renderScriptBlock('Gatekeeper Script', gateScript, 'gate')}
        ${renderScriptBlock('PIC Opening (First 30s)', picScript, 'pic')}
        ${renderScriptBlock('WhatsApp Follow-Up', waScript, 'wa')}
      </div>

      <div class="drawer-section">
        <div class="section-label">Meeting Prep Kit · ${esc(prep.framework)}</div>
        <p style="font-weight:600; font-size:12.5px; margin-bottom:6px;">Likely Pain Points</p>
        <ul style="padding-left:18px; margin-bottom:12px; font-size:13px;">
          ${prep.painPoints.map((p) => `<li style="margin-bottom:4px;">${esc(p)}</li>`).join('')}
        </ul>
        <p style="font-weight:600; font-size:12.5px; margin-bottom:6px;">Product Angle</p>
        <ul style="padding-left:18px; margin-bottom:12px; font-size:13px;">
          ${prep.productAngle.map((p) => `<li style="margin-bottom:4px;">${esc(p)}</li>`).join('')}
        </ul>
        <p style="font-weight:600; font-size:12.5px; margin-bottom:6px;">Ranked Questions (click to check off)</p>
        ${prep.questions
          .map(
            (q) => `
            <div class="prep-q" data-prep-q>
              <div style="font-weight:600; font-size:13px;">#${esc(q.rank)} ${esc(q.text)}</div>
              <div class="muted" style="margin-top:2px;">${esc(q.why)}</div>
            </div>
          `,
          )
          .join('')}
        <p style="font-weight:600; font-size:12.5px; margin:12px 0 6px;">Objection Responses</p>
        <ul style="padding-left:18px; font-size:13px;">
          ${prep.objections.map((o) => `<li style="margin-bottom:4px;">${esc(o)}</li>`).join('')}
        </ul>
      </div>

      <div class="drawer-section">
        <div class="section-label">Offline Export Tools</div>
        <div class="row-actions">
          <button class="btn btn-secondary btn-xs" id="drawer-vcf">${iconSvg('vcard', 12)} Save Contact (.vcf)</button>
          <button class="btn btn-secondary btn-xs" id="drawer-ics-toggle">${iconSvg('calendar', 12)} Add to Calendar (.ics)</button>
        </div>
      </div>
    </div>
  `;

  drawerEl.querySelector('#drawer-close')?.addEventListener('click', handlers.onClose);

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-drawer-stage]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const stage = btn.dataset.drawerStage as LeadStage | undefined;
      if (stage) void handlers.onStageChange(lead.id, stage);
    });
  });

  drawerEl.querySelector('#drawer-vcf')?.addEventListener('click', () => {
    const vcf = generateVCard(lead);
    const slug = lead.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'contact';
    triggerFileDownload(vcf, `${slug}.vcf`, 'text/vcard;charset=utf-8');
    showToast('Contact (.vcf) downloaded');
  });

  drawerEl.querySelector('#drawer-ics-toggle')?.addEventListener('click', () => {
    const box = drawerEl.querySelector<HTMLElement>('#drawer-ics-box');
    if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
  });

  drawerEl.querySelector('#drawer-ics-download')?.addEventListener('click', () => {
    const startVal = drawerEl.querySelector<HTMLInputElement>('#ics-start')?.value;
    const durVal = Number(drawerEl.querySelector<HTMLSelectElement>('#ics-dur')?.value || 30);
    const startDate = startVal ? new Date(startVal) : new Date(Date.now() + 86_400_000);
    const ics = generateCalendarIcs(lead, startDate, durVal);
    const slug = lead.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'meeting';
    triggerFileDownload(ics, `${slug}.ics`, 'text/calendar;charset=utf-8');
    showToast('Calendar invite (.ics) downloaded');
  });

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-copy-script]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.copyScript ?? '';
      navigator.clipboard?.writeText(text).then(
        () => showToast('Script copied'),
        () => showToast('Copy failed - copy manually'),
      );
    });
  });

  drawerEl.querySelectorAll<HTMLElement>('[data-prep-q]').forEach((qEl) => {
    qEl.addEventListener('click', () => qEl.classList.toggle('used'));
  });

  drawerEl.querySelector('#drawer-delete')?.addEventListener('click', () => {
    if (window.confirm(`Delete "${lead.businessName}" from pipeline?`)) {
      void handlers.onDelete(lead.id);
    }
  });

  drawerEl.querySelector<HTMLFormElement>('#drawer-edit-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (id: string) =>
      drawerEl.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(`#${id}`)
        ?.value ?? '';
    const parseOptNum = (raw: string): number | null => {
      const n = Number(raw);
      return raw.trim() !== '' && Number.isFinite(n) ? n : null;
    };
    const rawLast = val('df-lastContact');

    void handlers.onSave(lead.id, {
      businessName: val('df-businessName'),
      picName: val('df-picName'),
      category: val('df-category') as CategoryKey,
      phone: val('df-phone'),
      email: val('df-email'),
      address: val('df-address'),
      area: val('df-area'),
      source: val('df-source') as LeadSource,
      lat: parseOptNum(val('df-lat')),
      lng: parseOptNum(val('df-lng')),
      website: val('df-website'),
      mapsUrl: val('df-mapsUrl'),
      lastContact: rawLast ? new Date(rawLast).toISOString() : null,
      notes: val('df-notes'),
    });
  });
}

function renderScriptBlock(title: string, content: string, key: string): string {
  return `
    <div style="margin-bottom:12px;">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:5px;">
        <span style="font-size:12px; font-weight:600; color:var(--text-secondary);">${esc(title)}</span>
        <button type="button" class="btn btn-secondary btn-xs" data-copy-script="${escAttr(content)}" data-script-key="${escAttr(key)}">
          ${iconSvg('copy', 12)} Copy
        </button>
      </div>
      <div class="script-box">${esc(content)}</div>
    </div>
  `;
}

function toLocalDatetimeValue(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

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
import { CALL_OUTCOME_PRESETS } from '../services/leads';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import type {
  AdvisorSettings,
  CallOutcome,
  CategoryKey,
  Lead,
  LeadSource,
  LeadStage,
  ScriptTemplate,
} from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export type DrawerTab = 'call' | 'prep' | 'edit';

export interface DrawerHandlers {
  activeTab: DrawerTab;
  hasPrev: boolean;
  hasNext: boolean;
  isOverlayMode: boolean;
  onTabChange: (tab: DrawerTab) => void;
  onPrevLead: () => void;
  onNextLead: () => void;
  onClose: () => void;
  onSave: (leadId: string, patch: Partial<Omit<Lead, 'id' | 'createdAt'>>) => Promise<void>;
  onStageChange: (leadId: string, stage: LeadStage) => Promise<void>;
  onLogOutcome: (leadId: string, outcome: CallOutcome) => Promise<void>;
  onTogglePrepQuestion: (leadId: string, rank: number) => Promise<void>;
  onDelete: (leadId: string) => Promise<void>;
}

const LEAD_SOURCES: LeadSource[] = ['osm', 'csv', 'smart-paste', 'manual', 'import'];

const OUTCOME_LABELS: Record<CallOutcome, string> = {
  no_answer: 'No Answer',
  gatekeeper: 'Gatekeeper',
  pic_spoke: 'PIC Spoke',
  wa_sent: 'WhatsApp Sent',
  booked: 'Booked Appt',
  not_interested: 'Not Interested',
};

export function renderLeadDrawer(
  drawerEl: HTMLElement,
  lead: Lead | null,
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
  handlers: DrawerHandlers,
): void {
  if (!lead) {
    drawerEl.classList.remove('open', 'overlay-mode');
    drawerEl.innerHTML = '';
    return;
  }

  drawerEl.classList.add('open');
  drawerEl.classList.toggle('overlay-mode', handlers.isOverlayMode);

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

  const nextFuText = lead.nextFollowUpAt
    ? new Date(lead.nextFollowUpAt).toLocaleDateString('en-MY', {
        day: 'numeric',
        month: 'short',
      })
    : null;

  drawerEl.innerHTML = `
    <div class="drawer-head">
      <div style="min-width:0; flex:1;">
        <h2 style="font-size:17px; line-height:1.25;">${esc(lead.businessName)}</h2>
        <div class="muted" style="font-size:12px;">
          ${esc(lead.area || 'Malaysia')} · ${esc(lead.callCount ?? 0)} call${(lead.callCount ?? 0) === 1 ? '' : 's'}
          ${nextFuText ? ` · Next FU: <strong>${esc(nextFuText)}</strong>` : ''}
        </div>
      </div>
      <div class="row-actions" style="flex-shrink:0;">
        <button class="btn btn-secondary btn-icon" id="drawer-prev" title="Previous lead" ${handlers.hasPrev ? '' : 'disabled'}>
          ${iconSvg('collapse', 15)}
        </button>
        <button class="btn btn-secondary btn-icon" id="drawer-next" title="Next lead" ${handlers.hasNext ? '' : 'disabled'}>
          ${iconSvg('expand', 15)}
        </button>
        <button class="btn btn-secondary btn-icon" id="drawer-close" title="Close (Esc)" aria-label="Close drawer">
          ${iconSvg('close', 16)}
        </button>
      </div>
    </div>

    <div style="padding:10px 20px; border-bottom:1px solid var(--border); display:flex; gap:6px; flex-wrap:wrap; background:var(--surface);">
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

    <div class="tab-bar">
      <button class="tab-btn ${handlers.activeTab === 'call' ? 'active' : ''}" data-drawer-tab="call">Call & Scripts</button>
      <button class="tab-btn ${handlers.activeTab === 'prep' ? 'active' : ''}" data-drawer-tab="prep">Prep Kit</button>
      <button class="tab-btn ${handlers.activeTab === 'edit' ? 'active' : ''}" data-drawer-tab="edit">Edit Details</button>
    </div>

    <div class="drawer-body">
      ${
        handlers.activeTab === 'call'
          ? renderCallTab(lead, gateScript, picScript, waScript, googleEmailUrl, facebookUrl, linkedinUrl, mapsUrl)
          : handlers.activeTab === 'prep'
            ? renderPrepTab(lead, prep)
            : renderEditTab(lead, googlePhoneUrl, googleEmailUrl)
      }
    </div>
  `;

  bindDrawerEvents(drawerEl, lead, handlers);
}

function renderCallTab(
  lead: Lead,
  gateScript: string,
  picScript: string,
  waScript: string,
  googleEmailUrl: string,
  facebookUrl: string,
  linkedinUrl: string,
  mapsUrl: string,
): string {
  const recentLogs = (lead.callLog ?? []).slice(0, 5);

  return `
    <div class="drawer-section">
      <div class="section-label">1-Tap Call Outcome (Auto-Logs & Schedules Follow-Up)</div>
      <div class="pill-group">
        ${CALL_OUTCOME_PRESETS.map(
          (preset) => `
            <button type="button" class="pill" data-log-outcome="${escAttr(preset.outcome)}">
              ${esc(preset.label)}
            </button>
          `,
        ).join('')}
      </div>
    </div>

    <div class="drawer-section">
      <div class="section-label">Pipeline Stage</div>
      <div class="pill-group">
        ${PIPELINE_STAGES.map(
          (s) => `
            <button type="button" class="pill ${lead.stage === s.key ? 'active' : ''}" data-drawer-stage="${escAttr(s.key)}">
              ${esc(s.label)}
            </button>
          `,
        ).join('')}
      </div>
    </div>

    <div class="drawer-section">
      <div class="section-label">Call & WhatsApp Scripts</div>
      ${renderScriptBlock('Gatekeeper Script', gateScript, 'gate')}
      ${renderScriptBlock('PIC Opening (First 30s)', picScript, 'pic')}
      ${renderScriptBlock('WhatsApp Follow-Up', waScript, 'wa')}
    </div>

    <div class="drawer-section">
      <div class="section-label">OSINT Quick Lookup</div>
      <div class="row-actions">
        <a class="btn btn-secondary btn-xs" href="${escAttr(googleEmailUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 12)} Email</a>
        <a class="btn btn-secondary btn-xs" href="${escAttr(facebookUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 12)} Facebook</a>
        <a class="btn btn-secondary btn-xs" href="${escAttr(linkedinUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 12)} LinkedIn</a>
        <a class="btn btn-secondary btn-xs" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 12)} Google Maps</a>
      </div>
    </div>

    ${
      recentLogs.length > 0
        ? `<div class="drawer-section">
            <div class="section-label">Recent Call History</div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${recentLogs
                .map(
                  (entry) => `
                  <div style="display:flex; justify-content:space-between; font-size:12.5px; padding:6px 10px; border-radius:6px; background:var(--surface-subtle);">
                    <strong>${esc(OUTCOME_LABELS[entry.outcome])}</strong>
                    <span class="muted">${esc(new Date(entry.at).toLocaleString('en-MY', { dateStyle: 'short', timeStyle: 'short' }))}</span>
                  </div>
                `,
                )
                .join('')}
            </div>
          </div>`
        : ''
    }
  `;
}

function renderPrepTab(
  lead: Lead,
  prep: ReturnType<typeof getPrepKitForCategory>,
): string {
  const usedSet = new Set(lead.usedPrepQuestions ?? []);

  return `
    <div class="drawer-section">
      <div class="section-label">Meeting Prep Kit · ${esc(prep.framework)}</div>
      <p style="font-weight:600; font-size:12.5px; margin-bottom:6px;">Likely Pain Points</p>
      <ul style="padding-left:18px; margin-bottom:14px; font-size:13px;">
        ${prep.painPoints.map((p) => `<li style="margin-bottom:4px;">${esc(p)}</li>`).join('')}
      </ul>
      <p style="font-weight:600; font-size:12.5px; margin-bottom:6px;">Product Angle</p>
      <ul style="padding-left:18px; margin-bottom:14px; font-size:13px;">
        ${prep.productAngle.map((p) => `<li style="margin-bottom:4px;">${esc(p)}</li>`).join('')}
      </ul>
      <p style="font-weight:600; font-size:12.5px; margin-bottom:6px;">Ranked Questions (saved automatically when checked)</p>
      ${prep.questions
        .map(
          (q) => `
          <div class="prep-q ${usedSet.has(q.rank) ? 'used' : ''}" data-prep-rank="${escAttr(q.rank)}">
            <div style="font-weight:600; font-size:13px;">#${esc(q.rank)} ${esc(q.text)}</div>
            <div class="muted" style="margin-top:2px;">${esc(q.why)}</div>
          </div>
        `,
        )
        .join('')}
      <p style="font-weight:600; font-size:12.5px; margin:14px 0 6px;">Objection Responses</p>
      <ul style="padding-left:18px; font-size:13px;">
        ${prep.objections.map((o) => `<li style="margin-bottom:4px;">${esc(o)}</li>`).join('')}
      </ul>
    </div>
  `;
}

function renderEditTab(lead: Lead, googlePhoneUrl: string, googleEmailUrl: string): string {
  const defaultAppt = new Date(Date.now() + 86_400_000);
  defaultAppt.setHours(10, 0, 0, 0);
  const defaultApptVal = new Date(
    defaultAppt.getTime() - defaultAppt.getTimezoneOffset() * 60_000,
  )
    .toISOString()
    .slice(0, 16);

  return `
    <form class="drawer-section" id="drawer-edit-form">
      <div class="section-label">Lead Details</div>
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
        <div class="form-field">
          <label class="field-label" for="df-area">Area / Town</label>
          <input class="input" id="df-area" value="${escAttr(lead.area)}" />
        </div>
        <div class="form-field">
          <label class="field-label" for="df-nextFollowUpAt">Next Follow-Up</label>
          <input class="input" id="df-nextFollowUpAt" type="datetime-local" value="${escAttr(toLocalDatetimeValue(lead.nextFollowUpAt))}" />
        </div>
        <div class="form-field full">
          <label class="field-label" for="df-address">Address</label>
          <input class="input" id="df-address" value="${escAttr(lead.address)}" />
        </div>
        <div class="form-field full">
          <label class="field-label" for="df-notes">Notes</label>
          <textarea class="textarea" id="df-notes" placeholder="Call notes, objections, next steps...">${esc(lead.notes)}</textarea>
        </div>
      </div>

      <details style="margin-top:14px; border:1px solid var(--border); border-radius:8px; padding:10px 12px;">
        <summary style="cursor:pointer; font-size:12.5px; font-weight:600; color:var(--text-secondary);">
          Advanced Fields & Offline Export (.vcf / .ics)
        </summary>
        <div class="form-grid" style="margin-top:10px;">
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
            <label class="field-label" for="df-lastContact">Last Contact</label>
            <input class="input" id="df-lastContact" type="datetime-local" value="${escAttr(toLocalDatetimeValue(lead.lastContact))}" />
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
        </div>

        <div class="row-actions" style="margin-top:12px;">
          <button type="button" class="btn btn-secondary btn-xs" id="drawer-vcf">${iconSvg('vcard', 12)} Save .vcf</button>
          <button type="button" class="btn btn-secondary btn-xs" id="drawer-ics-toggle">${iconSvg('calendar', 12)} Add .ics</button>
        </div>

        <div id="drawer-ics-box" style="display:none; margin-top:10px; padding:10px; border:1px solid var(--border); border-radius:8px; background:var(--surface-subtle);">
          <div class="form-grid">
            <div class="form-field">
              <label class="field-label" for="ics-start">Date & Time</label>
              <input class="input" type="datetime-local" id="ics-start" value="${escAttr(defaultApptVal)}" />
            </div>
            <div class="form-field">
              <label class="field-label" for="ics-dur">Duration</label>
              <select class="select" id="ics-dur">
                <option value="20">20 mins</option>
                <option value="30" selected>30 mins</option>
                <option value="45">45 mins</option>
                <option value="60">60 mins</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-xs" id="drawer-ics-download" style="margin-top:8px;">
            Download .ics
          </button>
        </div>
      </details>

      <div class="row-actions" style="margin-top:14px;">
        <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
        <button type="button" class="btn btn-danger btn-sm" id="drawer-delete">${iconSvg('trash', 14)} Delete Lead</button>
      </div>
    </form>
  `;
}

function bindDrawerEvents(
  drawerEl: HTMLElement,
  lead: Lead,
  handlers: DrawerHandlers,
): void {
  drawerEl.querySelector('#drawer-close')?.addEventListener('click', handlers.onClose);
  drawerEl.querySelector('#drawer-prev')?.addEventListener('click', handlers.onPrevLead);
  drawerEl.querySelector('#drawer-next')?.addEventListener('click', handlers.onNextLead);

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-drawer-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.drawerTab as DrawerTab | undefined;
      if (tab) handlers.onTabChange(tab);
    });
  });

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-drawer-stage]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const stage = btn.dataset.drawerStage as LeadStage | undefined;
      if (stage) void handlers.onStageChange(lead.id, stage);
    });
  });

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-log-outcome]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const outcome = btn.dataset.logOutcome as CallOutcome | undefined;
      if (outcome) void handlers.onLogOutcome(lead.id, outcome);
    });
  });

  drawerEl.querySelectorAll<HTMLElement>('[data-prep-rank]').forEach((qEl) => {
    qEl.addEventListener('click', () => {
      const rank = Number(qEl.dataset.prepRank);
      if (Number.isFinite(rank)) void handlers.onTogglePrepQuestion(lead.id, rank);
    });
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
    const rawNextFu = val('df-nextFollowUpAt');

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
      nextFollowUpAt: rawNextFu ? new Date(rawNextFu).toISOString() : null,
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

import { getPrepKitForCategory, renderScriptTemplate } from '../data';
import { getLocalizedObjections } from '../data/objections';
import { getPlaybookScripts, type ScriptTone } from '../data/playbooks';
import { esc, escAttr, safeUrl } from '../html-utils';
import { DEFAULT_FNA } from '../schemas';
import { getGlobalLanguage } from '../services/game-feel';
import { getUiCopy } from '../services/i18n';
import {
  generateCalendarIcs,
  generateVCard,
  triggerFileDownload,
} from '../services/exports';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import { parseSmartPaste } from '../services/smart-paste';
import { buildColdEmailMailto } from '../services/theme';
import type {
  AdvisorSettings,
  CallOutcome,
  CategoryKey,
  FactFindData,
  Lead,
  LeadSource,
  LeadStage,
  ScriptTemplate,
  SubmissionStatus,
} from '../types';
import { renderFactFindTab } from './drawer-fna';
import { renderCallTab, renderEditTab, renderPrepTab } from './drawer-tabs';
import { iconSvg } from './icons';
import { showToast } from './toast';

export type DrawerTab = 'call' | 'fna' | 'prep' | 'edit';

export interface DrawerHandlers {
  activeTab: DrawerTab;
  scriptTone: ScriptTone | null;
  hasPrev: boolean;
  hasNext: boolean;
  isOverlayMode: boolean;
  onTabChange: (tab: DrawerTab) => void;
  onToneChange: (tone: ScriptTone) => void;
  onPrevLead: () => void;
  onNextLead: () => void;
  onClose: () => void;
  onSave: (leadId: string, patch: Partial<Omit<Lead, 'id' | 'createdAt'>>) => Promise<void>;
  onStageChange: (leadId: string, stage: LeadStage) => Promise<void>;
  onScheduleLead: (leadId: string, isoDate: string, markAppt: boolean) => Promise<void>;
  onLogOutcome: (leadId: string, outcome: CallOutcome) => Promise<void>;
  onTogglePrepQuestion: (leadId: string, rank: number) => Promise<void>;
  onToggleDnc: (leadId: string, doNotCall: boolean) => Promise<void>;
  onFindNearbyWalkIns: (lead: Lead) => void;
  onAddReferral: (referredBy: string, name: string, phone: string, area: string) => Promise<void>;
  onOpenDojo: () => void;
  onDelete: (leadId: string) => Promise<void>;
}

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

  const activeTone = handlers.scriptTone ?? getGlobalLanguage();
  const ui = getUiCopy(activeTone);
  const scripts = getPlaybookScripts(activeTone, tmpl, false, lead.category);
  const walkInScript = renderScriptTemplate(scripts.walkIn, lead, settings);
  const gateScript = renderScriptTemplate(scripts.gatekeeper, lead, settings);
  const picScript = renderScriptTemplate(scripts.pic, lead, settings);
  const waScript = renderScriptTemplate(scripts.whatsapp, lead, settings);
  const ghostScript = renderScriptTemplate(scripts.ghosting, lead, settings);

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
        lead.doNotCall
          ? `<div class="dnc-banner">Do-Not-Call (DNC) Locked - Outreach Disabled</div>`
          : `
            ${
              normPhone.telHref
                ? `<a class="btn btn-primary btn-sm" href="${escAttr(safeUrl(normPhone.telHref))}">${iconSvg('phone', 14)} Call ${normPhone.isMobile ? '' : '(Landline)'}</a>`
                : `<a class="btn btn-primary btn-sm" href="${escAttr(googlePhoneUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 14)} Find Phone</a>`
            }
            ${
              normPhone.isMobile && waHref
                ? `<a class="btn btn-success btn-sm" href="${escAttr(safeUrl(waHref))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 14)} WhatsApp</a>`
                : normPhone.telHref
                  ? `<span class="badge" title="Call 10:30-11:45am or 2:30-4:00pm and ask for PIC WhatsApp or email">Landline · Ask PIC WA/Email</span>`
                  : `<button class="btn btn-secondary btn-sm" disabled>${iconSvg('whatsapp', 14)} WhatsApp</button>`
            }
            ${
              lead.email.trim()
                ? `<a class="btn btn-secondary btn-sm" href="${escAttr(
                    buildColdEmailMailto({
                      email: lead.email,
                      businessName: lead.businessName,
                      picName: lead.picName,
                      advisorName: settings.advisorName,
                      advisorPhone: settings.advisorPhone,
                      agencyName: settings.agencyName,
                    }),
                  )}" title="Open pre-written 3-month seed email">${iconSvg('mail', 14)} Send Email</a>`
                : `<a class="btn btn-secondary btn-sm" href="${escAttr(googleEmailUrl)}" target="_blank" rel="noopener noreferrer" title="Find business email on Google">${iconSvg('mail', 14)} Find Email</a>`
            }
          `
      }
      <a class="btn btn-secondary btn-sm" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 14)} Maps</a>
      <button type="button" class="btn btn-secondary btn-sm" id="drawer-paste-enrich" title="Paste any copied Google Maps or web listing to fill blank fields">
        ${iconSvg('copy', 14)} ${esc(ui.pasteAndFill)}
      </button>
    </div>

    <div id="drawer-enrich-box" style="display:none; padding:10px 20px; border-bottom:1px solid var(--border); background:var(--surface-subtle);">
      <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Press Ctrl+V below with copied Google Maps / Website text (fills blank fields only):</div>
      <textarea class="textarea" id="drawer-enrich-input" style="min-height:66px; font-size:12.5px;" placeholder="Paste listing here..."></textarea>
      <div id="drawer-enrich-preview" class="muted" style="font-size:12px; margin-top:6px;"></div>
      <div class="row-actions" style="margin-top:8px;">
        <button type="button" class="btn btn-primary btn-xs" id="drawer-enrich-apply" disabled>Apply Blank Fields</button>
        <button type="button" class="btn btn-secondary btn-xs" id="drawer-enrich-cancel">Close</button>
      </div>
    </div>

    <div class="tab-bar">
      <button class="tab-btn ${handlers.activeTab === 'prep' ? 'active' : ''}" data-drawer-tab="prep">${esc(ui.tabPrep)}</button>
      <button class="tab-btn ${handlers.activeTab === 'call' ? 'active' : ''}" data-drawer-tab="call">${esc(ui.tabCall)}</button>
      <button class="tab-btn ${handlers.activeTab === 'fna' ? 'active' : ''}" data-drawer-tab="fna">${esc(ui.tabFna)}</button>
      <button class="tab-btn ${handlers.activeTab === 'edit' ? 'active' : ''}" data-drawer-tab="edit">${esc(ui.tabEdit)}</button>
    </div>

    <div class="drawer-body">
      ${
        handlers.activeTab === 'call'
          ? renderCallTab(
              lead,
              activeTone,
              walkInScript,
              gateScript,
              picScript,
              waScript,
              ghostScript,
              googleEmailUrl,
              facebookUrl,
              linkedinUrl,
              mapsUrl,
            )
          : handlers.activeTab === 'fna'
            ? renderFactFindTab(lead, settings)
            : handlers.activeTab === 'prep'
              ? renderPrepTab(lead, prep)
              : renderEditTab(lead, googlePhoneUrl, googleEmailUrl)
      }
    </div>

    ${
      !lead.doNotCall
        ? `<div class="drawer-mobile-bar">
            ${
              normPhone.telHref
                ? `<a class="btn btn-primary btn-sm" href="${escAttr(safeUrl(normPhone.telHref))}">${iconSvg('phone', 14)} Call</a>`
                : `<a class="btn btn-primary btn-sm" href="${escAttr(googlePhoneUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 14)} Find</a>`
            }
            ${
              normPhone.isMobile && waHref
                ? `<a class="btn btn-success btn-sm" href="${escAttr(safeUrl(waHref))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 14)} WA</a>`
                : `<button class="btn btn-secondary btn-sm" disabled>${normPhone.telHref ? 'Landline' : 'No WA'}</button>`
            }
            <button type="button" class="btn btn-secondary btn-sm" id="drawer-mobile-next" ${handlers.hasNext ? '' : 'disabled'}>Next -></button>
          </div>`
        : ''
    }
  `;

  bindDrawerEvents(drawerEl, lead, handlers);
}

function bindDrawerEvents(
  drawerEl: HTMLElement,
  lead: Lead,
  handlers: DrawerHandlers,
): void {
  drawerEl.querySelector('#drawer-close')?.addEventListener('click', handlers.onClose);
  drawerEl.querySelector('#drawer-prev')?.addEventListener('click', handlers.onPrevLead);
  drawerEl.querySelector('#drawer-next')?.addEventListener('click', handlers.onNextLead);
  drawerEl.querySelector('#drawer-mobile-next')?.addEventListener('click', handlers.onNextLead);

  drawerEl.querySelector('#drawer-walkins')?.addEventListener('click', () => {
    handlers.onFindNearbyWalkIns(lead);
  });

  drawerEl.querySelector('#drawer-dnc-toggle')?.addEventListener('click', () => {
    void handlers.onToggleDnc(lead.id, !lead.doNotCall);
  });

  const enrichBox = drawerEl.querySelector<HTMLElement>('#drawer-enrich-box');
  const enrichInput = drawerEl.querySelector<HTMLTextAreaElement>('#drawer-enrich-input');
  const enrichPreview = drawerEl.querySelector<HTMLElement>('#drawer-enrich-preview');
  const enrichApply = drawerEl.querySelector<HTMLButtonElement>('#drawer-enrich-apply');
  let pendingPatch: Partial<Omit<Lead, 'id' | 'createdAt'>> = {};

  const computeEnrich = (raw: string) => {
    const parsed = parseSmartPaste(raw);
    const patch: Partial<Omit<Lead, 'id' | 'createdAt'>> = {};
    if (!lead.phone && parsed.phone) patch.phone = parsed.phone;
    if (!lead.email && parsed.email) patch.email = parsed.email;
    if (!lead.address && parsed.address) patch.address = parsed.address;
    if (!lead.area && parsed.area) patch.area = parsed.area;
    if (!lead.website && parsed.website) patch.website = parsed.website;
    pendingPatch = patch;
    const keys = Object.keys(patch);
    if (enrichPreview) {
      enrichPreview.textContent =
        keys.length > 0
          ? `Ready to fill: ${keys.join(', ')}`
          : raw.trim()
            ? 'No new blank fields detected (existing fields are kept safe).'
            : '';
    }
    if (enrichApply) enrichApply.disabled = keys.length === 0;
  };

  drawerEl.querySelector('#drawer-paste-enrich')?.addEventListener('click', () => {
    if (!enrichBox) return;
    const opening = enrichBox.style.display === 'none';
    enrichBox.style.display = opening ? 'block' : 'none';
    if (opening) enrichInput?.focus();
  });
  enrichInput?.addEventListener('input', () => computeEnrich(enrichInput.value));
  drawerEl.querySelector('#drawer-enrich-cancel')?.addEventListener('click', () => {
    if (enrichBox) enrichBox.style.display = 'none';
  });
  enrichApply?.addEventListener('click', async () => {
    const keys = Object.keys(pendingPatch);
    if (keys.length === 0) return;
    await handlers.onSave(lead.id, pendingPatch);
    showToast(`Filled ${keys.join(', ')}`);
  });

  drawerEl.querySelector('#prep-drill-dojo')?.addEventListener('click', handlers.onOpenDojo);

  drawerEl.querySelector('#fna-save-custom-income')?.addEventListener('click', () => {
    const val = drawerEl.querySelector<HTMLInputElement>('#fna-custom-income')?.value.trim() ?? '';
    if (!val) return;
    const nextFna = { ...DEFAULT_FNA, ...(lead.fna ?? {}), monthlyProtect: val };
    void handlers.onSave(lead.id, { fna: nextFna });
  });

  const localizedObjs = getLocalizedObjections(handlers.scriptTone ?? getGlobalLanguage());
  drawerEl.querySelectorAll<HTMLButtonElement>('[data-drawer-obj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.drawerObj;
      const obj = localizedObjs.find((o) => o.id === id);
      const box = drawerEl.querySelector<HTMLElement>('#drawer-obj-box');
      if (!obj || !box) return;
      const wasActive = btn.classList.contains('active');
      drawerEl.querySelectorAll('[data-drawer-obj]').forEach((b) => b.classList.remove('active'));
      if (wasActive) {
        box.style.display = 'none';
      } else {
        btn.classList.add('active');
        box.textContent = obj.rebuttal;
        box.style.display = 'block';
      }
    });
  });

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-drawer-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.drawerTab as DrawerTab | undefined;
      if (tab) handlers.onTabChange(tab);
    });
  });

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-drawer-tone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tone = btn.dataset.drawerTone as ScriptTone | undefined;
      if (tone) handlers.onToneChange(tone);
    });
  });

  drawerEl.querySelector('#drawer-lock-appt')?.addEventListener('click', () => {
    const day = drawerEl.querySelector<HTMLSelectElement>('#drawer-book-day')?.value;
    const time = drawerEl.querySelector<HTMLSelectElement>('#drawer-book-time')?.value ?? '14:00';
    if (!day) return;
    const iso = new Date(`${day}T${time}:00`).toISOString();
    void handlers.onScheduleLead(lead.id, iso, true);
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

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-fna-field]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const field = btn.dataset.fnaField as keyof FactFindData | undefined;
      const val = btn.dataset.fnaVal ?? '';
      if (!field) return;
      const cur: FactFindData = { ...DEFAULT_FNA, ...(lead.fna ?? {}) };
      const nextVal = cur[field] === val ? '' : val;
      void handlers.onSave(lead.id, { fna: { ...cur, [field]: nextVal } });
    });
  });

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-fna-bool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const field = btn.dataset.fnaBool as
        | 'gapAgreed'
        | 'budgetCleared'
        | 'decisionMakerAligned'
        | 'jposCreated'
        | 'jposSent'
        | undefined;
      if (!field) return;
      const cur: FactFindData = { ...DEFAULT_FNA, ...(lead.fna ?? {}) };
      void handlers.onSave(lead.id, { fna: { ...cur, [field]: !cur[field] } });
    });
  });

  const saveFnaInputs = (toastMsg: string) => {
    const gapNote = drawerEl.querySelector<HTMLInputElement>('#fna-gap-note')?.value.trim() ?? '';
    const customInc = drawerEl.querySelector<HTMLInputElement>('#fna-custom-income')?.value.trim() ?? '';
    const cur: FactFindData = { ...DEFAULT_FNA, ...(lead.fna ?? {}) };
    const nextFna: FactFindData = {
      ...cur,
      gapNote,
      ...(customInc ? { monthlyProtect: customInc } : {}),
    };
    void handlers.onSave(lead.id, { fna: nextFna }).then(() => showToast(toastMsg));
  };

  drawerEl.querySelector('#fna-save-note')?.addEventListener('click', () => {
    saveFnaInputs('Fact-Find note saved & synced to Pipeline');
  });

  drawerEl.querySelector('#fna-save-all')?.addEventListener('click', () => {
    saveFnaInputs('Fact-Find saved & synced to Pipeline ✓');
  });

  drawerEl.querySelectorAll<HTMLButtonElement>('[data-sub-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const submissionStatus = btn.dataset.subStatus as SubmissionStatus | undefined;
      if (submissionStatus) void handlers.onSave(lead.id, { submissionStatus });
    });
  });

  drawerEl.querySelector<HTMLFormElement>('#drawer-add-referral-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = drawerEl.querySelector<HTMLInputElement>('#ref-new-name')?.value.trim() ?? '';
    const phone = drawerEl.querySelector<HTMLInputElement>('#ref-new-phone')?.value.trim() ?? '';
    if (!name) return;
    void handlers.onAddReferral(lead.businessName, name, phone, lead.area);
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

import { CATEGORY_MAP, DEFAULT_TEMPLATES, getPrepKitForCategory, renderScriptTemplate } from '../data';
import { getLocalizedObjections } from '../data/objections';
import { getPlaybookScripts } from '../data/playbooks';
import { esc, escAttr, safeUrl } from '../html-utils';
import { getGlobalLanguage } from '../services/game-feel';
import { CALL_OUTCOME_PRESETS } from '../services/leads';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import { getCustomZenImage, getZenBackdrop, ZEN_BACKDROPS } from '../services/zen';
import type { AdvisorSettings, CallOutcome, Lead, ScriptTemplate } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export interface ZenCallCockpitHandlers {
  hasPrev: boolean;
  hasNext: boolean;
  onExit: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenFullDrawer: () => void;
  onLogCall: (leadId: string, outcome: CallOutcome, note: string, objectionTag: string) => Promise<void>;
  onQuickBook: (leadId: string, isoDate: string) => Promise<void>;
}

export function renderZenCallCockpit(
  container: HTMLElement,
  lead: Lead,
  templates: ScriptTemplate[],
  settings: AdvisorSettings,
  handlers: ZenCallCockpitHandlers,
): void {
  const lang = getGlobalLanguage();
  const isBm = lang === 'bm';
  const cat = CATEGORY_MAP[lead.category];
  const prep = getPrepKitForCategory(lead.category);
  const tmpl =
    templates.find((t) => t.key === lead.category) ??
    templates.find((t) => t.key === 'general') ??
    DEFAULT_TEMPLATES[0]!;
  const scripts = getPlaybookScripts(lang, tmpl, false, lead.category);
  const rawScript = lead.stage === 'cold' || lead.stage === 'gate' ? scripts.gatekeeper : scripts.pic;
  const liveScript = renderScriptTemplate(rawScript, lead, settings);
  const waScript = renderScriptTemplate(scripts.whatsapp, lead, settings);

  const norm = normalizeMyPhone(lead.phone);
  const waHref = buildWhatsAppUrl(lead.phone, waScript);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.businessName} ${lead.area || 'Malaysia'}`.trim())}`;
  const objections = getLocalizedObjections(lang);

  const backdropId = getZenBackdrop();
  const customImg = getCustomZenImage();
  const preset = ZEN_BACKDROPS.find((b) => b.id === backdropId) ?? ZEN_BACKDROPS[0]!;
  const bgStyle =
    backdropId === 'custom' && customImg
      ? `background-image: linear-gradient(rgba(8,14,14,0.68), rgba(8,14,14,0.82)), url('${customImg.replace(/'/g, '')}'); background-size: cover; background-position: center;`
      : preset.imageUrl
        ? `background-image: linear-gradient(rgba(8,14,14,0.66), rgba(8,14,14,0.84)), url('${preset.imageUrl}'); background-size: cover; background-position: center;`
        : `background: ${preset.cssBackground};`;

  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  let activeObjId = '';
  let activeObjTag = '';

  const renderInner = () => {
    const activeObj = objections.find((o) => o.id === activeObjId) ?? null;

    container.innerHTML = `
      <div class="zen-stage zen-call-stage" style="${bgStyle}">
        <div class="zen-top-row">
          <button type="button" class="zen-ghost-pill" id="zcc-exit">
            ${iconSvg('collapse', 14)} ${isBm ? 'Kembali ke Hari Ini' : 'Back to Today'}
          </button>
          <div class="zen-corner-group">
            <button type="button" class="zen-ghost-pill" id="zcc-prev" ${handlers.hasPrev ? '' : 'disabled'}>${isBm ? 'Sebelum' : 'Prev'}</button>
            <button type="button" class="zen-ghost-pill" id="zcc-next" ${handlers.hasNext ? '' : 'disabled'}>${isBm ? 'Seterusnya' : 'Next'}</button>
            <button type="button" class="zen-ghost-pill" id="zcc-full-drawer">${isBm ? 'Butiran Penuh' : 'Full Details'}</button>
          </div>
        </div>

        <div class="zcc-center">
          <div class="zen-quest-strip">
            <span>${esc(cat.name)}</span>
            <span>·</span>
            <span>${esc(lead.area || 'Malaysia')}</span>
            <span>·</span>
            <span>${esc(lead.callCount ?? 0)} ${isBm ? 'panggilan' : 'calls'}</span>
          </div>

          <h1 class="zcc-lead-title">${esc(lead.businessName)}</h1>
          ${lead.picName ? `<div class="zcc-pic-sub">PIC: ${esc(lead.picName)}</div>` : ''}

          <div class="zcc-blindspot-card">
            <div class="zcc-kicker">${isBm ? 'TITIK BUTA YANG PERLU MEREKA SEDARI' : 'THE #1 BLIND SPOT TO HELP THEM REALIZE'}</div>
            <div class="zcc-blindspot-text">${esc(prep.painPoints[0] ?? 'Income continuity if unable to work')}</div>
          </div>

          <div class="zcc-script-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span class="zcc-kicker">${isBm ? 'SKRIP PEMBUKAAN LANGSUNG' : 'LIVE OPENING LINE'} (${esc(lang.toUpperCase())})</span>
              <button type="button" class="zen-ghost-pill" id="zcc-copy-script" style="padding:3px 10px; font-size:11px;">
                ${iconSvg('copy', 12)} ${isBm ? 'Salin' : 'Copy'}
              </button>
            </div>
            <div class="zcc-script-text">"${esc(liveScript)}"</div>
          </div>

          <div class="zcc-action-row">
            ${
              norm.telHref
                ? `<a class="zen-primary-cta" href="${escAttr(safeUrl(norm.telHref))}">${iconSvg('phone', 16)} ${isBm ? 'Telefon' : 'Call'} ${esc(lead.phone)}</a>`
                : `<a class="zen-primary-cta" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 16)} ${isBm ? 'Cari Telefon di Maps' : 'Find Phone on Maps'}</a>`
            }
            ${
              norm.isMobile && waHref
                ? `<a class="zen-ghost-pill" style="padding:12px 18px; font-size:13.5px;" href="${escAttr(safeUrl(waHref))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 15)} WhatsApp</a>`
                : ''
            }
            <a class="zen-ghost-pill" style="padding:12px 16px; font-size:13.5px;" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 14)} Maps</a>
          </div>

          <div class="zcc-objection-deck">
            <div class="zcc-kicker" style="margin-bottom:8px;">
              ${isBm ? 'PAPAN BANTAHAN LANGSUNG (12 BANTAHAN · TEKAN SEMASA PANGGILAN)' : 'LIVE 12-OBJECTION PANIC DECK (TAP MID-CALL FOR COUNTER + AUTO-TAG)'}
            </div>
            <div class="zcc-obj-chips">
              ${objections
                .map(
                  (o) => `
                  <button type="button" class="zcc-obj-chip ${activeObjId === o.id ? 'active' : ''}" data-zcc-obj="${escAttr(o.id)}">
                    ${esc(o.chip)}
                  </button>
                `,
                )
                .join('')}
            </div>
            ${
              activeObj
                ? `<div class="zcc-rebuttal-box">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
                      <strong style="color:#fbbf24; font-size:12px;">${isBm ? 'JAWAPAN BALAS' : 'SAY THIS NOW'} · Auto-tagged: ${esc(activeObj.analyticsTag)}</strong>
                      <button type="button" class="zen-ghost-pill" id="zcc-copy-reb" style="padding:2px 8px; font-size:11px;">${isBm ? 'Salin' : 'Copy'}</button>
                    </div>
                    <div style="font-size:14.5px; line-height:1.5; color:#ffffff;">${esc(activeObj.rebuttal)}</div>
                  </div>`
                : ''
            }
          </div>

          <div class="zcc-outcome-bar">
            <div class="zcc-kicker" style="margin-bottom:6px;">
              ${isBm ? 'REKOD HASIL & TERUS KE PROSPEK SETERUSNYA' : 'LOG OUTCOME & ADVANCE'}
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:center; align-items:center;">
              <input class="zcc-note-input" id="zcc-quick-note" placeholder="${escAttr(isBm ? 'Nota ringkas (pilihan)...' : 'Quick note (optional)...')}" />
              <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:center;">
                ${CALL_OUTCOME_PRESETS.map(
                  (p) => `<button type="button" class="zen-ghost-pill" data-zcc-outcome="${escAttr(p.outcome)}">${esc(p.label)}</button>`,
                ).join('')}
              </div>
            </div>
            <form id="zcc-book-form" style="display:flex; gap:6px; align-items:center; justify-content:center; margin-top:8px; flex-wrap:wrap;">
              <span style="font-size:11.5px; opacity:0.8;">${isBm ? 'Tempah Pantas:' : 'Quick Book Appt:'}</span>
              <input type="date" class="zcc-mini-input" id="zcc-book-date" value="${escAttr(tomorrow)}" />
              <input type="time" class="zcc-mini-input" id="zcc-book-time" value="14:30" />
              <button type="submit" class="zen-ghost-pill" style="background:rgba(16,185,129,0.35); border-color:rgba(16,185,129,0.65);">
                ${iconSvg('calendar', 13)} ${isBm ? 'Kunci Temujanji' : 'Lock Appt'}
              </button>
            </form>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#zcc-exit')?.addEventListener('click', handlers.onExit);
    container.querySelector('#zcc-prev')?.addEventListener('click', handlers.onPrev);
    container.querySelector('#zcc-next')?.addEventListener('click', handlers.onNext);
    container.querySelector('#zcc-full-drawer')?.addEventListener('click', handlers.onOpenFullDrawer);

    container.querySelector('#zcc-copy-script')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(liveScript);
      showToast(isBm ? 'Skrip disalin' : 'Script copied');
    });
    container.querySelector('#zcc-copy-reb')?.addEventListener('click', () => {
      if (activeObj) {
        navigator.clipboard?.writeText(activeObj.rebuttal);
        showToast(isBm ? 'Jawapan balas disalin' : 'Counter-script copied');
      }
    });

    container.querySelectorAll<HTMLButtonElement>('[data-zcc-obj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.zccObj ?? '';
        activeObjId = activeObjId === id ? '' : id;
        const found = objections.find((o) => o.id === activeObjId);
        activeObjTag = found?.analyticsTag ?? '';
        renderInner();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-zcc-outcome]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const outcome = btn.dataset.zccOutcome as CallOutcome | undefined;
        if (!outcome) return;
        const note = container.querySelector<HTMLInputElement>('#zcc-quick-note')?.value.trim() ?? '';
        await handlers.onLogCall(lead.id, outcome, note, activeObjTag);
      });
    });

    container.querySelector<HTMLFormElement>('#zcc-book-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = container.querySelector<HTMLInputElement>('#zcc-book-date')?.value || tomorrow;
      const tm = container.querySelector<HTMLInputElement>('#zcc-book-time')?.value || '14:30';
      await handlers.onQuickBook(lead.id, new Date(`${d}T${tm}:00`).toISOString());
    });
  };

  renderInner();
}

import { LIFE_EVENT_TRIGGERS } from '../data/roleplay';
import { esc, escAttr } from '../html-utils';
import type { Lead } from '../types';
import type { FindHandlers } from './find';
import { iconSvg } from './icons';
import { showToast } from './toast';

let selectedEventId = LIFE_EVENT_TRIGGERS[0]!.id;

export function renderWarmMarketTab(
  body: HTMLElement,
  existingLeads: Lead[],
  handlers: FindHandlers,
): void {
  const activeEvent =
    LIFE_EVENT_TRIGGERS.find((e) => e.id === selectedEventId) ?? LIFE_EVENT_TRIGGERS[0]!;
  const warmLeads = existingLeads
    .filter((l) => l.source === 'warm' || l.source === 'referral')
    .slice(0, 12);

  body.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:16px;">
      <div>
        <div class="section-label">3-Second Warm Market &amp; Referral Rapid Entry</div>
        <p class="muted" style="margin-bottom:10px;">
          Pick a life-event trigger, type a friend's name (phone optional), and press Enter to rattle off 20 names in 2 minutes.
        </p>

        <div class="pill-group" style="margin-bottom:12px;">
          ${LIFE_EVENT_TRIGGERS.map(
            (ev) => `
            <button type="button" class="pill ${ev.id === activeEvent.id ? 'active' : ''}" data-warm-ev="${escAttr(ev.id)}">
              ${esc(ev.label)}
            </button>
          `,
          ).join('')}
        </div>

        <form id="warm-rapid-form" style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <input class="input" id="warm-name" required placeholder="Friend / Referral Name *" style="flex:1.4; min-width:160px;" />
          <input class="input" id="warm-phone" placeholder="Phone (optional)" style="flex:1; min-width:130px;" />
          <input class="input" id="warm-ref" placeholder="Referred by (optional)" style="flex:1; min-width:130px;" />
          <button type="submit" class="btn btn-primary btn-sm">${iconSvg('plus', 14)} Add &amp; Next</button>
        </form>
      </div>

      <div class="battlecard">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
          <strong style="font-size:13px;">Natural Opener for "${esc(activeEvent.label)}"</strong>
          <button type="button" class="btn btn-secondary btn-xs" id="warm-copy-opener">${iconSvg('copy', 12)} Copy</button>
        </div>
        <div class="script-box">${esc(activeEvent.opener)}</div>
      </div>

      ${
        warmLeads.length > 0
          ? `<div>
              <div class="section-label">Recent Warm &amp; Referral Contacts (${esc(warmLeads.length)})</div>
              <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:8px;">
                ${warmLeads
                  .map(
                    (l) => `
                    <div class="osm-card" style="cursor:default;">
                      <div style="font-weight:700; font-size:13.5px;">${esc(l.businessName)}</div>
                      <div class="muted" style="font-size:12px;">
                        ${esc(l.lifeEvent || 'Warm')} ${l.referredBy ? `· Ref: ${esc(l.referredBy)}` : ''}
                      </div>
                      ${l.phone ? `<div class="muted" style="font-size:12px;">${esc(l.phone)}</div>` : ''}
                    </div>
                  `,
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
    </div>
  `;

  body.querySelectorAll<HTMLButtonElement>('[data-warm-ev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.warmEv) {
        selectedEventId = btn.dataset.warmEv;
        renderWarmMarketTab(body, existingLeads, handlers);
      }
    });
  });

  body.querySelector('#warm-copy-opener')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(activeEvent.opener).then(
      () => showToast('Warm opener copied'),
      () => showToast('Copy failed'),
    );
  });

  body.querySelector<HTMLFormElement>('#warm-rapid-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nameEl = body.querySelector<HTMLInputElement>('#warm-name');
    const phoneEl = body.querySelector<HTMLInputElement>('#warm-phone');
    const refEl = body.querySelector<HTMLInputElement>('#warm-ref');
    const name = nameEl?.value.trim() ?? '';
    if (!name) return;
    const referredBy = refEl?.value.trim() ?? '';

    await handlers.onAddSingleLead({
      businessName: name,
      picName: name,
      phone: phoneEl?.value.trim() ?? '',
      referredBy,
      lifeEvent: activeEvent.label,
      category: 'other',
      source: referredBy ? 'referral' : 'warm',
      notes: `Trigger: ${activeEvent.label}${referredBy ? ` | Referred by ${referredBy}` : ''}`,
    });

    const nextName = body.querySelector<HTMLInputElement>('#warm-name');
    if (nextName) {
      nextName.value = '';
      nextName.focus();
    }
  });
}

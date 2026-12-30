import { esc, escAttr } from '../html-utils';
import { getGlobalLanguage } from '../services/game-feel';
import { searchLeads } from '../services/leads';
import type { Lead } from '../types';
import { iconSvg } from './icons';

export interface CommandItem {
  id: string;
  label: string;
  meta: string;
  run: () => void;
}

export function openCommandPalette(
  backdrop: HTMLElement,
  actions: CommandItem[],
  leads: Lead[],
  onSelectLead: (leadId: string) => void,
): void {
  let query = '';
  let activeIdx = 0;

  const close = () => {
    backdrop.classList.remove('open');
    backdrop.innerHTML = '';
  };

  const getFiltered = (): CommandItem[] => {
    const q = query.trim().toLowerCase();
    const matchedActions = q
      ? actions.filter(
          (a) => a.label.toLowerCase().includes(q) || a.meta.toLowerCase().includes(q),
        )
      : actions;

    const matchedLeads = (q ? searchLeads(leads, q) : leads)
      .slice(0, 6)
      .map((l): CommandItem => ({
        id: `lead:${l.id}`,
        label: l.businessName,
        meta: `Lead · ${l.area || 'Malaysia'} · ${l.phone || 'Needs phone'}`,
        run: () => onSelectLead(l.id),
      }));

    return [...matchedActions, ...matchedLeads];
  };

  const render = () => {
    const items = getFiltered();
    if (activeIdx >= items.length) activeIdx = Math.max(0, items.length - 1);
    const lang = getGlobalLanguage();
    const placeholder =
      lang === 'bm'
        ? 'Taip arahan atau cari prospek... (Esc untuk tutup)'
        : lang === 'manglish'
          ? 'Type command or search any lead... (Esc to close)'
          : 'Type a command or search any lead... (Esc to close)';
    const emptyText =
      lang === 'bm'
        ? 'Tiada arahan atau prospek sepadan.'
        : 'No matching commands or leads.';

    backdrop.classList.add('open');
    backdrop.innerHTML = `
      <div class="modal-card" style="max-width:560px;">
        <div style="padding:12px 14px; border-bottom:1px solid var(--border); display:flex; align-items:center; gap:8px;">
          ${iconSvg('search', 16)}
          <input
            class="input"
            id="cmd-input"
            placeholder="${escAttr(placeholder)}"
            value="${escAttr(query)}"
            style="border:none; background:transparent; padding:4px;"
          />
        </div>
        <div style="max-height:360px; overflow-y:auto; padding:8px;">
          ${
            items.length === 0
              ? `<div class="empty-state" style="padding:24px;"><p class="muted">${esc(emptyText)}</p></div>`
              : items
                  .map(
                    (item, idx) => `
                    <button
                      type="button"
                      class="nav-item ${idx === activeIdx ? 'active' : ''}"
                      data-cmd-idx="${escAttr(idx)}"
                      style="justify-content:space-between; margin-bottom:2px;"
                    >
                      <span>${esc(item.label)}</span>
                      <span class="muted" style="font-size:11.5px;">${esc(item.meta)}</span>
                    </button>
                  `,
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    const input = backdrop.querySelector<HTMLInputElement>('#cmd-input');
    input?.focus();
    input?.setSelectionRange(query.length, query.length);

    input?.addEventListener('input', () => {
      query = input.value;
      activeIdx = 0;
      render();
    });

    input?.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = Math.min(items.length - 1, activeIdx + 1);
        render();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = Math.max(0, activeIdx - 1);
        render();
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        const chosen = items[activeIdx]!;
        close();
        chosen.run();
      } else if (e.key === 'Escape') {
        close();
      }
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-cmd-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cmdIdx);
        const chosen = items[idx];
        if (!chosen) return;
        close();
        chosen.run();
      });
    });
  };

  render();
}

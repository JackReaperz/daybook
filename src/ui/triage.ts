import { CATEGORY_MAP } from '../data';
import { esc, escAttr } from '../html-utils';
import { parseSmartPaste } from '../services/smart-paste';
import type { Lead } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export interface TriageOptions {
  leads: Lead[];
  onEnrichLead: (id: string, patch: Partial<Omit<Lead, 'id' | 'createdAt'>>) => Promise<void>;
  onMarkDead: (id: string) => Promise<void>;
  onClose: () => void;
}

export function openRapidEnrichTriage(
  backdrop: HTMLElement,
  opts: TriageOptions,
): void {
  const queue = opts.leads.filter(
    (l) => !l.doNotCall && l.stage !== 'dead' && l.stage !== 'appt' && !l.phone.trim(),
  );

  if (queue.length === 0) {
    showToast('All active leads already have phone numbers.');
    return;
  }

  let index = 0;
  let enrichedCount = 0;
  let trashedCount = 0;

  const cleanupAndClose = () => {
    window.removeEventListener('keydown', onKey);
    backdrop.classList.remove('open');
    backdrop.innerHTML = '';
    opts.onClose();
  };

  const handleEnrich = async () => {
    const lead = queue[index];
    if (!lead) return;
    try {
      const clip = await navigator.clipboard?.readText();
      if (!clip || !clip.trim()) {
        showToast('Clipboard is empty - open Google Maps (M) and copy the panel first');
        return;
      }
      const parsed = parseSmartPaste(clip);
      const patch: Partial<Omit<Lead, 'id' | 'createdAt'>> = {};
      if (parsed.phone) patch.phone = parsed.phone;
      if (!lead.email && parsed.email) patch.email = parsed.email;
      if (!lead.address && parsed.address) patch.address = parsed.address;
      if (!lead.area && parsed.area) patch.area = parsed.area;
      if (!lead.website && parsed.website) patch.website = parsed.website;

      if (Object.keys(patch).length === 0) {
        showToast('No phone/email/address found in clipboard');
        return;
      }
      await opts.onEnrichLead(lead.id, patch);
      enrichedCount += 1;
      index += 1;
      showToast(`Enriched ${lead.businessName}`);
      render();
    } catch {
      showToast('Clipboard blocked - allow clipboard read or use Smart Paste');
    }
  };

  const handleTrash = async () => {
    const lead = queue[index];
    if (!lead) return;
    await opts.onMarkDead(lead.id);
    trashedCount += 1;
    index += 1;
    render();
  };

  const handleOpenMaps = () => {
    const lead = queue[index];
    if (!lead) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.businessName} ${lead.area || 'Malaysia'}`.trim())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.closest('input, textarea, select')) return;
    const key = e.key.toLowerCase();
    if (key === 'escape') {
      cleanupAndClose();
    } else if (key === 'm') {
      e.preventDefault();
      handleOpenMaps();
    } else if (key === 'v') {
      e.preventDefault();
      void handleEnrich();
    } else if (key === 'x') {
      e.preventDefault();
      void handleTrash();
    } else if (key === 'k' || key === 'arrowright') {
      e.preventDefault();
      index += 1;
      render();
    }
  };

  window.addEventListener('keydown', onKey);

  const render = () => {
    backdrop.classList.add('open');

    if (index >= queue.length) {
      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="panel-head">
            <h2 class="panel-title">Rapid Enrich Triage Complete</h2>
            <button class="btn btn-secondary btn-icon" id="tr-close">${iconSvg('close', 16)}</button>
          </div>
          <div class="panel-body" style="text-align:center; padding:28px 20px;">
            <h3 style="font-size:20px; margin-bottom:8px;">${esc(enrichedCount)} Enriched · ${esc(trashedCount)} Marked Dead</h3>
            <p class="muted" style="margin-bottom:16px;">Your newly enriched leads are now Phone Ready for your 10-Call Sprint.</p>
            <button class="btn btn-primary" id="tr-done">Back to Pipeline</button>
          </div>
        </div>
      `;
      backdrop.querySelector('#tr-close')?.addEventListener('click', cleanupAndClose);
      backdrop.querySelector('#tr-done')?.addEventListener('click', cleanupAndClose);
      return;
    }

    const lead = queue[index]!;
    const cat = CATEGORY_MAP[lead.category];
    const pct = Math.round((index / queue.length) * 100);
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.businessName} ${lead.area || 'Malaysia'}`.trim())}`;

    backdrop.innerHTML = `
      <div class="modal-card" style="max-width:600px;">
        <div class="panel-head">
          <div>
            <div class="focus-eyebrow" style="margin:0;">Rapid Enrich Triage · ${esc(index + 1)} of ${esc(queue.length)}</div>
            <h2 style="font-size:18px; margin-top:2px;">${esc(lead.businessName)}</h2>
            <div class="muted">${esc(cat.name)} · ${esc(lead.address || lead.area || 'Malaysia')}</div>
          </div>
          <button class="btn btn-secondary btn-icon" id="tr-close" aria-label="Close">${iconSvg('close', 16)}</button>
        </div>

        <div class="panel-body" style="display:flex; flex-direction:column; gap:14px;">
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>

          <div class="script-box" style="font-size:13px;">
            <strong>10-Second Assembly Line:</strong>
            <br/>1. Press <strong>M</strong> (or tap Open Maps) -> highlight &amp; copy the Google Maps business panel.
            <br/>2. Come back and press <strong>V</strong> (or tap Paste &amp; Enrich) -> auto-saves phone &amp; advances.
            <br/>3. Press <strong>X</strong> to trash junk, or <strong>K</strong> to keep and skip.
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <a class="btn btn-secondary" id="tr-maps" href="${escAttr(mapsUrl)}" target="_blank" rel="noopener noreferrer">
              ${iconSvg('external', 15)} Open Maps (M)
            </a>
            <button type="button" class="btn btn-primary" id="tr-paste">
              ${iconSvg('copy', 15)} Paste & Enrich (V)
            </button>
            <button type="button" class="btn btn-danger" id="tr-trash">
              ${iconSvg('trash', 15)} Mark Dead (X)
            </button>
            <button type="button" class="btn btn-secondary" id="tr-skip">
              Keep / Skip (K) ->
            </button>
          </div>
        </div>
      </div>
    `;

    backdrop.querySelector('#tr-close')?.addEventListener('click', cleanupAndClose);
    backdrop.querySelector('#tr-paste')?.addEventListener('click', () => void handleEnrich());
    backdrop.querySelector('#tr-trash')?.addEventListener('click', () => void handleTrash());
    backdrop.querySelector('#tr-skip')?.addEventListener('click', () => {
      index += 1;
      render();
    });
  };

  render();
}

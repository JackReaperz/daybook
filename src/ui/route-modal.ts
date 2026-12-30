import { CATEGORY_MAP, STAGE_MAP } from '../data';
import { esc, escAttr, safeUrl } from '../html-utils';
import { normalizeMyPhone } from '../services/phone';
import { buildFieldRoute } from '../services/route';
import { playClickTick, playSuccessChime } from '../services/tactile';
import type { Lead } from '../types';
import { iconSvg } from './icons';

export interface RouteModalOptions {
  leads: Lead[];
  startLat: number;
  startLng: number;
  startLabel: string;
  onSelectLead: (leadId: string) => void;
  onMarkVisited: (leadId: string) => Promise<void>;
}

export function openFieldRouteModal(
  backdrop: HTMLElement,
  opts: RouteModalOptions,
): void {
  let includeCold = false;
  const visitedIds = new Set<string>();

  const close = () => {
    backdrop.classList.remove('open');
    backdrop.innerHTML = '';
  };

  const render = () => {
    backdrop.classList.add('open');
    const plan = buildFieldRoute(opts.leads, opts.startLat, opts.startLng, includeCold);
    const totalStops = plan.stops.length;
    const clearedCount = plan.stops.filter((s) => visitedIds.has(s.lead.id)).length;
    const pct = totalStops > 0 ? Math.round((clearedCount / totalStops) * 100) : 0;
    const nextActiveIdx = plan.stops.findIndex((s) => !visitedIds.has(s.lead.id));

    backdrop.innerHTML = `
      <div class="modal-card" style="max-width:700px;">
        <div class="panel-head">
          <div>
            <div class="dossier-kicker" style="margin:0;">Field Route Clipboard · Nearest-Neighbour</div>
            <h2 class="panel-title" style="font-size:17px; margin-top:2px;">
              Start: ${esc(opts.startLabel)} · ${esc(totalStops)} stops · ~${esc(plan.totalKm)} km
            </h2>
          </div>
          <button class="btn btn-secondary btn-icon" id="rt-close" aria-label="Close">${iconSvg('close', 16)}</button>
        </div>

        <div class="panel-body">
          <div class="route-mission-bar">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
              <strong class="mono" style="font-size:12.5px;">Mission Progress: ${esc(clearedCount)} / ${esc(totalStops)} Stops Cleared (${esc(pct)}%)</strong>
              <label class="toggle-chip" style="padding:3px 8px;">
                <input type="checkbox" id="rt-include-cold" ${includeCold ? 'checked' : ''} />
                <span>Include Cold Walk-Ins</span>
              </label>
            </div>
            <div class="watch-track">
              <div class="watch-fill" style="width:${pct}%;"></div>
            </div>
          </div>

          ${
            totalStops === 0
              ? `<div class="empty-state">
                  <p><strong>No geocoded stops in this filter.</strong></p>
                  <p class="muted">Move leads from Scout into Follow Up / Appointed, or toggle "Include Cold Walk-Ins" above.</p>
                </div>`
              : `<div class="route-timeline">
                  ${plan.stops
                    .map((stop, idx) => {
                      const cat = CATEGORY_MAP[stop.lead.category];
                      const stage = STAGE_MAP[stop.lead.stage];
                      const norm = normalizeMyPhone(stop.lead.phone);
                      const isVisited = visitedIds.has(stop.lead.id);
                      const isActive = idx === nextActiveIdx;
                      const estMin = Math.max(2, Math.round(stop.legKm * 3.2));
                      const isLast = idx === totalStops - 1;

                      return `
                        <div class="route-stop-node ${isVisited ? 'visited' : ''} ${isActive ? 'active' : ''}">
                          <div class="route-spine-col">
                            <span class="route-node-badge">${isVisited ? '✓' : esc(String(idx + 1).padStart(2, '0'))}</span>
                            ${isLast ? '' : '<span class="route-connector"></span>'}
                          </div>
                          <article class="route-stop-card">
                            <div class="route-leg-label">
                              ${idx === 0 ? `From ${esc(opts.startLabel)}` : `From Stop ${esc(idx)}`}: +${esc(stop.legKm)} km · ~${esc(estMin)} min drive
                              ${isActive ? ' · ACTIVE OBJECTIVE' : ''}
                            </div>
                            <div class="osm-card-head">
                              <div>
                                <div style="font-weight:700; font-size:14.5px; ${isVisited ? 'text-decoration:line-through;' : ''}">
                                  ${esc(stop.lead.businessName)}
                                </div>
                                <div class="muted" style="font-size:12px;">
                                  ${esc(cat.name)} · ${esc(stage.label)} · ${esc(stop.lead.area || 'Malaysia')}
                                </div>
                              </div>
                              <div class="row-actions">
                                ${
                                  isVisited
                                    ? `<span class="route-stamp">Visited</span>`
                                    : `<button type="button" class="btn btn-primary btn-xs" data-rt-visit="${escAttr(stop.lead.id)}">${iconSvg('check', 12)} Stamp Visited</button>`
                                }
                                <button type="button" class="btn btn-secondary btn-xs" data-rt-open="${escAttr(stop.lead.id)}">Cockpit</button>
                              </div>
                            </div>
                            <div class="row-actions" style="margin-top:8px;">
                              <a class="btn btn-secondary btn-xs" href="${escAttr(stop.wazeUrl)}" target="_blank" rel="noopener noreferrer">
                                ${iconSvg('external', 12)} Waze
                              </a>
                              <a class="btn btn-secondary btn-xs" href="${escAttr(stop.mapsUrl)}" target="_blank" rel="noopener noreferrer">
                                ${iconSvg('external', 12)} Maps
                              </a>
                              ${
                                norm.telHref
                                  ? `<a class="btn btn-secondary btn-xs" href="${escAttr(safeUrl(norm.telHref))}">${iconSvg('phone', 12)} Call</a>`
                                  : ''
                              }
                            </div>
                          </article>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </div>
    `;

    backdrop.querySelector('#rt-close')?.addEventListener('click', close);
    backdrop.querySelector<HTMLInputElement>('#rt-include-cold')?.addEventListener('change', (e) => {
      includeCold = (e.target as HTMLInputElement).checked;
      render();
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-rt-visit]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.rtVisit;
        if (!id) return;
        await opts.onMarkVisited(id);
        visitedIds.add(id);
        if (visitedIds.size === totalStops) playSuccessChime();
        else playClickTick();
        render();
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-rt-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.rtOpen;
        if (id) {
          close();
          opts.onSelectLead(id);
        }
      });
    });
  };

  render();
}

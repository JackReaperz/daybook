import { CATEGORY_MAP, STAGE_MAP } from '../data';
import { esc, escAttr, safeUrl } from '../html-utils';
import { normalizeMyPhone } from '../services/phone';
import { buildFieldRoute } from '../services/route';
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

    backdrop.innerHTML = `
      <div class="modal-card" style="max-width:680px;">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Today's Field Route (Nearest-Neighbour)</h2>
            <div class="muted">
              Start: ${esc(opts.startLabel)} · ${esc(plan.stops.length)} stop${plan.stops.length === 1 ? '' : 's'} · ~${esc(plan.totalKm)} km straight-line
            </div>
          </div>
          <button class="btn btn-secondary btn-icon" id="rt-close" aria-label="Close">${iconSvg('close', 16)}</button>
        </div>

        <div class="panel-body">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px; flex-wrap:wrap;">
            <label class="toggle-chip">
              <input type="checkbox" id="rt-include-cold" ${includeCold ? 'checked' : ''} />
              <span>Include Cold Walk-Ins with coordinates</span>
            </label>
            <span class="muted">Ordered stop-by-stop to minimize backtracking</span>
          </div>

          ${
            plan.stops.length === 0
              ? `<div class="empty-state">
                  <p><strong>No geocoded stops in this filter.</strong></p>
                  <p class="muted">Move leads from OpenStreetMap into Follow Up / Appointed, or toggle "Include Cold Walk-Ins" above.</p>
                </div>`
              : `<div style="display:flex; flex-direction:column; gap:10px;">
                  ${plan.stops
                    .map((stop, idx) => {
                      const cat = CATEGORY_MAP[stop.lead.category];
                      const stage = STAGE_MAP[stop.lead.stage];
                      const norm = normalizeMyPhone(stop.lead.phone);
                      const isVisited = visitedIds.has(stop.lead.id);
                      return `
                        <article class="osm-card" style="cursor:default; ${isVisited ? 'opacity:0.55;' : ''}">
                          <div class="osm-card-head">
                            <div>
                              <div style="font-weight:700; font-size:14px; ${isVisited ? 'text-decoration:line-through;' : ''}">
                                Stop ${esc(idx + 1)} · ${esc(stop.lead.businessName)}
                              </div>
                              <div class="muted" style="font-size:12px;">
                                ${esc(cat.name)} · ${esc(stage.label)} · +${esc(stop.legKm)} km from previous · ${esc(stop.lead.area || 'Malaysia')}
                              </div>
                            </div>
                            <div class="row-actions">
                              <button type="button" class="btn btn-secondary btn-xs" data-rt-visit="${escAttr(stop.lead.id)}" ${isVisited ? 'disabled' : ''}>
                                ${iconSvg('check', 12)} ${isVisited ? 'Visited' : 'Mark Visited'}
                              </button>
                              <button type="button" class="btn btn-secondary btn-xs" data-rt-open="${escAttr(stop.lead.id)}">
                                Open
                              </button>
                            </div>
                          </div>
                          <div class="row-actions" style="margin-top:8px;">
                            <a class="btn btn-primary btn-xs" href="${escAttr(stop.wazeUrl)}" target="_blank" rel="noopener noreferrer">
                              ${iconSvg('external', 12)} Waze
                            </a>
                            <a class="btn btn-secondary btn-xs" href="${escAttr(stop.mapsUrl)}" target="_blank" rel="noopener noreferrer">
                              ${iconSvg('external', 12)} Google Maps
                            </a>
                            ${
                              norm.telHref
                                ? `<a class="btn btn-secondary btn-xs" href="${escAttr(safeUrl(norm.telHref))}">${iconSvg('phone', 12)} Call</a>`
                                : ''
                            }
                          </div>
                        </article>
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

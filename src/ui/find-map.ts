import type * as LeafletNS from 'leaflet';
import { BUSINESS_CATEGORIES, CATEGORY_MAP } from '../data';
import { db } from '../db';
import { esc, escAttr, safeUrl } from '../html-utils';
import { findDuplicate } from '../services/dedupe';
import { getUiCopy } from '../services/i18n';
import { lookupMalaysiaTown, searchOverpassLeads } from '../services/overpass';
import { normalizeMyPhone } from '../services/phone';
import type { CategoryKey, Lead, TerritorySweep } from '../types';
import type { FindHandlers, FindState } from './find';
import { iconSvg } from './icons';
import { showToast } from './toast';

let leafletLib: typeof LeafletNS | null = null;
let activeMap: LeafletNS.Map | null = null;
let overlayLayer: LeafletNS.LayerGroup | null = null;
let clusterLayer: LeafletNS.LayerGroup | null = null;
let mountedContainer: HTMLElement | null = null;
const activeMarkers = new Map<string, LeafletNS.CircleMarker>();

async function ensureLeaflet(): Promise<typeof LeafletNS> {
  if (!leafletLib) {
    await import('leaflet/dist/leaflet.css');
    const mod = await import('leaflet');
    const L = (mod.default ?? mod) as unknown as typeof LeafletNS;
    (window as unknown as { L?: typeof LeafletNS }).L = L;
    await import('leaflet.markercluster');
    leafletLib = L;
  }
  return leafletLib;
}

export function destroyFindMap(): void {
  activeMarkers.clear();
  overlayLayer = null;
  clusterLayer = null;
  mountedContainer = null;
  if (activeMap) {
    activeMap.remove();
    activeMap = null;
  }
}

export function invalidateFindMapSize(): void {
  if (!activeMap) return;
  setTimeout(() => {
    activeMap?.invalidateSize({ animate: false });
  }, 220);
}

export async function runOsmSearch(
  state: FindState,
  onRefresh: () => void,
): Promise<void> {
  if (state.selectedCategories.length === 0) {
    showToast('Select at least one category first');
    return;
  }
  state.isSearching = true;
  catPickerOpen = false;
  state.statusMessage = 'Searching local map directory...';
  onRefresh();

  try {
    const res = await searchOverpassLeads(
      state.lat,
      state.lng,
      state.radiusMeters,
      state.selectedCategories,
      state.areaLabel || 'Malaysia',
    );
    state.results = res.leads;
    state.statusMessage = `Found ${res.leads.length} places.`;
    const sweep: TerritorySweep = {
      id: `sweep-${Date.now()}`,
      areaLabel: state.areaLabel || 'Malaysia',
      categories: [...state.selectedCategories],
      lat: state.lat,
      lng: state.lng,
      radiusMeters: state.radiusMeters,
      resultCount: res.leads.length,
      sweptAt: new Date().toISOString(),
    };
    await db.sweeps.put(sweep).catch(() => undefined);
    state.recentSweeps = [sweep, ...state.recentSweeps].slice(0, 6);
    showToast(state.statusMessage);
  } catch (err) {
    state.statusMessage = `Overpass error: ${err instanceof Error ? err.message : 'timeout'}. Try 3 km.`;
    showToast(state.statusMessage);
  } finally {
    state.isSearching = false;
    onRefresh();
  }
}

let catPickerOpen = false;
const RAIL_WIDTH_KEY = 'lm_scout_rail_w';
const RAIL_POS_KEY = 'lm_scout_rail_pos';
const DEFAULT_RAIL_WIDTH = 360;

function getSavedRailWidth(): number {
  if (typeof localStorage === 'undefined') return DEFAULT_RAIL_WIDTH;
  const n = Number(localStorage.getItem(RAIL_WIDTH_KEY));
  return Number.isFinite(n) && n >= 280 && n <= 620 ? n : DEFAULT_RAIL_WIDTH;
}

function getSavedRailPos(): { left: number; top: number } | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(RAIL_POS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { left?: number; top?: number };
    if (typeof p.left === 'number' && typeof p.top === 'number') {
      return { left: Math.max(8, p.left), top: Math.max(8, p.top) };
    }
  } catch {
    return null;
  }
  return null;
}

export function renderOsmTab(
  body: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  const needsMount = !activeMap || mountedContainer !== body;

  if (needsMount) {
    destroyFindMap();
    const initialW = getSavedRailWidth();
    const pos = getSavedRailPos();
    const posStyle = pos ? `left:${pos.left}px; top:${pos.top}px;` : '';
    body.innerHTML = `
      <div class="scout-map-stage">
        <div class="map-box" id="osm-leaflet-map"></div>
        <div class="scout-floating-rail" id="scout-floating-rail" style="width:${initialW}px; ${posStyle}">
          <div class="scout-drag-bar" id="scout-drag-bar" title="Drag to move panel">
            <span class="scout-drag-grip"></span>
            <span style="font-size:10.5px; color:var(--text-muted); font-weight:600; letter-spacing:0.04em; text-transform:uppercase;">${esc(getUiCopy().scoutDragLabel)}</span>
          </div>
          <div class="scout-rail-head" id="osm-controls-slot"></div>
          <div class="scout-rail-list" id="osm-results-slot"></div>
          <div class="scout-resize-handle" id="scout-resize-handle" title="Drag to resize panel"></div>
        </div>
        <div class="scout-map-legend" id="osm-map-caption"></div>
      </div>
    `;
    mountedContainer = body;
    bindRailResize(body);
    bindRailMove(body);
  }

  updateControlsAndResults(body, existingLeads, state, handlers);
  void syncLeafletLayers(body, state, handlers, needsMount);
}

function bindRailMove(body: HTMLElement): void {
  const stage = body.querySelector<HTMLElement>('.scout-map-stage');
  const rail = body.querySelector<HTMLElement>('#scout-floating-rail');
  const bar = body.querySelector<HTMLElement>('#scout-drag-bar');
  if (!stage || !rail || !bar) return;

  bar.addEventListener('pointerdown', (startEvt) => {
    startEvt.preventDefault();
    const stageRect = stage.getBoundingClientRect();
    const railRect = rail.getBoundingClientRect();
    const offsetX = startEvt.clientX - railRect.left;
    const offsetY = startEvt.clientY - railRect.top;
    bar.classList.add('dragging');

    const onMove = (moveEvt: PointerEvent) => {
      const maxLeft = Math.max(12, stageRect.width - railRect.width - 12);
      const maxTop = Math.max(12, stageRect.height - 160);
      const nextLeft = Math.min(maxLeft, Math.max(8, Math.round(moveEvt.clientX - stageRect.left - offsetX)));
      const nextTop = Math.min(maxTop, Math.max(8, Math.round(moveEvt.clientY - stageRect.top - offsetY)));
      rail.style.left = `${nextLeft}px`;
      rail.style.top = `${nextTop}px`;
    };
    const onUp = () => {
      bar.classList.remove('dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          RAIL_POS_KEY,
          JSON.stringify({ left: parseInt(rail.style.left, 10) || 16, top: parseInt(rail.style.top, 10) || 16 }),
        );
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });
}

function bindRailResize(body: HTMLElement): void {
  const rail = body.querySelector<HTMLElement>('#scout-floating-rail');
  const handle = body.querySelector<HTMLElement>('#scout-resize-handle');
  if (!rail || !handle) return;

  handle.addEventListener('pointerdown', (startEvt) => {
    startEvt.preventDefault();
    const startX = startEvt.clientX;
    const startW = rail.getBoundingClientRect().width;
    handle.classList.add('dragging');

    const onMove = (moveEvt: PointerEvent) => {
      const nextW = Math.min(620, Math.max(280, Math.round(startW + (moveEvt.clientX - startX))));
      rail.style.width = `${nextW}px`;
    };
    const onUp = () => {
      handle.classList.remove('dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const finalW = Math.round(rail.getBoundingClientRect().width);
      if (typeof localStorage !== 'undefined') localStorage.setItem(RAIL_WIDTH_KEY, String(finalW));
      invalidateFindMapSize();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });
}

function updateControlsAndResults(
  body: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  const controlsSlot = body.querySelector<HTMLElement>('#osm-controls-slot');
  const resultsSlot = body.querySelector<HTMLElement>('#osm-results-slot');
  const captionSlot = body.querySelector<HTMLElement>('#osm-map-caption');
  if (!controlsSlot || !resultsSlot) return;

  const prevCatScroll = controlsSlot.querySelector<HTMLElement>('.cat-dropdown-menu')?.scrollTop ?? 0;
  const prevResultsScroll = resultsSlot.scrollTop;

  const ui = getUiCopy();
  const osmCategories = BUSINESS_CATEGORIES.filter((c) => c.osmTags.length > 0);
  const visibleResults = state.hasPhoneOnly
    ? state.results.filter((r) => r.hasPhone)
    : state.results;

  controlsSlot.innerHTML = `
    <form class="find-toolbar" id="osm-town-form">
      <input
        class="input"
        id="osm-town-input"
        placeholder="${escAttr(ui.townPlaceholder)}"
        value="${escAttr(state.areaLabel)}"
        style="flex:1; min-width:150px;"
      />
      <button type="submit" class="btn btn-secondary btn-sm">
        ${iconSvg('search', 14)} ${esc(ui.goBtn)}
      </button>
      <button type="button" class="btn btn-secondary btn-sm" id="osm-reset-rail" title="Reset panel size & position">
        ${iconSvg('reset', 13)}
      </button>
    </form>

    <div class="find-toolbar">
      <select class="select" id="osm-radius" style="width:96px;">
        <option value="1000" ${state.radiusMeters === 1000 ? 'selected' : ''}>1 km</option>
        <option value="3000" ${state.radiusMeters === 3000 ? 'selected' : ''}>3 km</option>
        <option value="5000" ${state.radiusMeters === 5000 ? 'selected' : ''}>5 km</option>
        <option value="10000" ${state.radiusMeters === 10000 ? 'selected' : ''}>10 km</option>
      </select>
      <label class="toggle-chip">
        <input type="checkbox" id="osm-phone-only" ${state.hasPhoneOnly ? 'checked' : ''} />
        <span>${esc(ui.phoneOnly)}</span>
      </label>
      <button class="btn btn-primary btn-sm" id="osm-search-btn" ${state.isSearching ? 'disabled' : ''} style="margin-left:auto;">
        ${iconSvg('search', 14)} ${state.isSearching ? esc(ui.searching) : esc(ui.searchArea)}
      </button>
    </div>

    <div class="cat-dropdown-wrap">
      <div class="row-actions" style="justify-content:space-between; align-items:center;">
        <button type="button" class="btn btn-secondary btn-xs" id="osm-toggle-cats">
          ${esc(ui.categoriesLabel)} (${esc(state.selectedCategories.length)}) ${catPickerOpen ? '▲' : '▼'}
        </button>
        <span class="muted" style="font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:200px;">
          ${esc(
            state.selectedCategories
              .map((k) => CATEGORY_MAP[k]?.name ?? k)
              .slice(0, 2)
              .join(', ') + (state.selectedCategories.length > 2 ? ` +${state.selectedCategories.length - 2}` : ''),
          )}
        </span>
      </div>
      ${
        catPickerOpen
          ? `<div class="cat-dropdown-menu">
              ${osmCategories
                .map(
                  (c) => `
                  <button
                    type="button"
                    class="pill ${state.selectedCategories.includes(c.key) ? 'active' : ''}"
                    data-osm-cat="${escAttr(c.key)}"
                  >
                    ${esc(c.name)} · ${esc(c.score)}
                  </button>
                `,
                )
                .join('')}
            </div>`
          : ''
      }
    </div>

    <div class="row-actions" style="align-items:center; justify-content:space-between;">
      <span class="muted">${esc(state.statusMessage || 'Click map to move pin, then press Search Area.')}</span>
      ${
        visibleResults.length > 0
          ? `<button class="btn btn-secondary btn-xs" id="osm-add-all-btn">
              ${iconSvg('plus', 12)} ${esc(ui.addAllBtn)} (${esc(visibleResults.length)})
            </button>`
          : ''
      }
    </div>
    ${
      state.recentSweeps.length > 0
        ? `<div class="pill-group" style="margin-top:2px; align-items:center;">
            ${state.recentSweeps
              .slice(0, 4)
              .map(
                (sw) => `
                <button type="button" class="pill" data-sweep-id="${escAttr(sw.id)}" title="Jump back to this swept territory">
                  ${esc(sw.areaLabel)} (${esc(sw.resultCount)})
                </button>
              `,
              )
              .join('')}
            <button type="button" class="btn btn-secondary btn-xs" id="osm-clear-sweeps" title="Clear recent area search history">
              Clear
            </button>
          </div>`
        : ''
    }
  `;

  if (captionSlot) {
    captionSlot.innerHTML = `
      <span>Pin: ${esc(state.lat.toFixed(4))}, ${esc(state.lng.toFixed(4))} · Green = has phone · Teal = needs enrichment</span>
      <span>Data © OpenStreetMap contributors</span>
    `;
  }

  resultsSlot.innerHTML =
    visibleResults.length === 0
      ? `<div class="empty-state" style="padding:28px 12px;"><p class="muted">${esc(ui.noScoutResults)}</p></div>`
      : visibleResults
          .map((item) => {
            const cat = CATEGORY_MAP[item.category ?? 'other'];
            const norm = normalizeMyPhone(item.phone ?? '');
            const dup = findDuplicate(
              {
                businessName: item.businessName,
                area: item.area ?? '',
                phone: item.phone ?? '',
                phoneNormalized: norm.e164,
                dedupeKey: '',
              },
              existingLeads,
            );
            const googlePhone = `https://www.google.com/search?q=${encodeURIComponent(`"${item.businessName}" ${item.area || 'Malaysia'} phone`)}`;
            const mapsHref = safeUrl(item.mapsUrl);

            return `
              <article class="osm-card" data-osm-card="${escAttr(item.osmId)}">
                <div class="osm-card-head">
                  <div style="min-width:0;">
                    <div style="font-weight:700; font-size:13.5px;">${esc(item.businessName)}</div>
                    <div class="muted" style="font-size:12px;">${esc(cat.name)} · ${esc(item.address || item.area || 'Malaysia')}</div>
                  </div>
                  <button class="btn btn-primary btn-xs" data-add-osm="${escAttr(item.osmId)}" ${dup ? 'disabled' : ''}>
                    ${dup ? 'Saved' : '+ Add'}
                  </button>
                </div>
                <div class="row-actions" style="margin-top:8px; align-items:center;">
                  ${
                    item.phone
                      ? `<a class="badge" href="${escAttr(safeUrl(norm.telHref))}" style="text-decoration:none; color:var(--success);">${iconSvg('phone', 11)} ${esc(item.phone)}</a>`
                      : `<a class="btn btn-secondary btn-xs" href="${escAttr(googlePhone)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 11)} Find Phone</a>`
                  }
                  ${
                    mapsHref
                      ? `<a class="btn btn-secondary btn-xs" href="${escAttr(mapsHref)}" target="_blank" rel="noopener noreferrer">${iconSvg('external', 11)} Google Maps</a>`
                      : ''
                  }
                  ${dup ? `<span class="badge" style="color:var(--warm);">In pipeline</span>` : ''}
                </div>
              </article>
            `;
          })
          .join('');

  const nextCatMenu = controlsSlot.querySelector<HTMLElement>('.cat-dropdown-menu');
  if (nextCatMenu && prevCatScroll > 0) nextCatMenu.scrollTop = prevCatScroll;
  if (prevResultsScroll > 0) resultsSlot.scrollTop = prevResultsScroll;

  const rerenderSoft = () => {
    updateControlsAndResults(body, existingLeads, state, handlers);
    void syncLeafletLayers(body, state, handlers, false);
  };

  controlsSlot.querySelector<HTMLFormElement>('#osm-town-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const town = controlsSlot.querySelector<HTMLInputElement>('#osm-town-input')?.value.trim() ?? '';
    if (!town) return;
    try {
      state.statusMessage = `Locating ${town}...`;
      rerenderSoft();
      const loc = await lookupMalaysiaTown(town);
      if (!loc) {
        state.statusMessage = `No Malaysian location matched "${town}".`;
        showToast(state.statusMessage);
      } else {
        state.lat = loc.lat;
        state.lng = loc.lng;
        state.areaLabel = town;
        state.statusMessage = `Centered on ${loc.displayName.split(',').slice(0, 2).join(',')}`;
        activeMap?.setView([state.lat, state.lng], state.radiusMeters >= 10000 ? 11 : 13);
      }
      rerenderSoft();
    } catch (err) {
      state.statusMessage = `Town lookup failed: ${err instanceof Error ? err.message : 'network error'}`;
      showToast(state.statusMessage);
      rerenderSoft();
    }
  });

  controlsSlot.querySelector<HTMLSelectElement>('#osm-radius')?.addEventListener('change', (e) => {
    state.radiusMeters = Number((e.target as HTMLSelectElement).value) || 3000;
    rerenderSoft();
  });

  controlsSlot.querySelector<HTMLInputElement>('#osm-phone-only')?.addEventListener('change', (e) => {
    state.hasPhoneOnly = (e.target as HTMLInputElement).checked;
    rerenderSoft();
  });

  controlsSlot.querySelector('#osm-reset-rail')?.addEventListener('click', () => {
    const rail = body.querySelector<HTMLElement>('#scout-floating-rail');
    if (rail) {
      rail.style.width = `${DEFAULT_RAIL_WIDTH}px`;
      rail.style.left = '';
      rail.style.top = '';
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(RAIL_WIDTH_KEY, String(DEFAULT_RAIL_WIDTH));
      localStorage.removeItem(RAIL_POS_KEY);
    }
    invalidateFindMapSize();
    showToast('Panel size & position reset');
  });

  controlsSlot.querySelector('#osm-toggle-cats')?.addEventListener('click', () => {
    catPickerOpen = !catPickerOpen;
    rerenderSoft();
  });

  controlsSlot.querySelectorAll<HTMLButtonElement>('[data-osm-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.osmCat as CategoryKey | undefined;
      if (!cat) return;
      state.selectedCategories = state.selectedCategories.includes(cat)
        ? state.selectedCategories.filter((c) => c !== cat)
        : [...state.selectedCategories, cat];
      rerenderSoft();
    });
  });

  controlsSlot.querySelector('#osm-search-btn')?.addEventListener('click', () => {
    void runOsmSearch(state, rerenderSoft);
  });

  controlsSlot.querySelector('#osm-add-all-btn')?.addEventListener('click', async () => {
    const res = await handlers.onBulkAddLeads(visibleResults);
    showToast(`Added ${res.added} new leads (${res.skipped} duplicates skipped)`);
  });

  controlsSlot.querySelector('#osm-clear-sweeps')?.addEventListener('click', async () => {
    await db.sweeps.clear().catch(() => undefined);
    state.recentSweeps = []; rerenderSoft(); showToast('Scout search history cleared');
  });

  controlsSlot.querySelectorAll<HTMLButtonElement>('[data-sweep-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sw = state.recentSweeps.find((s) => s.id === btn.dataset.sweepId);
      if (!sw) return;
      Object.assign(state, { lat: sw.lat, lng: sw.lng, areaLabel: sw.areaLabel, radiusMeters: sw.radiusMeters, selectedCategories: [...sw.categories] });
      activeMap?.setView([sw.lat, sw.lng], sw.radiusMeters <= 1000 ? 15 : 13);
      rerenderSoft();
    });
  });

  resultsSlot.querySelectorAll<HTMLElement>('[data-osm-card]').forEach((card) => {
    card.addEventListener('click', (evt) => {
      if ((evt.target as HTMLElement).closest('a, button')) return;
      const osmId = card.dataset.osmCard;
      const item = visibleResults.find((r) => r.osmId === osmId);
      if (item && item.lat !== null && item.lng !== null && activeMap) {
        activeMap.flyTo([item.lat, item.lng], 16, { duration: 0.45 });
        activeMarkers.get(item.osmId)?.openPopup();
      }
    });
  });

  resultsSlot.querySelectorAll<HTMLButtonElement>('[data-add-osm]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const osmId = btn.dataset.addOsm;
      const item = visibleResults.find((r) => r.osmId === osmId);
      if (!item) return;
      await handlers.onAddSingleLead(item);
    });
  });
}

async function syncLeafletLayers(
  body: HTMLElement,
  state: FindState,
  handlers: FindHandlers,
  shouldInit: boolean,
): Promise<void> {
  const mapEl = body.querySelector<HTMLElement>('#osm-leaflet-map');
  if (!mapEl) return;

  const L = await ensureLeaflet();

  if (shouldInit || !activeMap) {
    const zoom = state.radiusMeters >= 10000 ? 11 : state.radiusMeters >= 5000 ? 12 : 13;
    activeMap = L.map(mapEl, { zoomControl: true }).setView([state.lat, state.lng], zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(activeMap);
    overlayLayer = L.layerGroup().addTo(activeMap);
    const lWithCluster = L as unknown as { markerClusterGroup?: () => LeafletNS.LayerGroup };
    clusterLayer = lWithCluster.markerClusterGroup
      ? lWithCluster.markerClusterGroup().addTo(activeMap)
      : L.layerGroup().addTo(activeMap);

    activeMap.on('click', (evt: LeafletNS.LeafletMouseEvent) => {
      state.lat = evt.latlng.lat;
      state.lng = evt.latlng.lng;
      handlers.onStateChange();
    });
  }

  if (!overlayLayer || !clusterLayer) return;
  overlayLayer.clearLayers();
  clusterLayer.clearLayers();
  activeMarkers.clear();

  L.circle([state.lat, state.lng], {
    radius: state.radiusMeters,
    color: '#0f4c5c',
    fillColor: '#0f4c5c',
    fillOpacity: 0.08,
    weight: 2,
  }).addTo(overlayLayer);

  L.circleMarker([state.lat, state.lng], {
    radius: 7,
    color: '#ffffff',
    fillColor: '#d97706',
    fillOpacity: 1,
    weight: 2,
  })
    .bindPopup('Search center pin')
    .addTo(overlayLayer);

  const visibleResults = state.hasPhoneOnly
    ? state.results.filter((r) => r.hasPhone)
    : state.results;

  for (const item of visibleResults.slice(0, 200)) {
    if (item.lat === null || item.lng === null) continue;
    const marker = L.circleMarker([item.lat, item.lng], {
      radius: 6,
      color: '#ffffff',
      fillColor: item.hasPhone ? '#059669' : '#0f4c5c',
      fillOpacity: 0.92,
      weight: 1.5,
    })
      .bindPopup(
        `<strong>${esc(item.businessName)}</strong><br/>${esc(item.phone || 'No phone in OSM')}`,
      )
      .addTo(clusterLayer);
    activeMarkers.set(item.osmId, marker);
  }
}

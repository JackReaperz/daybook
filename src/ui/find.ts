import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BUSINESS_CATEGORIES, CATEGORY_MAP } from '../data';
import { esc, escAttr, safeUrl } from '../html-utils';
import { findDuplicate } from '../services/dedupe';
import type { NewLeadInput } from '../services/leads';
import {
  KL_DEFAULT_CENTER,
  lookupMalaysiaTown,
  searchOverpassLeads,
  type OsmLeadCandidate,
} from '../services/overpass';
import { normalizeMyPhone } from '../services/phone';
import { parseSmartPaste } from '../services/smart-paste';
import type { CategoryKey, Lead } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export type FindTab = 'osm' | 'smart-paste' | 'csv';

export interface FindState {
  activeTab: FindTab;
  lat: number;
  lng: number;
  areaLabel: string;
  radiusMeters: number;
  selectedCategories: CategoryKey[];
  hasPhoneOnly: boolean;
  isSearching: boolean;
  statusMessage: string;
  results: OsmLeadCandidate[];
  smartPasteRaw: string;
  smartPasteDraft: NewLeadInput | null;
}

export interface FindHandlers {
  onStateChange: () => void;
  onAddSingleLead: (input: NewLeadInput) => Promise<void>;
  onBulkAddLeads: (inputs: NewLeadInput[]) => Promise<{ added: number; skipped: number }>;
  onOpenCsvImport: () => void;
  onOpenAddLead: () => void;
}

export function createInitialFindState(): FindState {
  return {
    activeTab: 'osm',
    lat: KL_DEFAULT_CENTER.lat,
    lng: KL_DEFAULT_CENTER.lng,
    areaLabel: 'Kuala Lumpur',
    radiusMeters: 3000,
    selectedCategories: ['clinic', 'dental', 'pharmacy'],
    hasPhoneOnly: false,
    isSearching: false,
    statusMessage: '',
    results: [],
    smartPasteRaw: '',
    smartPasteDraft: null,
  };
}

let activeMap: L.Map | null = null;
const activeMarkers = new Map<string, L.CircleMarker>();

export function destroyFindMap(): void {
  activeMarkers.clear();
  if (activeMap) {
    activeMap.remove();
    activeMap = null;
  }
}

export function renderFindLeads(
  container: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  destroyFindMap();

  container.innerHTML = `
    <div class="panel">
      <div class="tab-bar">
        <button class="tab-btn ${state.activeTab === 'osm' ? 'active' : ''}" data-find-tab="osm">
          Live Territory Map (OSM)
        </button>
        <button class="tab-btn ${state.activeTab === 'smart-paste' ? 'active' : ''}" data-find-tab="smart-paste">
          Smart Paste (Google Maps / Web)
        </button>
        <button class="tab-btn ${state.activeTab === 'csv' ? 'active' : ''}" data-find-tab="csv">
          CSV / Manual
        </button>
      </div>
      <div class="panel-body" id="find-tab-body"></div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-find-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.findTab as FindTab | undefined;
      if (tab) {
        state.activeTab = tab;
        handlers.onStateChange();
      }
    });
  });

  const body = container.querySelector<HTMLElement>('#find-tab-body');
  if (!body) return;

  if (state.activeTab === 'osm') {
    renderOsmTab(body, existingLeads, state, handlers);
  } else if (state.activeTab === 'smart-paste') {
    renderSmartPasteTab(body, existingLeads, state, handlers);
  } else {
    renderCsvTab(body, handlers);
  }
}

function renderOsmTab(
  body: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  const osmCategories = BUSINESS_CATEGORIES.filter((c) => c.osmTags.length > 0);
  const visibleResults = state.hasPhoneOnly
    ? state.results.filter((r) => r.hasPhone)
    : state.results;

  body.innerHTML = `
    <div class="find-split">
      <div class="find-left">
        <div class="find-controls">
          <form class="find-toolbar" id="osm-town-form">
            <input
              class="input"
              id="osm-town-input"
              placeholder="Town in Malaysia (e.g. Wangsa Maju, Subang)..."
              value="${escAttr(state.areaLabel)}"
              style="flex:1; min-width:150px;"
            />
            <button type="submit" class="btn btn-secondary btn-sm">
              ${iconSvg('search', 14)} Go
            </button>
          </form>

          <div class="find-toolbar">
            <select class="select" id="osm-radius" style="width:96px;">
              <option value="3000" ${state.radiusMeters === 3000 ? 'selected' : ''}>3 km</option>
              <option value="5000" ${state.radiusMeters === 5000 ? 'selected' : ''}>5 km</option>
              <option value="10000" ${state.radiusMeters === 10000 ? 'selected' : ''}>10 km</option>
            </select>
            <label class="toggle-chip">
              <input type="checkbox" id="osm-phone-only" ${state.hasPhoneOnly ? 'checked' : ''} />
              <span>Phone only</span>
            </label>
            <button class="btn btn-primary btn-sm" id="osm-search-btn" ${state.isSearching ? 'disabled' : ''} style="margin-left:auto;">
              ${iconSvg('search', 14)} ${state.isSearching ? 'Searching...' : 'Search Area'}
            </button>
          </div>

          <div class="pill-group">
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
          </div>

          <div class="row-actions" style="align-items:center; justify-content:space-between;">
            <span class="muted">${esc(state.statusMessage || 'Click map to move pin, then press Search Area.')}</span>
            ${
              visibleResults.length > 0
                ? `<button class="btn btn-secondary btn-xs" id="osm-add-all-btn">
                    ${iconSvg('plus', 12)} Add All (${esc(visibleResults.length)})
                  </button>`
                : ''
            }
          </div>
        </div>

        <div class="find-results-scroll">
          ${renderOsmCards(visibleResults, existingLeads)}
        </div>
      </div>

      <div class="find-map-col">
        <div class="map-box" id="osm-leaflet-map"></div>
        <div class="muted" style="margin-top:6px; font-size:11.5px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
          <span>Pin: ${esc(state.lat.toFixed(4))}, ${esc(state.lng.toFixed(4))} · Green = has phone · Teal = needs enrichment</span>
          <span>Data © OpenStreetMap contributors</span>
        </div>
      </div>
    </div>
  `;

  initLeafletMap(body, state, visibleResults, handlers);

  body.querySelector<HTMLFormElement>('#osm-town-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const town = body.querySelector<HTMLInputElement>('#osm-town-input')?.value.trim() ?? '';
    if (!town) return;
    try {
      state.statusMessage = `Locating ${town}...`;
      const loc = await lookupMalaysiaTown(town);
      if (!loc) {
        state.statusMessage = `No Malaysian location matched "${town}".`;
        showToast(state.statusMessage);
      } else {
        state.lat = loc.lat;
        state.lng = loc.lng;
        state.areaLabel = town;
        state.statusMessage = `Centered on ${loc.displayName.split(',').slice(0, 2).join(',')}`;
      }
      handlers.onStateChange();
    } catch (err) {
      state.statusMessage = `Town lookup failed: ${err instanceof Error ? err.message : 'network error'}`;
      showToast(state.statusMessage);
      handlers.onStateChange();
    }
  });

  body.querySelector<HTMLSelectElement>('#osm-radius')?.addEventListener('change', (e) => {
    state.radiusMeters = Number((e.target as HTMLSelectElement).value) || 3000;
    handlers.onStateChange();
  });

  body.querySelector<HTMLInputElement>('#osm-phone-only')?.addEventListener('change', (e) => {
    state.hasPhoneOnly = (e.target as HTMLInputElement).checked;
    handlers.onStateChange();
  });

  body.querySelectorAll<HTMLButtonElement>('[data-osm-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.osmCat as CategoryKey | undefined;
      if (!cat) return;
      if (state.selectedCategories.includes(cat)) {
        state.selectedCategories = state.selectedCategories.filter((c) => c !== cat);
      } else {
        state.selectedCategories = [...state.selectedCategories, cat];
      }
      handlers.onStateChange();
    });
  });

  body.querySelector('#osm-search-btn')?.addEventListener('click', async () => {
    if (state.selectedCategories.length === 0) {
      showToast('Select at least one category first');
      return;
    }
    state.isSearching = true;
    state.statusMessage = 'Querying Overpass API...';
    handlers.onStateChange();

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
      showToast(state.statusMessage);
    } catch (err) {
      state.statusMessage = `Overpass error: ${err instanceof Error ? err.message : 'timeout'}. Try 3 km.`;
      showToast(state.statusMessage);
    } finally {
      state.isSearching = false;
      handlers.onStateChange();
    }
  });

  body.querySelector('#osm-add-all-btn')?.addEventListener('click', async () => {
    const res = await handlers.onBulkAddLeads(visibleResults);
    showToast(`Added ${res.added} new leads (${res.skipped} duplicates skipped)`);
  });

  body.querySelectorAll<HTMLElement>('[data-osm-card]').forEach((card) => {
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

  body.querySelectorAll<HTMLButtonElement>('[data-add-osm]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const osmId = btn.dataset.addOsm;
      const item = visibleResults.find((r) => r.osmId === osmId);
      if (!item) return;
      await handlers.onAddSingleLead(item);
    });
  });
}

function initLeafletMap(
  body: HTMLElement,
  state: FindState,
  visibleResults: OsmLeadCandidate[],
  handlers: FindHandlers,
): void {
  const mapEl = body.querySelector<HTMLElement>('#osm-leaflet-map');
  if (!mapEl) return;

  const zoom = state.radiusMeters >= 10000 ? 11 : state.radiusMeters >= 5000 ? 12 : 13;
  const map = L.map(mapEl, { zoomControl: true }).setView([state.lat, state.lng], zoom);
  activeMap = map;

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map);

  L.circle([state.lat, state.lng], {
    radius: state.radiusMeters,
    color: '#0f4c5c',
    fillColor: '#0f4c5c',
    fillOpacity: 0.08,
    weight: 2,
  }).addTo(map);

  L.circleMarker([state.lat, state.lng], {
    radius: 7,
    color: '#ffffff',
    fillColor: '#d97706',
    fillOpacity: 1,
    weight: 2,
  })
    .bindPopup('Search center pin')
    .addTo(map);

  for (const item of visibleResults.slice(0, 150)) {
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
      .addTo(map);
    activeMarkers.set(item.osmId, marker);
  }

  map.on('click', (evt: L.LeafletMouseEvent) => {
    state.lat = evt.latlng.lat;
    state.lng = evt.latlng.lng;
    handlers.onStateChange();
  });
}

function renderOsmCards(results: OsmLeadCandidate[], existingLeads: Lead[]): string {
  if (results.length === 0) {
    return `<div class="empty-state" style="padding:28px 12px;"><p class="muted">No results yet. Pick categories and click Search Area.</p></div>`;
  }

  return results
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
}

function renderSmartPasteTab(
  body: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  const draft = state.smartPasteDraft;
  const dup = draft
    ? findDuplicate(
        {
          businessName: draft.businessName,
          area: draft.area ?? '',
          phone: draft.phone ?? '',
          phoneNormalized: normalizeMyPhone(draft.phone ?? '').e164,
          dedupeKey: '',
        },
        existingLeads,
      )
    : null;

  body.innerHTML = `
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:16px;">
      <div>
        <div class="section-label">1. Paste Google Maps Highlight / Facebook About / Website Text</div>
        <textarea
          class="textarea"
          id="sp-raw"
          style="min-height:220px;"
          placeholder="Highlight and copy any Google Maps business panel (including ratings, address, wa.me links, Plus Codes) and paste here..."
        >${esc(state.smartPasteRaw)}</textarea>
        <div class="row-actions" style="margin-top:10px;">
          <button class="btn btn-primary btn-sm" id="sp-extract-btn">Extract Details</button>
          <button class="btn btn-secondary btn-sm" id="sp-clear-btn">Clear</button>
        </div>
      </div>

      <div>
        <div class="section-label">2. Verify & Save to Pipeline</div>
        ${
          draft
            ? `
              ${
                dup
                  ? `<div style="padding:8px 10px; margin-bottom:10px; border-radius:6px; background:var(--warm-soft); color:var(--warm); font-size:12.5px;">
                      Possible duplicate of <strong>${esc(dup.existing.businessName)}</strong> (matched by ${esc(dup.reason)}).
                    </div>`
                  : ''
              }
              <form id="sp-save-form" class="form-grid">
                <div class="form-field full">
                  <label class="field-label" for="sp-biz">Business Name *</label>
                  <input class="input" id="sp-biz" required value="${escAttr(draft.businessName)}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-pic">PIC Name</label>
                  <input class="input" id="sp-pic" value="${escAttr(draft.picName ?? '')}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-cat">Category</label>
                  <select class="select" id="sp-cat">
                    ${BUSINESS_CATEGORIES.map(
                      (c) => `<option value="${escAttr(c.key)}" ${draft.category === c.key ? 'selected' : ''}>${esc(c.name)}</option>`,
                    ).join('')}
                  </select>
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-phone">Phone</label>
                  <input class="input" id="sp-phone" value="${escAttr(draft.phone ?? '')}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-email">Email</label>
                  <input class="input" id="sp-email" value="${escAttr(draft.email ?? '')}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-area">Area</label>
                  <input class="input" id="sp-area" value="${escAttr(draft.area ?? '')}" />
                </div>
                <div class="form-field">
                  <label class="field-label" for="sp-web">Website</label>
                  <input class="input" id="sp-web" value="${escAttr(draft.website ?? '')}" />
                </div>
                <div class="form-field full">
                  <label class="field-label" for="sp-addr">Address</label>
                  <input class="input" id="sp-addr" value="${escAttr(draft.address ?? '')}" />
                </div>
                <div class="form-field full">
                  <button type="submit" class="btn btn-primary btn-sm">Save to Pipeline</button>
                </div>
              </form>
            `
            : `<p class="muted">Paste any Google Maps listing or website text on the left and click Extract Details. Automatically strips Maps UI noise, extracts wa.me numbers, Malaysian addresses, area, and category.</p>`
        }
      </div>
    </div>
  `;

  body.querySelector('#sp-extract-btn')?.addEventListener('click', () => {
    const raw = body.querySelector<HTMLTextAreaElement>('#sp-raw')?.value ?? '';
    state.smartPasteRaw = raw;
    if (!raw.trim()) {
      showToast('Paste some text first');
      return;
    }
    state.smartPasteDraft = parseSmartPaste(raw);
    handlers.onStateChange();
  });

  body.querySelector('#sp-clear-btn')?.addEventListener('click', () => {
    state.smartPasteRaw = '';
    state.smartPasteDraft = null;
    handlers.onStateChange();
  });

  body.querySelector<HTMLFormElement>('#sp-save-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = (id: string) =>
      body.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)?.value.trim() ?? '';
    await handlers.onAddSingleLead({
      businessName: val('sp-biz'),
      picName: val('sp-pic'),
      category: (val('sp-cat') as CategoryKey) || 'other',
      phone: val('sp-phone'),
      email: val('sp-email'),
      area: val('sp-area'),
      website: val('sp-web'),
      address: val('sp-addr'),
      source: 'smart-paste',
    });
    state.smartPasteRaw = '';
    state.smartPasteDraft = null;
    handlers.onStateChange();
  });
}

function renderCsvTab(body: HTMLElement, handlers: FindHandlers): void {
  body.innerHTML = `
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:16px;">
      <section class="panel">
        <div class="panel-head"><h3 class="panel-title">CSV / Public Directory Importer</h3></div>
        <div class="panel-body">
          <p class="muted" style="margin-bottom:14px;">
            Upload MOH/CKAPS clinic lists, Foursquare OS Places extracts, or personal spreadsheets. Map columns and deduplicate before saving to Dexie.
          </p>
          <button class="btn btn-primary btn-sm" id="find-open-csv">${iconSvg('csv', 14)} Upload CSV File</button>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h3 class="panel-title">Add Lead Manually</h3></div>
        <div class="panel-body">
          <p class="muted" style="margin-bottom:14px;">
            Log a walk-in, referral, or phone inquiry directly into your pipeline with automatic phone normalization.
          </p>
          <button class="btn btn-secondary btn-sm" id="find-open-manual">${iconSvg('plus', 14)} Add Manually</button>
        </div>
      </section>
    </div>
  `;

  body.querySelector('#find-open-csv')?.addEventListener('click', handlers.onOpenCsvImport);
  body.querySelector('#find-open-manual')?.addEventListener('click', handlers.onOpenAddLead);
}

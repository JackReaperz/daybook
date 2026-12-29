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

export function destroyFindMap(): void {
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
          Live Map Search (OSM)
        </button>
        <button class="tab-btn ${state.activeTab === 'smart-paste' ? 'active' : ''}" data-find-tab="smart-paste">
          Smart Paste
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
    <form class="find-toolbar" id="osm-town-form">
      <input
        class="input"
        id="osm-town-input"
        placeholder="Look up a Malaysian town (e.g. Subang Jaya, Penang, JB)..."
        value="${escAttr(state.areaLabel)}"
        style="flex:1; min-width:200px;"
      />
      <button type="submit" class="btn btn-secondary btn-sm">
        ${iconSvg('search', 14)} Locate Town
      </button>
      <select class="select" id="osm-radius" style="width:110px;">
        <option value="3000" ${state.radiusMeters === 3000 ? 'selected' : ''}>3 km</option>
        <option value="5000" ${state.radiusMeters === 5000 ? 'selected' : ''}>5 km</option>
        <option value="10000" ${state.radiusMeters === 10000 ? 'selected' : ''}>10 km</option>
      </select>
      <label class="toggle-chip">
        <input type="checkbox" id="osm-phone-only" ${state.hasPhoneOnly ? 'checked' : ''} />
        <span>Has phone only</span>
      </label>
    </form>

    <div class="map-box" id="osm-leaflet-map"></div>
    <div class="muted" style="margin:6px 0 14px; font-size:12px;">
      Click anywhere on the map to drop your search pin (${esc(state.lat.toFixed(4))}, ${esc(state.lng.toFixed(4))}) · Data © OpenStreetMap contributors
    </div>

    <div class="section-label">Target Categories (OSM Tags + Takaful Score)</div>
    <div class="pill-group" style="margin-bottom:14px;">
      ${osmCategories
        .map(
          (c) => `
          <button
            type="button"
            class="pill ${state.selectedCategories.includes(c.key) ? 'active' : ''}"
            data-osm-cat="${escAttr(c.key)}"
          >
            ${esc(c.name)} (${esc(c.score)})
          </button>
        `,
        )
        .join('')}
    </div>

    <div class="row-actions" style="margin-bottom:16px; align-items:center;">
      <button class="btn btn-primary btn-sm" id="osm-search-btn" ${state.isSearching ? 'disabled' : ''}>
        ${iconSvg('search', 14)} ${state.isSearching ? 'Querying Overpass API...' : 'Search OpenStreetMap'}
      </button>
      ${
        visibleResults.length > 0
          ? `<button class="btn btn-secondary btn-sm" id="osm-add-all-btn">
              ${iconSvg('plus', 14)} Add All New (${esc(visibleResults.length)})
            </button>`
          : ''
      }
      ${state.statusMessage ? `<span class="muted">${esc(state.statusMessage)}</span>` : ''}
    </div>

    ${renderOsmResults(visibleResults, existingLeads)}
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
      state.statusMessage = `Found ${res.leads.length} places via OpenStreetMap.`;
      showToast(state.statusMessage);
    } catch (err) {
      state.statusMessage = `Overpass error: ${err instanceof Error ? err.message : 'timeout'}. Try a smaller radius.`;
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

  const map = L.map(mapEl, { zoomControl: true }).setView([state.lat, state.lng], 13);
  activeMap = map;

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map);

  L.circle([state.lat, state.lng], {
    radius: state.radiusMeters,
    color: '#0f4c5c',
    fillColor: '#0f4c5c',
    fillOpacity: 0.1,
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

  for (const item of visibleResults.slice(0, 120)) {
    if (item.lat === null || item.lng === null) continue;
    L.circleMarker([item.lat, item.lng], {
      radius: 5,
      color: '#ffffff',
      fillColor: item.hasPhone ? '#059669' : '#0f4c5c',
      fillOpacity: 0.9,
      weight: 1.5,
    })
      .bindPopup(`<strong>${esc(item.businessName)}</strong><br/>${esc(item.phone || 'No phone in OSM')}`)
      .addTo(map);
  }

  map.on('click', (evt: L.LeafletMouseEvent) => {
    state.lat = evt.latlng.lat;
    state.lng = evt.latlng.lng;
    handlers.onStateChange();
  });
}

function renderOsmResults(results: OsmLeadCandidate[], existingLeads: Lead[]): string {
  if (results.length === 0) {
    return `<div class="empty-state"><p class="muted">Pick a Malaysian town or drop a pin, choose categories, and press Search OpenStreetMap.</p></div>`;
  }

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Business</th>
            <th>Category</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${results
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
              const googleEmail = `https://www.google.com/search?q=${encodeURIComponent(`"${item.businessName}" Malaysia email`)}`;

              return `
                <tr>
                  <td>
                    <div style="font-weight:600;">${esc(item.businessName)}</div>
                    <div class="muted">${esc(item.address || item.area || 'Malaysia')}</div>
                  </td>
                  <td><span class="badge">${esc(cat.name)}</span></td>
                  <td>
                    ${
                      item.phone
                        ? `<a href="${escAttr(safeUrl(norm.telHref))}" style="text-decoration:none;">${esc(item.phone)}</a>`
                        : `<a class="btn btn-secondary btn-xs" href="${escAttr(googlePhone)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 12)} Search Google</a>`
                    }
                  </td>
                  <td>
                    ${
                      item.email
                        ? `<span>${esc(item.email)}</span>`
                        : `<a class="btn btn-secondary btn-xs" href="${escAttr(googleEmail)}" target="_blank" rel="noopener noreferrer">${iconSvg('search', 12)} Search Google</a>`
                    }
                  </td>
                  <td>
                    ${
                      dup
                        ? `<span class="badge" style="color:var(--warm);">In pipeline</span>`
                        : `<span class="badge" style="color:var(--success);">New</span>`
                    }
                  </td>
                  <td>
                    <button class="btn btn-primary btn-xs" data-add-osm="${escAttr(item.osmId)}" ${dup ? 'disabled' : ''}>
                      ${dup ? 'Saved' : '+ Add'}
                    </button>
                  </td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `;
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
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px;">
      <div>
        <div class="section-label">1. Paste Raw Listing / Facebook About / Website Text</div>
        <textarea
          class="textarea"
          id="sp-raw"
          style="min-height:200px;"
          placeholder="Paste business name, address, phone number, email, or Facebook About snippet here..."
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
            : `<p class="muted">Paste any business text on the left and click Extract Details to auto-fill phone, email, address, area, and category.</p>`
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

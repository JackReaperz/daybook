import type { NewLeadInput } from '../services/leads';
import { KL_DEFAULT_CENTER, type OsmLeadCandidate } from '../services/overpass';
import type { CategoryKey, Lead, TerritorySweep } from '../types';
import { destroyFindMap, invalidateFindMapSize, renderOsmTab, runOsmSearch } from './find-map';
import { renderSmartPasteTab } from './find-smart-paste';
import { renderWarmMarketTab } from './find-warm';
import { iconSvg } from './icons';

export type FindTab = 'osm' | 'warm' | 'smart-paste' | 'csv';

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
  recentSweeps: TerritorySweep[];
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
    recentSweeps: [],
    smartPasteRaw: '',
    smartPasteDraft: null,
  };
}

export { destroyFindMap, invalidateFindMapSize, runOsmSearch };

export function renderFindLeads(
  container: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  const existingShell = container.querySelector<HTMLElement>('#find-shell-root');
  if (!existingShell) {
    container.innerHTML = `
      <div class="panel" id="find-shell-root">
        <div class="tab-bar" id="find-tab-bar"></div>
        <div class="panel-body" id="find-tab-body"></div>
      </div>
    `;
  }

  const tabBar = container.querySelector<HTMLElement>('#find-tab-bar');
  const body = container.querySelector<HTMLElement>('#find-tab-body');
  if (!tabBar || !body) return;

  tabBar.innerHTML = `
    <button class="tab-btn ${state.activeTab === 'osm' ? 'active' : ''}" data-find-tab="osm">
      Area Map Search
    </button>
    <button class="tab-btn ${state.activeTab === 'warm' ? 'active' : ''}" data-find-tab="warm">
      Warm Market &amp; Referrals
    </button>
    <button class="tab-btn ${state.activeTab === 'smart-paste' ? 'active' : ''}" data-find-tab="smart-paste">
      Smart Paste (Google Maps / Web)
    </button>
    <button class="tab-btn ${state.activeTab === 'csv' ? 'active' : ''}" data-find-tab="csv">
      CSV / Manual
    </button>
  `;

  tabBar.querySelectorAll<HTMLButtonElement>('[data-find-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.findTab as FindTab | undefined;
      if (tab && tab !== state.activeTab) {
        if (state.activeTab === 'osm') destroyFindMap();
        state.activeTab = tab;
        handlers.onStateChange();
      }
    });
  });

  if (state.activeTab === 'osm') {
    renderOsmTab(body, existingLeads, state, handlers);
  } else if (state.activeTab === 'warm') {
    destroyFindMap();
    renderWarmMarketTab(body, existingLeads, handlers);
  } else if (state.activeTab === 'smart-paste') {
    destroyFindMap();
    renderSmartPasteTab(body, existingLeads, state, handlers);
  } else {
    destroyFindMap();
    renderCsvTab(body, handlers);
  }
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

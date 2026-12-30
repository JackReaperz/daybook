import type { NewLeadInput } from '../services/leads';
import { KL_DEFAULT_CENTER, type OsmLeadCandidate } from '../services/overpass';
import type { CategoryKey, Lead, TerritorySweep } from '../types';
import { destroyFindMap, invalidateFindMapSize, renderOsmTab, runOsmSearch } from './find-map';
import { renderSmartPasteTab } from './find-smart-paste';
import { renderWarmMarketTab } from './find-warm';
import { iconSvg } from './icons';

export interface FindState {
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

export function renderTerritoryMap(
  container: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  renderOsmTab(container, existingLeads, state, handlers);
}

export function renderCaptureWorkspace(
  container: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  destroyFindMap();

  container.innerHTML = `
    <div class="capture-grid">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Smart Paste (Google Maps / Web / Facebook)</h2>
        </div>
        <div class="panel-body" id="capture-paste-slot"></div>
      </section>

      <div class="capture-stack">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Warm Market &amp; Referrals (3-Second Entry)</h2>
          </div>
          <div class="panel-body" id="capture-warm-slot"></div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">CSV Directory &amp; Manual Entry</h2>
          </div>
          <div class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
            <p class="muted" style="font-size:13px;">
              Import MOH/CKAPS clinic CSVs, Foursquare extracts, or personal spreadsheets with automatic duplicate checks, or log a single walk-in lead manually.
            </p>
            <div class="row-actions">
              <button class="btn btn-primary btn-sm" id="capture-open-csv">${iconSvg('csv', 14)} Upload CSV File</button>
              <button class="btn btn-secondary btn-sm" id="capture-open-manual">${iconSvg('plus', 14)} Add Manually</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  const pasteSlot = container.querySelector<HTMLElement>('#capture-paste-slot');
  const warmSlot = container.querySelector<HTMLElement>('#capture-warm-slot');
  if (pasteSlot) renderSmartPasteTab(pasteSlot, existingLeads, state, handlers);
  if (warmSlot) renderWarmMarketTab(warmSlot, existingLeads, handlers);

  container.querySelector('#capture-open-csv')?.addEventListener('click', handlers.onOpenCsvImport);
  container.querySelector('#capture-open-manual')?.addEventListener('click', handlers.onOpenAddLead);
}

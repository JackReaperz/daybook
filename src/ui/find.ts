import { esc } from '../html-utils';
import { getUiCopy } from '../services/i18n';
import type { NewLeadInput } from '../services/leads';
import { KL_DEFAULT_CENTER, type OsmLeadCandidate } from '../services/overpass';
import type { CategoryKey, Lead, TerritorySweep } from '../types';
import { destroyFindMap, invalidateFindMapSize, renderOsmTab, runOsmSearch } from './find-map';
import { renderSmartPasteTab } from './find-smart-paste';
import { renderWarmMarketTab } from './find-warm';
import { iconSvg } from './icons';

export type ScoutMode = 'map' | 'capture';

export interface FindState {
  scoutMode: ScoutMode;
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
    scoutMode: 'map',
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

export function renderScoutWorkspace(
  container: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  const existingBar = container.querySelector<HTMLElement>('#scout-mode-bar');
  const existingBody = container.querySelector<HTMLElement>('#scout-mode-body');

  if (!existingBar || !existingBody) {
    container.innerHTML = `
      <div class="scout-bar" id="scout-mode-bar"></div>
      <div id="scout-mode-body"></div>
    `;
  }

  const bar = container.querySelector<HTMLElement>('#scout-mode-bar');
  const body = container.querySelector<HTMLElement>('#scout-mode-body');
  if (!bar || !body) return;

  const ui = getUiCopy();
  bar.innerHTML = `
    <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
      <h1 class="serif-title" style="font-size:22px;">${esc(ui.scoutTitle)}</h1>
      <div class="studio-subdock">
        <button type="button" class="studio-tab ${state.scoutMode === 'map' ? 'active' : ''}" data-scout-mode="map">
          ${iconSvg('find', 14)} ${esc(ui.mapHudTab)}
        </button>
        <button type="button" class="studio-tab ${state.scoutMode === 'capture' ? 'active' : ''}" data-scout-mode="capture">
          ${iconSvg('inbox', 14)} ${esc(ui.captureWorkbenchTab)}
        </button>
      </div>
    </div>
    <div class="row-actions">
      <button type="button" class="btn btn-secondary btn-xs" id="scout-csv-btn">${iconSvg('csv', 13)} ${esc(ui.importCsvBtn)}</button>
      <button type="button" class="btn btn-secondary btn-xs" id="scout-manual-btn">${iconSvg('plus', 13)} ${esc(ui.manualEntryBtn)}</button>
    </div>
  `;

  bar.querySelectorAll<HTMLButtonElement>('[data-scout-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.scoutMode as ScoutMode | undefined;
      if (mode && mode !== state.scoutMode) {
        if (state.scoutMode === 'map') destroyFindMap();
        state.scoutMode = mode;
        handlers.onStateChange();
      }
    });
  });

  bar.querySelector('#scout-csv-btn')?.addEventListener('click', handlers.onOpenCsvImport);
  bar.querySelector('#scout-manual-btn')?.addEventListener('click', handlers.onOpenAddLead);

  if (state.scoutMode === 'map') {
    renderOsmTab(body, existingLeads, state, handlers);
  } else {
    destroyFindMap();
    renderCaptureWorkbench(body, existingLeads, state, handlers);
  }
}

function renderCaptureWorkbench(
  body: HTMLElement,
  existingLeads: Lead[],
  state: FindState,
  handlers: FindHandlers,
): void {
  const ui = getUiCopy();
  body.innerHTML = `
    <div class="v4-canvas-inner">
      <div class="capture-grid">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">${esc(ui.pasteMapsTitle)}</h2>
          </div>
          <div class="panel-body" id="capture-paste-slot"></div>
        </section>

        <div class="capture-stack">
          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">${esc(ui.addFriendTitle)}</h2>
            </div>
            <div class="panel-body" id="capture-warm-slot"></div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">${esc(ui.uploadCsvTitle)}</h2>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
              <p class="muted" style="font-size:13px;">
                Upload any clinic or business CSV list (duplicates are skipped automatically), or type in a single walk-in contact.
              </p>
              <div class="row-actions">
                <button class="btn btn-primary btn-sm" id="capture-open-csv">${iconSvg('csv', 14)} Upload CSV</button>
                <button class="btn btn-secondary btn-sm" id="capture-open-manual">${iconSvg('plus', 14)} Add Manually</button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  `;

  const pasteSlot = body.querySelector<HTMLElement>('#capture-paste-slot');
  const warmSlot = body.querySelector<HTMLElement>('#capture-warm-slot');
  if (pasteSlot) renderSmartPasteTab(pasteSlot, existingLeads, state, handlers);
  if (warmSlot) renderWarmMarketTab(warmSlot, existingLeads, handlers);

  body.querySelector('#capture-open-csv')?.addEventListener('click', handlers.onOpenCsvImport);
  body.querySelector('#capture-open-manual')?.addEventListener('click', handlers.onOpenAddLead);
}

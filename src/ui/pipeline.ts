import { CATEGORY_MAP, PIPELINE_STAGES, STAGE_MAP } from '../data';
import { esc, escAttr, safeUrl } from '../html-utils';
import { getLeadFnaSummaryBadges } from '../services/analytics';
import { getUiCopy } from '../services/i18n';
import { searchLeads } from '../services/leads';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import type { Lead, LeadStage } from '../types';
import { iconSvg } from './icons';
import { renderPipelineInsights } from './lead-dossier';

export type PhoneFilter = 'all' | 'has_phone' | 'no_phone' | 'landline' | 'has_email';
export type PipelineSortField = 'createdAt' | 'businessName' | 'category' | 'stage' | 'follow_up' | 'calls';
export type SortDirection = 'asc' | 'desc';
export type PipelineGroupBy = 'flat' | 'area' | 'stage';
export type PipelineViewMode = 'table' | 'board' | 'insights';

export interface PipelineState {
  searchQuery: string;
  stageFilter: LeadStage | 'all';
  phoneFilter: PhoneFilter;
  sortField: PipelineSortField;
  sortDir: SortDirection;
  groupBy: PipelineGroupBy;
  viewMode: PipelineViewMode;
  selectedLeadId: string | null;
  checkedIds: Set<string>;
}

export interface PipelineHandlers {
  onSelectLead: (leadId: string) => void;
  onSearchChange: (query: string) => void;
  onStageFilterChange: (stage: LeadStage | 'all') => void;
  onPhoneFilterChange: (filter: PhoneFilter) => void;
  onSortColumn: (field: PipelineSortField) => void;
  onGroupByChange: (groupBy: PipelineGroupBy) => void;
  onViewModeChange: (mode: PipelineViewMode) => void;
  onStageDrop: (leadId: string, newStage: LeadStage) => Promise<void>;
  onToggleCheck: (leadId: string) => void;
  onToggleCheckAll: (ids: string[], checked: boolean) => void;
  onBulkMarkDead: (ids: string[]) => Promise<void>;
  onBulkDelete: (ids: string[]) => Promise<void>;
  onClearChecks: () => void;
  onExportCsv: () => void;
  onOpenCsvImport: () => void;
  onOpenTriage: () => void;
  onOpenAddLead: () => void;
  onOpenCalendar?: () => void;
}

const STAGE_ORDER = new Map<LeadStage, number>(
  PIPELINE_STAGES.map((s, idx) => [s.key, idx]),
);

export function sortPipelineLeads(
  leads: Lead[],
  field: PipelineSortField,
  dir: SortDirection,
): Lead[] {
  const mult = dir === 'asc' ? 1 : -1;
  return [...leads].sort((a, b) => {
    if (field === 'businessName') return a.businessName.localeCompare(b.businessName) * mult;
    if (field === 'category') return CATEGORY_MAP[a.category].name.localeCompare(CATEGORY_MAP[b.category].name) * mult;
    if (field === 'stage') return ((STAGE_ORDER.get(a.stage) ?? 99) - (STAGE_ORDER.get(b.stage) ?? 99)) * mult;
    if (field === 'calls') return ((a.callCount ?? 0) - (b.callCount ?? 0)) * mult;
    if (field === 'follow_up') {
      const aTime = a.nextFollowUpAt ? Date.parse(a.nextFollowUpAt) : Number.MAX_SAFE_INTEGER;
      const bTime = b.nextFollowUpAt ? Date.parse(b.nextFollowUpAt) : Number.MAX_SAFE_INTEGER;
      return (aTime - bTime) * mult;
    }
    return (Date.parse(a.createdAt) - Date.parse(b.createdAt)) * mult;
  });
}

export function groupPipelineLeads(
  leads: Lead[],
  groupBy: PipelineGroupBy,
): Array<{ label: string; items: Lead[] }> {
  if (groupBy === 'flat') return [{ label: '', items: leads }];
  const map = new Map<string, Lead[]>();
  for (const lead of leads) {
    const key =
      groupBy === 'area'
        ? (lead.area.trim() || 'Unspecified Area')
        : STAGE_MAP[lead.stage].label;
    const list = map.get(key) ?? [];
    list.push(lead);
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([label, items]) => ({ label, items }));
}

export function renderPipeline(
  container: HTMLElement,
  leads: Lead[],
  state: PipelineState,
  handlers: PipelineHandlers,
): void {
  const searched = searchLeads(leads, state.searchQuery);
  const byPhone =
    state.phoneFilter === 'all'
      ? searched
      : state.phoneFilter === 'has_phone'
        ? searched.filter((l) => Boolean(l.phone.trim()))
        : state.phoneFilter === 'no_phone'
          ? searched.filter((l) => !l.phone.trim())
          : state.phoneFilter === 'landline'
            ? searched.filter((l) => {
                const n = normalizeMyPhone(l.phone);
                return Boolean(n.telHref) && !n.isMobile;
              })
            : searched.filter((l) => Boolean(l.email.trim()));
  const stageFiltered =
    state.stageFilter === 'all'
      ? byPhone
      : byPhone.filter((l) => l.stage === state.stageFilter);

  const filtered = sortPipelineLeads(stageFiltered, state.sortField, state.sortDir);
  const visibleIds = filtered.map((l) => l.id);
  const checkedVisible = visibleIds.filter((id) => state.checkedIds.has(id));
  const allVisibleChecked = visibleIds.length > 0 && checkedVisible.length === visibleIds.length;

  const missingPhoneCount = leads.filter((l) => l.stage !== 'dead' && !l.phone.trim()).length;
  const landlineCount = leads.filter((l) => {
    if (l.stage === 'dead') return false;
    const n = normalizeMyPhone(l.phone);
    return Boolean(n.telHref) && !n.isMobile;
  }).length;
  const emailReadyCount = leads.filter((l) => l.stage !== 'dead' && Boolean(l.email.trim())).length;
  const staleInfoCount = leads.filter((l) => {
    if (l.stage !== 'info' && l.stage !== 'follow') return false;
    return !l.lastContact || Date.now() - Date.parse(l.lastContact) > 2 * 86_400_000;
  }).length;
  const apptCount = leads.filter((l) => l.stage === 'appt').length;

  const ui = getUiCopy();
  container.innerHTML = `
    <div class="pipe-predict-strip">
      <button type="button" class="pipe-predict-card ${missingPhoneCount > 0 ? 'warn' : ''}" id="predict-missing-phones">
        <div>
          <div style="font-weight:700; font-size:13px;">${esc(missingPhoneCount)} ${esc(ui.pipeMissingPhone)}</div>
          <div class="muted" style="font-size:11.5px;">Grab numbers fast via Maps</div>
        </div>
        <span class="mono" style="font-size:11px; color:var(--brass);">Enrich -></span>
      </button>
      <button type="button" class="pipe-predict-card" id="predict-landlines">
        <div>
          <div style="font-weight:700; font-size:13px;">${esc(landlineCount)} ${esc(ui.pipeLandline)} · ${esc(emailReadyCount)} Email</div>
          <div class="muted" style="font-size:11.5px;">Call 10:30-11:45am or plant email seed</div>
        </div>
        <span class="mono" style="font-size:11px; color:var(--accent);">Filter -></span>
      </button>
      <button type="button" class="pipe-predict-card ${staleInfoCount > 0 ? 'warn' : ''}" id="predict-stale-fu">
        <div>
          <div style="font-weight:700; font-size:13px;">${esc(staleInfoCount)} ${esc(ui.pipeNeedFollowUp)}</div>
          <div class="muted" style="font-size:11.5px;">Info sent 2+ days ago</div>
        </div>
        <span class="mono" style="font-size:11px; color:var(--brass);">Focus -></span>
      </button>
      <button type="button" class="pipe-predict-card good" id="predict-appts">
        <div>
          <div style="font-weight:700; font-size:13px;">${esc(apptCount)} Appointed</div>
          <div class="muted" style="font-size:11.5px;">View schedule &amp; prep kit</div>
        </div>
        <span class="mono" style="font-size:11px; color:var(--success);">Calendar -></span>
      </button>
    </div>

    <div class="panel">
      <div class="toolbar">
        <input
          type="search"
          class="input search-input"
          id="pipe-search-input"
          placeholder="${escAttr(ui.pipeSearchPlaceholder)}"
          value="${escAttr(state.searchQuery)}"
        />
        <select class="select" id="pipe-phone-filter" style="width:144px;">
          <option value="all" ${state.phoneFilter === 'all' ? 'selected' : ''}>${esc(ui.pipeAllContacts)}</option>
          <option value="has_phone" ${state.phoneFilter === 'has_phone' ? 'selected' : ''}>${esc(ui.pipePhoneReady)}</option>
          <option value="no_phone" ${state.phoneFilter === 'no_phone' ? 'selected' : ''}>${esc(ui.pipeNeedsPhone)}</option>
          <option value="landline" ${state.phoneFilter === 'landline' ? 'selected' : ''}>${esc(ui.pipeLandlineOnly)}</option>
          <option value="has_email" ${state.phoneFilter === 'has_email' ? 'selected' : ''}>${esc(ui.pipeHasEmail)}</option>
        </select>

        ${
          state.viewMode === 'table'
            ? `<div class="mode-switch hide-mobile" title="Group table rows">
                <button type="button" class="mode-switch-btn ${state.groupBy === 'flat' ? 'active' : ''}" data-pipe-group="flat">${esc(ui.pipeFlat)}</button>
                <button type="button" class="mode-switch-btn ${state.groupBy === 'area' ? 'active' : ''}" data-pipe-group="area">${esc(ui.pipeByArea)}</button>
                <button type="button" class="mode-switch-btn ${state.groupBy === 'stage' ? 'active' : ''}" data-pipe-group="stage">${esc(ui.pipeByStage)}</button>
              </div>`
            : ''
        }

        <div class="pill-group">
          <button class="pill ${state.stageFilter === 'all' ? 'active' : ''}" data-stage-filter="all">
            All (${esc(byPhone.length)})
          </button>
          ${PIPELINE_STAGES.map((stage) => {
            const count = byPhone.filter((l) => l.stage === stage.key).length;
            return `
              <button class="pill ${state.stageFilter === stage.key ? 'active' : ''}" data-stage-filter="${escAttr(stage.key)}">
                ${esc(stage.shortLabel)} (${esc(count)})
              </button>
            `;
          }).join('')}
        </div>

        <div style="margin-left:auto; display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          <div class="mode-switch">
            <button type="button" class="mode-switch-btn ${state.viewMode === 'table' ? 'active' : ''}" data-pipe-view="table">${esc(ui.pipeTable)}</button>
            <button type="button" class="mode-switch-btn hide-mobile ${state.viewMode === 'board' ? 'active' : ''}" data-pipe-view="board">${esc(ui.pipeBoard)}</button>
            <button type="button" class="mode-switch-btn ${state.viewMode === 'insights' ? 'active' : ''}" data-pipe-view="insights">${esc(ui.pipeInsights)}</button>
          </div>
          <button class="btn btn-secondary btn-sm" id="pipe-triage-btn" title="Quickly grab missing phone numbers from Google Maps">
            ${iconSvg('copy', 14)} ${esc(ui.missingPhones)}
          </button>
          <button class="btn btn-secondary btn-sm" id="pipe-csv-import">
            ${iconSvg('csv', 14)} ${esc(ui.pipeImport)}
          </button>
          <button class="btn btn-secondary btn-sm" id="pipe-csv-export">
            ${iconSvg('download', 14)} CSV
          </button>
          <button class="btn btn-primary btn-sm" id="pipe-add-lead">
            ${iconSvg('plus', 14)} ${esc(ui.pipeAddLead)}
          </button>
        </div>
      </div>

      ${
        state.checkedIds.size > 0
          ? `<div class="bulk-bar">
              <strong>${esc(state.checkedIds.size)} selected</strong>
              <div class="row-actions">
                <button class="btn btn-secondary btn-xs" id="bulk-mark-dead">Mark Dead</button>
                <button class="btn btn-danger btn-xs" id="bulk-delete">${iconSvg('trash', 12)} Delete Selected</button>
                <button class="btn btn-secondary btn-xs" id="bulk-clear">Clear</button>
              </div>
            </div>`
          : ''
      }

      ${
        state.viewMode === 'insights'
          ? `<div id="pipe-insights-slot"></div>`
          : state.viewMode === 'board'
            ? renderBoardView(filtered)
            : `${renderDesktopTable(filtered, state, allVisibleChecked)}${renderMobileCards(filtered)}`
      }
    </div>
  `;

  if (state.viewMode === 'insights') {
    const slot = container.querySelector<HTMLElement>('#pipe-insights-slot');
    if (slot) renderPipelineInsights(slot, leads, handlers.onSelectLead);
  }

  bindPipelineEvents(container, visibleIds, state, handlers);
}

function renderSortTh(
  label: string,
  field: PipelineSortField,
  activeField: PipelineSortField,
  dir: SortDirection,
): string {
  const isActive = activeField === field;
  const arrow = isActive ? (dir === 'asc' ? '▲' : '▼') : '↕';
  return `
    <th>
      <button type="button" class="th-sort ${isActive ? 'active' : ''}" data-sort-col="${escAttr(field)}">
        <span>${esc(label)}</span>
        <span style="font-size:10px; opacity:${isActive ? '1' : '0.45'};">${arrow}</span>
      </button>
    </th>
  `;
}

function renderDesktopTable(
  leads: Lead[],
  state: PipelineState,
  allVisibleChecked: boolean,
): string {
  const ui = getUiCopy();
  if (leads.length === 0) {
    return `
      <div class="desktop-table-only empty-state">
        <p><strong>${esc(ui.noMatchingLeads)}</strong></p>
        <p class="muted">Adjust your search or filter, or add/import leads.</p>
      </div>
    `;
  }

  const groups = groupPipelineLeads(leads, state.groupBy);

  return `
    <div class="table-wrap desktop-table-only">
      <table class="data-table">
        <thead>
          <tr>
            <th style="width:36px;"><input type="checkbox" id="pipe-check-all" ${allVisibleChecked ? 'checked' : ''} aria-label="Select all" /></th>
            ${renderSortTh(ui.colBusiness, 'businessName', state.sortField, state.sortDir)}
            ${renderSortTh(ui.colCategory, 'category', state.sortField, state.sortDir)}
            <th>${esc(ui.colPhone)}</th>
            ${renderSortTh(ui.colStage, 'stage', state.sortField, state.sortDir)}
            ${renderSortTh(ui.colFollowUp, 'follow_up', state.sortField, state.sortDir)}
            ${renderSortTh(ui.colCalls, 'calls', state.sortField, state.sortDir)}
            <th>${esc(ui.colActions)}</th>
          </tr>
        </thead>
        <tbody>
          ${groups
            .map((grp) => {
              const headerRow = grp.label
                ? `<tr class="group-header-row"><td colspan="8">${esc(grp.label)} (${esc(grp.items.length)})</td></tr>`
                : '';
              const rows = grp.items
                .map((lead) => renderLeadRow(lead, state.selectedLeadId, state.checkedIds))
                .join('');
              return `${headerRow}${rows}`;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderLeadRow(
  lead: Lead,
  selectedLeadId: string | null,
  checkedIds: Set<string>,
): string {
  const cat = CATEGORY_MAP[lead.category];
  const norm = normalizeMyPhone(lead.phone);
  const waUrl = buildWhatsAppUrl(lead.phone);
  const nextDate = lead.nextFollowUpAt
    ? new Date(lead.nextFollowUpAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })
    : lead.lastContact
      ? `Last: ${new Date(lead.lastContact).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })}`
      : '-';
  const isChecked = checkedIds.has(lead.id);
  const fnaBadges = getLeadFnaSummaryBadges(lead);

  return `
    <tr data-lead-id="${escAttr(lead.id)}" class="${lead.id === selectedLeadId ? 'selected' : ''}">
      <td><input type="checkbox" data-check-lead="${escAttr(lead.id)}" ${isChecked ? 'checked' : ''} aria-label="Select ${escAttr(lead.businessName)}" /></td>
      <td>
        <div style="font-weight:600;">${esc(lead.businessName)}</div>
        <div class="muted">${esc([lead.picName, lead.area].filter(Boolean).join(' · ') || 'Malaysia')}</div>
        ${
          fnaBadges.length > 0
            ? `<div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:4px;">${fnaBadges
                .map((b) => `<span class="badge" style="font-size:10px; padding:1px 6px; color:var(--accent);">${esc(b)}</span>`)
                .join('')}</div>`
            : ''
        }
      </td>
      <td><span class="badge">${esc(cat.name)}</span></td>
      <td>
        ${
          norm.telHref
            ? `<a href="${escAttr(safeUrl(norm.telHref))}" style="text-decoration:none; font-weight:500;">${esc(lead.phone)}</a>`
            : '<span class="muted">Needs phone</span>'
        }
      </td>
      <td>
        <select class="inline-stage-select" data-inline-stage="${escAttr(lead.id)}" aria-label="Stage for ${escAttr(lead.businessName)}">
          ${PIPELINE_STAGES.map(
            (st) =>
              `<option value="${escAttr(st.key)}" ${lead.stage === st.key ? 'selected' : ''}>${esc(st.shortLabel)}</option>`,
          ).join('')}
        </select>
      </td>
      <td class="muted">${esc(nextDate)}</td>
      <td class="muted" style="font-variant-numeric:tabular-nums;">${esc(lead.callCount ?? 0)}</td>
      <td>
        <div class="row-actions">
          ${
            norm.telHref
              ? `<a class="btn btn-secondary btn-xs" href="${escAttr(safeUrl(norm.telHref))}" title="Call">${iconSvg('phone', 13)}</a>`
              : ''
          }
          ${
            norm.isMobile && waUrl
              ? `<a class="btn btn-success btn-xs" href="${escAttr(safeUrl(waUrl))}" target="_blank" rel="noopener noreferrer" title="WhatsApp">${iconSvg('whatsapp', 13)}</a>`
              : ''
          }
        </div>
      </td>
    </tr>
  `;
}

function renderMobileCards(leads: Lead[]): string {
  if (leads.length === 0) {
    return `
      <div class="mobile-cards">
        <div class="empty-state">
          <p><strong>No matching leads.</strong></p>
          <p class="muted">Tap Add Lead or Import CSV to get started.</p>
        </div>
      </div>
    `;
  }

  return `
    <div class="mobile-cards">
      ${leads
        .map((lead) => {
          const stage = STAGE_MAP[lead.stage];
          const cat = CATEGORY_MAP[lead.category];
          const norm = normalizeMyPhone(lead.phone);
          const waUrl = buildWhatsAppUrl(lead.phone);
          return `
            <article class="lead-card" data-lead-id="${escAttr(lead.id)}">
              <div class="lead-card-top">
                <div>
                  <div style="font-weight:700; font-size:15px;">${esc(lead.businessName)}</div>
                  <div class="muted">${esc(cat.name)} · ${esc(lead.area || 'Malaysia')}</div>
                  ${lead.picName ? `<div class="muted">PIC: ${esc(lead.picName)}</div>` : ''}
                </div>
                <span class="badge">
                  <span class="dot" style="background:${escAttr(stage.color)}"></span>
                  ${esc(stage.shortLabel)}
                </span>
              </div>
              <div class="lead-card-actions">
                ${
                  norm.telHref
                    ? `<a class="btn btn-primary btn-sm" href="${escAttr(safeUrl(norm.telHref))}">${iconSvg('phone', 14)} Call</a>`
                    : `<button class="btn btn-secondary btn-sm" disabled>No Phone</button>`
                }
                ${
                  norm.isMobile && waUrl
                    ? `<a class="btn btn-success btn-sm" href="${escAttr(safeUrl(waUrl))}" target="_blank" rel="noopener noreferrer">${iconSvg('whatsapp', 14)} WhatsApp</a>`
                    : `<button class="btn btn-secondary btn-sm" disabled>${norm.telHref ? 'Landline' : 'No WhatsApp'}</button>`
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderBoardView(leads: Lead[]): string {
  return `
    <div class="board-grid">
      ${PIPELINE_STAGES.map((stage) => {
        const items = leads.filter((l) => l.stage === stage.key);
        return `
          <div class="board-col">
            <div class="board-col-head">
              <span style="display:flex; align-items:center; gap:6px;">
                <span class="dot" style="background:${escAttr(stage.color)}"></span>
                ${esc(stage.label)}
              </span>
              <span class="muted">${esc(items.length)}</span>
            </div>
            <div class="board-col-list" data-board-stage="${escAttr(stage.key)}">
              ${items
                .map(
                  (lead) => `
                  <div class="board-card" data-lead-id="${escAttr(lead.id)}">
                    <div style="font-weight:600; font-size:13px;">${esc(lead.businessName)}</div>
                    <div class="muted">${esc(lead.area || 'Malaysia')}</div>
                    ${lead.phone ? `<div class="muted" style="margin-top:4px;">${esc(lead.phone)}</div>` : ''}
                  </div>
                `,
                )
                .join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function bindPipelineEvents(
  container: HTMLElement,
  visibleIds: string[],
  state: PipelineState,
  handlers: PipelineHandlers,
): void {
  container.querySelector('#predict-missing-phones')?.addEventListener('click', handlers.onOpenTriage);
  container.querySelector('#predict-landlines')?.addEventListener('click', () => {
    handlers.onPhoneFilterChange(state.phoneFilter === 'landline' ? 'has_email' : 'landline');
  });
  container.querySelector('#predict-stale-fu')?.addEventListener('click', () => {
    handlers.onStageFilterChange('info');
  });
  container.querySelector('#predict-appts')?.addEventListener('click', () => {
    if (handlers.onOpenCalendar) handlers.onOpenCalendar();
    else handlers.onStageFilterChange('appt');
  });

  const searchInput = container.querySelector<HTMLInputElement>('#pipe-search-input');
  searchInput?.addEventListener('input', () => handlers.onSearchChange(searchInput.value));

  container.querySelector<HTMLSelectElement>('#pipe-phone-filter')?.addEventListener('change', (e) => {
    handlers.onPhoneFilterChange((e.target as HTMLSelectElement).value as PhoneFilter);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-pipe-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const grp = btn.dataset.pipeGroup as PipelineGroupBy | undefined;
      if (grp) handlers.onGroupByChange(grp);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-sort-col]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.sortCol as PipelineSortField | undefined;
      if (col) handlers.onSortColumn(col);
    });
  });

  container.querySelectorAll<HTMLSelectElement>('[data-inline-stage]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const id = sel.dataset.inlineStage;
      const next = sel.value as LeadStage;
      if (id && next) void handlers.onStageDrop(id, next);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-stage-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.stageFilter as LeadStage | 'all' | undefined;
      if (value) handlers.onStageFilterChange(value);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-pipe-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.pipeView as PipelineViewMode | undefined;
      if (mode) handlers.onViewModeChange(mode);
    });
  });
  container.querySelector('#pipe-csv-export')?.addEventListener('click', handlers.onExportCsv);
  container.querySelector('#pipe-csv-import')?.addEventListener('click', handlers.onOpenCsvImport);
  container.querySelector('#pipe-triage-btn')?.addEventListener('click', handlers.onOpenTriage);
  container.querySelector('#pipe-add-lead')?.addEventListener('click', handlers.onOpenAddLead);

  container.querySelector<HTMLInputElement>('#pipe-check-all')?.addEventListener('change', (e) => {
    handlers.onToggleCheckAll(visibleIds, (e.target as HTMLInputElement).checked);
  });

  container.querySelectorAll<HTMLInputElement>('[data-check-lead]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.checkLead;
      if (id) handlers.onToggleCheck(id);
    });
  });

  container.querySelector('#bulk-mark-dead')?.addEventListener('click', () => {
    void handlers.onBulkMarkDead(Array.from(state.checkedIds));
  });
  container.querySelector('#bulk-delete')?.addEventListener('click', () => {
    const ids = Array.from(state.checkedIds);
    if (window.confirm(`Delete ${ids.length} selected lead(s) permanently?`)) {
      void handlers.onBulkDelete(ids);
    }
  });
  container.querySelector('#bulk-clear')?.addEventListener('click', handlers.onClearChecks);

  container.querySelectorAll<HTMLElement>('[data-lead-id]').forEach((el) => {
    el.addEventListener('click', (event) => {
      if ((event.target as HTMLElement).closest('a, button, input, select, label')) return;
      const id = el.dataset.leadId;
      if (id) handlers.onSelectLead(id);
    });
  });

  if (state.viewMode === 'board') {
    void import('sortablejs').then(({ default: Sortable }) => {
      container.querySelectorAll<HTMLElement>('[data-board-stage]').forEach((colEl) => {
        Sortable.create(colEl, {
          group: 'pipeline-stages',
          animation: 150,
          onEnd: (evt) => {
            const leadId = (evt.item as HTMLElement).dataset.leadId;
            const targetStage = (evt.to as HTMLElement).dataset.boardStage as LeadStage | undefined;
            if (leadId && targetStage && evt.to !== evt.from) {
              void handlers.onStageDrop(leadId, targetStage);
            }
          },
        });
      });
    });
  }
}

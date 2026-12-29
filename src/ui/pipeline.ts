import Sortable from 'sortablejs';
import { CATEGORY_MAP, PIPELINE_STAGES, STAGE_MAP } from '../data';
import { esc, escAttr, safeUrl } from '../html-utils';
import { searchLeads } from '../services/leads';
import { buildWhatsAppUrl, normalizeMyPhone } from '../services/phone';
import type { Lead, LeadStage } from '../types';
import { iconSvg } from './icons';

export type PhoneFilter = 'all' | 'has_phone' | 'no_phone';
export type PipelineSort = 'newest' | 'follow_up' | 'fewest_calls';

export interface PipelineState {
  searchQuery: string;
  stageFilter: LeadStage | 'all';
  phoneFilter: PhoneFilter;
  sortBy: PipelineSort;
  viewMode: 'table' | 'board';
  selectedLeadId: string | null;
  checkedIds: Set<string>;
}

export interface PipelineHandlers {
  onSelectLead: (leadId: string) => void;
  onSearchChange: (query: string) => void;
  onStageFilterChange: (stage: LeadStage | 'all') => void;
  onPhoneFilterChange: (filter: PhoneFilter) => void;
  onSortChange: (sort: PipelineSort) => void;
  onViewModeChange: (mode: 'table' | 'board') => void;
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
        : searched.filter((l) => !l.phone.trim());
  const stageFiltered =
    state.stageFilter === 'all'
      ? byPhone
      : byPhone.filter((l) => l.stage === state.stageFilter);

  const filtered = [...stageFiltered].sort((a, b) => {
    if (state.sortBy === 'fewest_calls') {
      return (a.callCount ?? 0) - (b.callCount ?? 0);
    }
    if (state.sortBy === 'follow_up') {
      const aTime = a.nextFollowUpAt ? Date.parse(a.nextFollowUpAt) : Number.MAX_SAFE_INTEGER;
      const bTime = b.nextFollowUpAt ? Date.parse(b.nextFollowUpAt) : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    }
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });

  const visibleIds = filtered.map((l) => l.id);
  const checkedVisible = visibleIds.filter((id) => state.checkedIds.has(id));
  const allVisibleChecked = visibleIds.length > 0 && checkedVisible.length === visibleIds.length;

  container.innerHTML = `
    <div class="panel">
      <div class="toolbar">
        <input
          type="search"
          class="input search-input"
          id="pipe-search-input"
          placeholder="Search business, PIC, phone, area..."
          value="${escAttr(state.searchQuery)}"
        />
        <select class="select" id="pipe-phone-filter" style="width:136px;">
          <option value="all" ${state.phoneFilter === 'all' ? 'selected' : ''}>All Phones</option>
          <option value="has_phone" ${state.phoneFilter === 'has_phone' ? 'selected' : ''}>Phone Ready</option>
          <option value="no_phone" ${state.phoneFilter === 'no_phone' ? 'selected' : ''}>Needs Phone</option>
        </select>
        <select class="select" id="pipe-sort-select" style="width:148px;">
          <option value="newest" ${state.sortBy === 'newest' ? 'selected' : ''}>Sort: Newest</option>
          <option value="follow_up" ${state.sortBy === 'follow_up' ? 'selected' : ''}>Sort: Follow-Up</option>
          <option value="fewest_calls" ${state.sortBy === 'fewest_calls' ? 'selected' : ''}>Sort: Fewest Calls</option>
        </select>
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
        <div style="margin-left:auto; display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm hide-mobile" id="pipe-view-toggle" title="Toggle table or drag-and-drop board">
            ${state.viewMode === 'table' ? `${iconSvg('kanban', 14)} Board` : `${iconSvg('list', 14)} Table`}
          </button>
          <button class="btn btn-secondary btn-sm" id="pipe-triage-btn" title="Quickly grab missing phone numbers from Google Maps">
            ${iconSvg('copy', 14)} Find Missing Phones
          </button>
          <button class="btn btn-secondary btn-sm" id="pipe-csv-import">
            ${iconSvg('csv', 14)} Import CSV
          </button>
          <button class="btn btn-secondary btn-sm" id="pipe-csv-export">
            ${iconSvg('download', 14)} Export CSV
          </button>
          <button class="btn btn-primary btn-sm" id="pipe-add-lead">
            ${iconSvg('plus', 14)} Add Lead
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
        state.viewMode === 'board'
          ? renderBoardView(filtered)
          : `${renderDesktopTable(filtered, state.selectedLeadId, state.checkedIds, allVisibleChecked)}${renderMobileCards(filtered)}`
      }
    </div>
  `;

  const searchInput = container.querySelector<HTMLInputElement>('#pipe-search-input');
  searchInput?.addEventListener('input', () => {
    handlers.onSearchChange(searchInput.value);
  });

  container.querySelector<HTMLSelectElement>('#pipe-phone-filter')?.addEventListener('change', (e) => {
    handlers.onPhoneFilterChange((e.target as HTMLSelectElement).value as PhoneFilter);
  });

  container.querySelector<HTMLSelectElement>('#pipe-sort-select')?.addEventListener('change', (e) => {
    handlers.onSortChange((e.target as HTMLSelectElement).value as PipelineSort);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-stage-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.stageFilter as LeadStage | 'all' | undefined;
      if (value) handlers.onStageFilterChange(value);
    });
  });

  container.querySelector('#pipe-view-toggle')?.addEventListener('click', () => {
    handlers.onViewModeChange(state.viewMode === 'table' ? 'board' : 'table');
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
      if ((event.target as HTMLElement).closest('a, button, input, label')) return;
      const id = el.dataset.leadId;
      if (id) handlers.onSelectLead(id);
    });
  });

  if (state.viewMode === 'board') {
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
  }
}

function renderDesktopTable(
  leads: Lead[],
  selectedLeadId: string | null,
  checkedIds: Set<string>,
  allVisibleChecked: boolean,
): string {
  if (leads.length === 0) {
    return `
      <div class="desktop-table-only empty-state">
        <p><strong>No matching leads.</strong></p>
        <p class="muted">Adjust your search or filter, or add/import leads.</p>
      </div>
    `;
  }

  return `
    <div class="table-wrap desktop-table-only">
      <table class="data-table">
        <thead>
          <tr>
            <th style="width:36px;"><input type="checkbox" id="pipe-check-all" ${allVisibleChecked ? 'checked' : ''} aria-label="Select all" /></th>
            <th>Business</th>
            <th>Category</th>
            <th>Phone</th>
            <th>Stage</th>
            <th>Next Follow-Up</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${leads
            .map((lead) => {
              const stage = STAGE_MAP[lead.stage];
              const cat = CATEGORY_MAP[lead.category];
              const norm = normalizeMyPhone(lead.phone);
              const waUrl = buildWhatsAppUrl(lead.phone);
              const nextDate = lead.nextFollowUpAt
                ? new Date(lead.nextFollowUpAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })
                : lead.lastContact
                  ? `Last: ${new Date(lead.lastContact).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })}`
                  : '-';
              const isChecked = checkedIds.has(lead.id);
              return `
                <tr data-lead-id="${escAttr(lead.id)}" class="${lead.id === selectedLeadId ? 'selected' : ''}">
                  <td><input type="checkbox" data-check-lead="${escAttr(lead.id)}" ${isChecked ? 'checked' : ''} aria-label="Select ${escAttr(lead.businessName)}" /></td>
                  <td>
                    <div style="font-weight:600;">${esc(lead.businessName)}</div>
                    <div class="muted">${esc([lead.picName, lead.area].filter(Boolean).join(' · ') || 'Malaysia')}</div>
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
                    <span class="badge">
                      <span class="dot" style="background:${escAttr(stage.color)}"></span>
                      ${esc(stage.label)}
                    </span>
                  </td>
                  <td class="muted">${esc(nextDate)}</td>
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
            })
            .join('')}
        </tbody>
      </table>
    </div>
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

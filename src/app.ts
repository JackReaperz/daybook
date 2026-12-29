import { DEFAULT_TEMPLATES } from './data';
import { db, ensureSeedData, getAdvisorSettings } from './db';
import { esc } from './html-utils';
import {
  buildBackupBundle,
  importAndMergeBackup,
  serializeBackup,
} from './services/backup';
import { exportLeadsToCsv } from './services/csv';
import { triggerFileDownload } from './services/exports';
import {
  addLeadWithDedupe,
  bulkImportLeads,
  deleteLead,
  listLeads,
  updateLead,
  updateLeadStage,
} from './services/leads';
import type { AdvisorSettings, Lead, LeadStage, ScriptTemplate } from './types';
import { renderDashboard } from './ui/dashboard';
import { renderLeadDrawer } from './ui/drawer';
import {
  createInitialFindState,
  destroyFindMap,
  renderFindLeads,
  type FindState,
} from './ui/find';
import { iconSvg } from './ui/icons';
import { openAddLeadModal, openCsvImportModal } from './ui/modals';
import { renderPipeline, type PipelineState } from './ui/pipeline';
import { renderSettings } from './ui/settings';
import { renderTemplates, type TemplateTab } from './ui/templates';
import { showToast } from './ui/toast';

type PageKey = 'dashboard' | 'find' | 'pipeline' | 'templates' | 'settings';

const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: 'Dashboard',
  find: 'Find & Import Leads',
  pipeline: 'Pipeline',
  templates: 'Templates',
  settings: 'Settings',
};

export class LeadMachineApp {
  private root: HTMLElement;
  private leads: Lead[] = [];
  private templates: ScriptTemplate[] = [];
  private settings!: AdvisorSettings;
  private page: PageKey = 'dashboard';
  private sidebarCollapsed = false;
  private selectedLeadId: string | null = null;
  private pipelineState: PipelineState = {
    searchQuery: '',
    stageFilter: 'all',
    viewMode: 'table',
    selectedLeadId: null,
  };
  private templateKey = 'clinic';
  private templateTab: TemplateTab = 'gatekeeper';
  private previewLeadId: string | null = null;
  private focusIndex = 0;
  private findState: FindState = createInitialFindState();

  constructor(root: HTMLElement) {
    this.root = root;
  }

  async init(): Promise<void> {
    await ensureSeedData(db);
    await this.refreshData();
    this.applyTheme();
    this.renderShell();
    this.renderCurrentPage();
    this.renderDrawer();
  }

  private async refreshData(): Promise<void> {
    const [leads, templates, settings] = await Promise.all([
      listLeads(db),
      db.templates.toArray(),
      getAdvisorSettings(db),
    ]);
    this.leads = leads;
    this.templates = templates;
    this.settings = settings;
  }

  private applyTheme(): void {
    document.documentElement.dataset.theme = this.settings.theme;
  }

  private renderShell(): void {
    const apptCount = this.leads.filter((l) => l.stage === 'appt').length;
    const goalPct = Math.min(100, Math.round((apptCount / Math.max(1, this.settings.weeklyGoal)) * 100));

    this.root.innerHTML = `
      <div class="app-shell">
        <aside class="sidebar ${this.sidebarCollapsed ? 'collapsed' : ''}" id="lm-sidebar">
          <div class="sidebar-head">
            <div class="brand">
              <div class="brand-mark">LM</div>
              <div class="sb-hide">
                <div class="brand-title">Lead Machine</div>
                <div class="brand-sub">v3 · Offline PWA</div>
              </div>
            </div>
            <button class="btn btn-secondary btn-icon" id="btn-collapse" title="Toggle sidebar">
              ${iconSvg(this.sidebarCollapsed ? 'expand' : 'collapse', 15)}
            </button>
          </div>

          <nav class="sidebar-nav">
            ${this.renderNavBtn('dashboard', 'Dashboard', 'dashboard')}
            ${this.renderNavBtn('find', 'Find Leads', 'find')}
            ${this.renderNavBtn('pipeline', 'Pipeline', 'pipeline')}
            ${this.renderNavBtn('templates', 'Templates', 'templates')}
            ${this.renderNavBtn('settings', 'Settings', 'settings')}
          </nav>

          <div class="sidebar-footer sb-hide">
            <div class="goal-row">
              <span>Weekly Goal</span>
              <strong>${esc(apptCount)} / ${esc(this.settings.weeklyGoal)}</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${goalPct}%"></div>
            </div>
          </div>
        </aside>

        <div class="main-col">
          <header class="topbar">
            <div class="topbar-left">
              <h1 class="topbar-title" id="topbar-title">${esc(PAGE_TITLES[this.page])}</h1>
            </div>
            <div class="topbar-actions">
              <button class="btn btn-secondary btn-sm hide-mobile" id="top-export-json" title="Export JSON backup">
                ${iconSvg('download', 14)} Export JSON
              </button>
              <button class="btn btn-secondary btn-sm hide-mobile" id="top-import-json" title="Import or merge JSON backup">
                ${iconSvg('upload', 14)} Import JSON
              </button>
              <button class="btn btn-primary btn-sm" id="top-add-lead">
                ${iconSvg('plus', 14)} <span class="hide-mobile">Add Lead</span>
              </button>
              <button class="btn btn-secondary btn-icon" id="top-theme" title="Toggle light or dark mode">
                ${iconSvg(this.settings.theme === 'dark' ? 'sun' : 'moon', 15)}
              </button>
              <button class="btn btn-secondary btn-icon" id="top-settings-mobile" title="Settings">
                ${iconSvg('settings', 15)}
              </button>
            </div>
          </header>

          <div class="workspace-wrap">
            <main class="content-scroll" id="page-content"></main>
            <aside class="drawer" id="lead-drawer" aria-label="Lead details"></aside>
          </div>
        </div>

        <nav class="mobile-nav" aria-label="Mobile navigation">
          ${this.renderMobileNavBtn('dashboard', 'Dashboard', 'dashboard')}
          ${this.renderMobileNavBtn('find', 'Find', 'find')}
          ${this.renderMobileNavBtn('pipeline', 'Pipeline', 'pipeline')}
          ${this.renderMobileNavBtn('templates', 'Templates', 'templates')}
        </nav>

        <div class="modal-backdrop" id="modal-backdrop"></div>
        <input type="file" id="json-import-input" accept=".json,application/json" style="display:none;" />
      </div>
    `;

    this.bindShellEvents();
  }

  private renderNavBtn(key: PageKey, label: string, icon: 'dashboard' | 'find' | 'pipeline' | 'templates' | 'settings'): string {
    return `
      <button class="nav-item ${this.page === key ? 'active' : ''}" data-nav="${key}" title="${esc(label)}">
        ${iconSvg(icon, 16)}
        <span class="sb-hide">${esc(label)}</span>
      </button>
    `;
  }

  private renderMobileNavBtn(key: PageKey, label: string, icon: 'dashboard' | 'find' | 'pipeline' | 'templates'): string {
    return `
      <button class="mobile-nav-btn ${this.page === key ? 'active' : ''}" data-nav="${key}">
        ${iconSvg(icon, 18)}
        <span>${esc(label)}</span>
      </button>
    `;
  }

  private bindShellEvents(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.nav as PageKey | undefined;
        if (target) this.navigate(target);
      });
    });

    this.root.querySelector('#btn-collapse')?.addEventListener('click', () => {
      this.sidebarCollapsed = !this.sidebarCollapsed;
      this.renderShell();
      this.renderCurrentPage();
      this.renderDrawer();
    });

    this.root.querySelector('#top-theme')?.addEventListener('click', async () => {
      const nextTheme = this.settings.theme === 'dark' ? 'light' : 'dark';
      this.settings = { ...this.settings, theme: nextTheme };
      await db.settings.put(this.settings);
      this.applyTheme();
      this.renderShell();
      this.renderCurrentPage();
      this.renderDrawer();
    });

    this.root.querySelector('#top-settings-mobile')?.addEventListener('click', () => {
      this.navigate('settings');
    });

    this.root.querySelector('#top-add-lead')?.addEventListener('click', () => {
      this.openAddLead();
    });

    this.root.querySelector('#top-export-json')?.addEventListener('click', () => {
      void this.handleExportJson();
    });

    const jsonInput = this.root.querySelector<HTMLInputElement>('#json-import-input');
    this.root.querySelector('#top-import-json')?.addEventListener('click', () => {
      jsonInput?.click();
    });

    jsonInput?.addEventListener('change', async () => {
      const file = jsonInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const res = await importAndMergeBackup(text, db);
        await this.refreshData();
        this.applyTheme();
        this.renderShell();
        this.renderCurrentPage();
        this.renderDrawer();
        showToast(
          `Backup merged: +${res.added} added, ${res.updated} updated, ${res.skipped} skipped`,
        );
      } catch (err) {
        showToast(`Invalid backup file: ${err instanceof Error ? err.message : 'parse error'}`);
      } finally {
        jsonInput.value = '';
      }
    });
  }

  private navigate(page: PageKey): void {
    this.page = page;
    this.renderShell();
    this.renderCurrentPage();
    this.renderDrawer();
  }

  private renderCurrentPage(): void {
    const content = this.root.querySelector<HTMLElement>('#page-content');
    if (!content) return;

    if (this.page !== 'find') {
      destroyFindMap();
    }

    if (this.page === 'dashboard') {
      renderDashboard(content, this.leads, this.settings, {
        focusIndex: this.focusIndex,
        onSkipFocus: () => {
          this.focusIndex += 1;
          this.renderCurrentPage();
        },
        onSelectLead: (id) => this.selectLead(id),
        onNavigate: (target) => this.navigate(target),
        onAutoFind: () => {
          this.findState.activeTab = 'osm';
          this.navigate('find');
        },
      });
      return;
    }

    if (this.page === 'pipeline') {
      this.pipelineState.selectedLeadId = this.selectedLeadId;
      renderPipeline(content, this.leads, this.pipelineState, {
        onSelectLead: (id) => this.selectLead(id),
        onSearchChange: (q) => {
          this.pipelineState.searchQuery = q;
          this.renderCurrentPage();
          const input = this.root.querySelector<HTMLInputElement>('#pipe-search-input');
          if (input) {
            input.focus();
            input.setSelectionRange(q.length, q.length);
          }
        },
        onStageFilterChange: (stage) => {
          this.pipelineState.stageFilter = stage;
          this.renderCurrentPage();
        },
        onViewModeChange: (mode) => {
          this.pipelineState.viewMode = mode;
          this.renderCurrentPage();
        },
        onStageDrop: async (leadId, newStage) => {
          await updateLeadStage(leadId, newStage, db);
          await this.refreshData();
          this.renderCurrentPage();
          this.renderDrawer();
          showToast('Stage updated');
        },
        onExportCsv: () => this.handleExportCsv(),
        onOpenCsvImport: () => this.openCsvImport(),
        onOpenAddLead: () => this.openAddLead(),
      });
      return;
    }

    if (this.page === 'templates') {
      renderTemplates(
        content,
        this.templates,
        this.leads,
        this.settings,
        {
          selectedKey: this.templateKey,
          activeTab: this.templateTab,
          previewLeadId: this.previewLeadId ?? this.selectedLeadId,
        },
        {
          onSelectTemplate: (key) => {
            this.templateKey = key;
            this.renderCurrentPage();
          },
          onSelectTab: (tab) => {
            this.templateTab = tab;
            this.renderCurrentPage();
          },
          onSelectPreviewLead: (leadId) => {
            this.previewLeadId = leadId;
            this.renderCurrentPage();
          },
          onSaveTemplate: async (tmpl) => {
            await db.templates.put(tmpl);
            await this.refreshData();
            this.renderDrawer();
            showToast('Template saved');
          },
          onAddTemplate: async (tmpl) => {
            await db.templates.put(tmpl);
            this.templateKey = tmpl.key;
            await this.refreshData();
            this.renderCurrentPage();
            showToast(`Playbook "${tmpl.name}" created`);
          },
          onResetDefaults: async () => {
            await db.templates.bulkPut(DEFAULT_TEMPLATES.map((t) => ({ ...t })));
            await this.refreshData();
            this.renderCurrentPage();
            this.renderDrawer();
            showToast('Default playbooks restored');
          },
        },
      );
      return;
    }

    if (this.page === 'settings') {
      renderSettings(content, this.settings, this.leads.length, {
        onSaveSettings: async (next) => {
          await db.settings.put(next);
          await this.refreshData();
          this.renderShell();
          this.renderCurrentPage();
          this.renderDrawer();
          showToast('Advisor settings saved locally');
        },
        onExportJson: () => this.handleExportJson(),
        onImportJson: () => this.root.querySelector<HTMLInputElement>('#json-import-input')?.click(),
        onExportCsv: () => this.handleExportCsv(),
        onOpenCsvImport: () => this.openCsvImport(),
      });
      return;
    }

    renderFindLeads(content, this.leads, this.findState, {
      onStateChange: () => this.renderCurrentPage(),
      onAddSingleLead: async (input) => {
        const res = await addLeadWithDedupe(input, { database: db });
        if (!res.saved && res.duplicate) {
          const allow = window.confirm(
            `Possible duplicate of "${res.duplicate.existing.businessName}" (matched by ${res.duplicate.reason}). Save anyway?`,
          );
          if (!allow) return;
          await addLeadWithDedupe(input, { allowDuplicate: true, database: db });
        }
        await this.refreshData();
        this.selectedLeadId = res.lead.id;
        this.renderShell();
        this.renderCurrentPage();
        this.renderDrawer();
        showToast(`Added "${res.lead.businessName}"`);
      },
      onBulkAddLeads: async (inputs) => {
        const res = await bulkImportLeads(inputs, db);
        await this.refreshData();
        this.renderShell();
        this.renderCurrentPage();
        return { added: res.added, skipped: res.skipped };
      },
      onOpenCsvImport: () => this.openCsvImport(),
      onOpenAddLead: () => this.openAddLead(),
    });
  }

  private renderDrawer(): void {
    const drawerEl = this.root.querySelector<HTMLElement>('#lead-drawer');
    if (!drawerEl) return;
    const lead = this.leads.find((l) => l.id === this.selectedLeadId) ?? null;

    renderLeadDrawer(drawerEl, lead, this.templates, this.settings, {
      onClose: () => {
        this.selectedLeadId = null;
        this.renderDrawer();
        if (this.page === 'pipeline') this.renderCurrentPage();
      },
      onSave: async (id, patch) => {
        await updateLead(id, patch, db);
        await this.refreshData();
        this.renderCurrentPage();
        this.renderDrawer();
        showToast('Lead updated');
      },
      onStageChange: async (id, stage: LeadStage) => {
        await updateLeadStage(id, stage, db);
        await this.refreshData();
        this.renderShell();
        this.renderCurrentPage();
        this.renderDrawer();
        showToast('Stage updated');
      },
      onDelete: async (id) => {
        await deleteLead(id, db);
        this.selectedLeadId = null;
        await this.refreshData();
        this.renderShell();
        this.renderCurrentPage();
        this.renderDrawer();
        showToast('Lead deleted');
      },
    });
  }

  private selectLead(id: string): void {
    this.selectedLeadId = id;
    this.renderDrawer();
    if (this.page === 'pipeline') this.renderCurrentPage();
  }

  private openAddLead(): void {
    const backdrop = this.root.querySelector<HTMLElement>('#modal-backdrop');
    if (!backdrop) return;
    openAddLeadModal(backdrop, async (input) => {
      const res = await addLeadWithDedupe(input, { database: db });
      if (!res.saved && res.duplicate) {
        const allow = window.confirm(
          `Possible duplicate of "${res.duplicate.existing.businessName}" (matched by ${res.duplicate.reason}). Save anyway?`,
        );
        if (!allow) return;
        await addLeadWithDedupe(input, { allowDuplicate: true, database: db });
      }
      await this.refreshData();
      this.selectedLeadId = res.lead.id;
      this.renderShell();
      this.renderCurrentPage();
      this.renderDrawer();
      showToast(`Added "${res.lead.businessName}"`);
    });
  }

  private openCsvImport(): void {
    const backdrop = this.root.querySelector<HTMLElement>('#modal-backdrop');
    if (!backdrop) return;
    openCsvImportModal(backdrop, async (inputs) => {
      const res = await bulkImportLeads(inputs, db);
      await this.refreshData();
      this.renderShell();
      this.renderCurrentPage();
      return { added: res.added, skipped: res.skipped };
    });
  }

  private async handleExportJson(): Promise<void> {
    const bundle = await buildBackupBundle(db);
    const json = serializeBackup(bundle);
    const date = new Date().toISOString().slice(0, 10);
    triggerFileDownload(json, `lead-machine-backup-${date}.json`, 'application/json;charset=utf-8');
    showToast(`Exported ${bundle.leads.length} leads to JSON`);
  }

  private handleExportCsv(): void {
    const csv = exportLeadsToCsv(this.leads);
    const date = new Date().toISOString().slice(0, 10);
    triggerFileDownload(csv, `lead-machine-leads-${date}.csv`, 'text/csv;charset=utf-8');
    showToast(`Exported ${this.leads.length} leads to CSV`);
  }
}

import { BUSINESS_CATEGORIES, DEFAULT_TEMPLATES } from './data';
import { db, ensureSeedData, getAdvisorSettings } from './db';
import {
  buildBackupBundle,
  importAndMergeBackup,
  serializeBackup,
} from './services/backup';
import { exportLeadsToCsv } from './services/csv';
import { triggerFileDownload } from './services/exports';
import {
  addLeadWithDedupe,
  bulkDeleteLeads,
  bulkImportLeads,
  bulkUpdateLeadStage,
  deleteLead,
  listLeads,
  logCallOutcome,
  togglePrepQuestion,
  updateLead,
  updateLeadStage,
} from './services/leads';
import type { AdvisorSettings, Lead, LeadStage, ScriptTemplate } from './types';
import { renderDashboard } from './ui/dashboard';
import { renderLeadDrawer, type DrawerTab } from './ui/drawer';
import {
  createInitialFindState,
  destroyFindMap,
  invalidateFindMapSize,
  renderFindLeads,
  runOsmSearch,
  type FindState,
} from './ui/find';
import { openAddLeadModal, openCsvImportModal, openPatchNotesModal } from './ui/modals';
import { renderPipeline, type PipelineState } from './ui/pipeline';
import { renderSettings } from './ui/settings';
import { renderAppShellHtml, type PageKey } from './ui/shell';
import { renderTemplates, type TemplateTab } from './ui/templates';
import { showToast } from './ui/toast';

export class LeadMachineApp {
  private root: HTMLElement;
  private leads: Lead[] = [];
  private templates: ScriptTemplate[] = [];
  private settings!: AdvisorSettings;
  private page: PageKey = 'dashboard';
  private sidebarCollapsed = false;
  private selectedLeadId: string | null = null;
  private drawerTab: DrawerTab = 'call';
  private pipelineState: PipelineState = {
    searchQuery: '',
    stageFilter: 'all',
    phoneFilter: 'all',
    viewMode: 'table',
    selectedLeadId: null,
    checkedIds: new Set<string>(),
  };
  private templateKey = 'clinic';
  private templateTab: TemplateTab = 'gatekeeper';
  private previewLeadId: string | null = null;
  private focusIndex = 0;
  private findState: FindState = createInitialFindState();
  private escBound = false;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  async init(): Promise<void> {
    await ensureSeedData(db);
    await this.refreshData();
    this.applyTheme();
    this.bindGlobalKeys();
    this.renderShell();
    this.renderCurrentPage();
    this.renderDrawer();
  }

  private bindGlobalKeys(): void {
    if (this.escBound) return;
    this.escBound = true;
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const backdrop = this.root.querySelector<HTMLElement>('#modal-backdrop');
      if (backdrop?.classList.contains('open')) {
        backdrop.classList.remove('open');
        backdrop.innerHTML = '';
        return;
      }
      if (this.selectedLeadId) {
        this.selectedLeadId = null;
        this.renderDrawer();
        if (this.page === 'pipeline') this.renderCurrentPage();
      }
    });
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
    this.root.innerHTML = renderAppShellHtml({
      page: this.page,
      sidebarCollapsed: this.sidebarCollapsed,
      leads: this.leads,
      settings: this.settings,
    });
    this.bindShellEvents();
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
      invalidateFindMapSize();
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

    const openNotes = () => {
      const backdrop = this.root.querySelector<HTMLElement>('#modal-backdrop');
      if (backdrop) openPatchNotesModal(backdrop);
    };
    this.root.querySelector('#top-version-btn')?.addEventListener('click', openNotes);
    this.root.querySelector('#sb-version-btn')?.addEventListener('click', openNotes);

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
          const osmCats = BUSINESS_CATEGORIES.filter((c) => c.osmTags.length > 0);
          const counts = new Map<string, number>();
          for (const lead of this.leads) {
            counts.set(lead.category, (counts.get(lead.category) ?? 0) + 1);
          }
          const bestCat =
            osmCats.find((c) => (counts.get(c.key) ?? 0) === 0) ?? osmCats[0];
          if (bestCat) {
            this.findState.selectedCategories = [bestCat.key];
          }
          this.findState.activeTab = 'osm';
          this.navigate('find');
          void runOsmSearch(this.findState, () => this.renderCurrentPage());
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
        onPhoneFilterChange: (phoneFilter) => {
          this.pipelineState.phoneFilter = phoneFilter;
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
        onToggleCheck: (leadId) => {
          if (this.pipelineState.checkedIds.has(leadId)) {
            this.pipelineState.checkedIds.delete(leadId);
          } else {
            this.pipelineState.checkedIds.add(leadId);
          }
          this.renderCurrentPage();
        },
        onToggleCheckAll: (ids, checked) => {
          if (checked) {
            ids.forEach((id) => this.pipelineState.checkedIds.add(id));
          } else {
            ids.forEach((id) => this.pipelineState.checkedIds.delete(id));
          }
          this.renderCurrentPage();
        },
        onBulkMarkDead: async (ids) => {
          await bulkUpdateLeadStage(ids, 'dead', db);
          this.pipelineState.checkedIds.clear();
          await this.refreshData();
          this.renderShell();
          this.renderCurrentPage();
          this.renderDrawer();
          showToast(`Marked ${ids.length} lead(s) as Dead`);
        },
        onBulkDelete: async (ids) => {
          await bulkDeleteLeads(ids, db);
          if (this.selectedLeadId && ids.includes(this.selectedLeadId)) {
            this.selectedLeadId = null;
          }
          this.pipelineState.checkedIds.clear();
          await this.refreshData();
          this.renderShell();
          this.renderCurrentPage();
          this.renderDrawer();
          showToast(`Deleted ${ids.length} lead(s)`);
        },
        onClearChecks: () => {
          this.pipelineState.checkedIds.clear();
          this.renderCurrentPage();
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
    const idx = this.leads.findIndex((l) => l.id === this.selectedLeadId);
    const lead = idx >= 0 ? (this.leads[idx] ?? null) : null;
    const isOverlayMode = this.page === 'find' || window.innerWidth <= 1280;

    renderLeadDrawer(drawerEl, lead, this.templates, this.settings, {
      activeTab: this.drawerTab,
      hasPrev: idx > 0,
      hasNext: idx >= 0 && idx < this.leads.length - 1,
      isOverlayMode,
      onTabChange: (tab) => {
        this.drawerTab = tab;
        this.renderDrawer();
      },
      onPrevLead: () => {
        if (idx > 0) {
          this.selectedLeadId = this.leads[idx - 1]?.id ?? null;
          this.renderDrawer();
          if (this.page === 'pipeline') this.renderCurrentPage();
        }
      },
      onNextLead: () => {
        if (idx >= 0 && idx < this.leads.length - 1) {
          this.selectedLeadId = this.leads[idx + 1]?.id ?? null;
          this.renderDrawer();
          if (this.page === 'pipeline') this.renderCurrentPage();
        }
      },
      onClose: () => {
        this.selectedLeadId = null;
        this.renderDrawer();
        invalidateFindMapSize();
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
      onLogOutcome: async (id, outcome) => {
        await logCallOutcome(id, outcome, { database: db });
        await this.refreshData();
        this.renderShell();
        this.renderCurrentPage();
        this.renderDrawer();
        showToast('Call outcome logged');
      },
      onTogglePrepQuestion: async (id, rank) => {
        await togglePrepQuestion(id, rank, db);
        await this.refreshData();
        this.renderDrawer();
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
    invalidateFindMapSize();
  }

  private selectLead(id: string): void {
    this.selectedLeadId = id;
    if (window.innerWidth <= 1440 && !this.sidebarCollapsed) {
      this.sidebarCollapsed = true;
      this.renderShell();
      this.renderCurrentPage();
    }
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

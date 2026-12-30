import { BUSINESS_CATEGORIES, DEFAULT_TEMPLATES } from './data';
import type { ScriptTone } from './data/playbooks';
import { db, ensureSeedData, getAdvisorSettings } from './db';
import {
  exportCsvLeadsFile,
  exportJsonBackupFile,
  exportPlaybookPackFile,
  exportTerritoryPackFile,
  handleJsonBackupFileInput,
  handleLeaderPackFileInput,
} from './services/io-actions';
import {
  addLeadWithDedupe,
  bulkDeleteLeads,
  bulkImportLeads,
  bulkUpdateLeadStage,
  deleteLead,
  listLeads,
  logCallOutcome,
  toggleDoNotCall,
  togglePrepQuestion,
  updateLead,
  updateLeadStage,
  type NewLeadInput,
} from './services/leads';
import { wipeAllLocalData } from './services/packs';
import { computeActivityMetrics } from './services/reports';
import { celebrateMilestone, playClickTick, toggleSoundEnabled } from './services/tactile';
import type { AdvisorSettings, Lead, LeadStage, ScriptTemplate } from './types';
import {
  bindGlobalShortcuts,
  launchAddLeadOverlay,
  launchCommandPaletteOverlay,
  launchCsvImportOverlay,
  launchRouteOverlay,
  launchSprintOverlay,
  launchTriageOverlay,
  type OverlayContext,
} from './ui/app-overlays';
import { renderDashboard } from './ui/dashboard';
import { renderLeadDrawer, type DrawerTab } from './ui/drawer';
import {
  createInitialFindState,
  destroyFindMap,
  invalidateFindMapSize,
  renderCaptureWorkspace,
  renderTerritoryMap,
  runOsmSearch,
  type FindHandlers,
  type FindState,
} from './ui/find';
import { openPatchNotesModal } from './ui/modals';
import { destroyMomentumChart, renderMomentumPage } from './ui/momentum';
import { renderPipeline, type PipelineState } from './ui/pipeline';
import { renderRoleplayDojo } from './ui/roleplay';
import { renderSettings } from './ui/settings';
import { renderAppShellHtml, type PageKey } from './ui/shell';
import {
  renderTemplates,
  type PlaybookAudience,
  type PlaybookSection,
  type TemplateTab,
} from './ui/templates';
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
  private drawerTone: ScriptTone | null = null;
  private pipelineState: PipelineState = {
    searchQuery: '',
    stageFilter: 'all',
    phoneFilter: 'all',
    sortField: 'createdAt',
    sortDir: 'desc',
    groupBy: 'flat',
    viewMode: 'table',
    selectedLeadId: null,
    checkedIds: new Set<string>(),
  };
  private playbookSection: PlaybookSection = 'battlecards';
  private playbookAudience: PlaybookAudience = 'b2b';
  private playbookTone: ScriptTone | null = null;
  private playbookEditMode = false;
  private templateKey = 'clinic';
  private b2cKey = 'young_pro';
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
    bindGlobalShortcuts({
      root: this.root,
      onCmdK: () => this.openCmdPalette(),
      onCloseDrawer: () => {
        if (!this.selectedLeadId) return;
        this.selectedLeadId = null;
        this.renderDrawer();
        if (this.page === 'pipeline') this.renderCurrentPage();
      },
      onStepLead: (delta) => {
        if (!this.selectedLeadId) return;
        const idx = this.leads.findIndex((l) => l.id === this.selectedLeadId);
        const next = this.leads[idx + delta];
        if (idx >= 0 && next) this.selectLead(next.id);
      },
    });
  }

  private async refreshData(): Promise<void> {
    const [leads, templates, settings, sweeps] = await Promise.all([
      listLeads(db),
      db.templates.toArray(),
      getAdvisorSettings(db),
      db.sweeps.orderBy('sweptAt').reverse().limit(6).toArray().catch(() => []),
    ]);
    this.leads = leads;
    this.templates = templates;
    this.settings = settings;
    this.findState.recentSweeps = sweeps;
  }

  private applyTheme(): void {
    document.documentElement.dataset.theme = this.settings.theme;
  }

  private rerenderAll(): void {
    this.renderShell();
    this.renderCurrentPage();
    this.renderDrawer();
  }

  private async reloadAndRender(): Promise<void> {
    await this.refreshData();
    this.rerenderAll();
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
      this.rerenderAll();
      invalidateFindMapSize();
    });

    this.root.querySelector('#top-sound')?.addEventListener('click', () => {
      const enabled = toggleSoundEnabled();
      this.rerenderAll();
      showToast(enabled ? 'Tactile UI sounds enabled' : 'Tactile UI sounds muted');
    });

    this.root.querySelector('#top-theme')?.addEventListener('click', async () => {
      this.settings = { ...this.settings, theme: this.settings.theme === 'dark' ? 'light' : 'dark' };
      await db.settings.put(this.settings);
      this.applyTheme();
      this.rerenderAll();
    });

    this.root.querySelector('#top-settings-mobile')?.addEventListener('click', () => this.navigate('settings'));
    this.root.querySelector('#top-add-lead')?.addEventListener('click', () => this.openAddLead());
    this.root.querySelector('#top-cmd-k')?.addEventListener('click', () => this.openCmdPalette());
    this.root.querySelector('#top-export-json')?.addEventListener('click', () => void this.handleExportJson());

    const openNotes = () => {
      const backdrop = this.root.querySelector<HTMLElement>('#modal-backdrop');
      if (backdrop) openPatchNotesModal(backdrop);
    };
    this.root.querySelector('#top-version-btn')?.addEventListener('click', openNotes);
    this.root.querySelector('#sb-version-btn')?.addEventListener('click', openNotes);

    const jsonInput = this.root.querySelector<HTMLInputElement>('#json-import-input');
    this.root.querySelector('#top-import-json')?.addEventListener('click', () => jsonInput?.click());
    jsonInput?.addEventListener('change', async () => {
      const file = jsonInput.files?.[0];
      if (!file) return;
      await handleJsonBackupFileInput(file, async () => {
        await this.refreshData();
        this.applyTheme();
        this.rerenderAll();
      });
      jsonInput.value = '';
    });

    const packInput = this.root.querySelector<HTMLInputElement>('#pack-import-input');
    packInput?.addEventListener('change', async () => {
      const file = packInput.files?.[0];
      if (!file) return;
      await handleLeaderPackFileInput(file, async () => { await this.reloadAndRender(); });
      packInput.value = '';
    });
  }

  private navigate(page: PageKey): void {
    this.page = page;
    this.rerenderAll();
  }

  private async saveSingleLeadWithPrompt(input: NewLeadInput): Promise<void> {
    const res = await addLeadWithDedupe(input, { database: db });
    if (!res.saved && res.duplicate) {
      const allow = window.confirm(
        `Possible duplicate of "${res.duplicate.existing.businessName}" (matched by ${res.duplicate.reason}). Save anyway?`,
      );
      if (!allow) return;
      await addLeadWithDedupe(input, { allowDuplicate: true, database: db });
    }
    this.selectedLeadId = res.lead.id;
    await this.reloadAndRender();
    showToast(`Added "${res.lead.businessName}"`);
  }

  private getFindHandlers(): FindHandlers {
    return {
      onStateChange: () => this.renderCurrentPage(),
      onAddSingleLead: (input) => this.saveSingleLeadWithPrompt(input),
      onBulkAddLeads: async (inputs) => {
        const res = await bulkImportLeads(inputs, db);
        await this.refreshData();
        this.renderShell();
        this.renderCurrentPage();
        return { added: res.added, skipped: res.skipped };
      },
      onOpenCsvImport: () => this.openCsvImport(),
      onOpenAddLead: () => this.openAddLead(),
    };
  }

  private renderCurrentPage(): void {
    const content = this.root.querySelector<HTMLElement>('#page-content');
    if (!content) return;

    if (this.page !== 'map') destroyFindMap();
    if (this.page !== 'momentum') destroyMomentumChart();

    if (this.page === 'momentum') { renderMomentumPage(content, this.leads, this.settings, () => this.openSprint()); return; }
    if (this.page === 'roleplay') { renderRoleplayDojo(content); return; }
    if (this.page === 'map') { renderTerritoryMap(content, this.leads, this.findState, this.getFindHandlers()); return; }
    if (this.page === 'capture') { renderCaptureWorkspace(content, this.leads, this.findState, this.getFindHandlers()); return; }

    if (this.page === 'dashboard') {
      renderDashboard(content, this.leads, this.templates, this.settings, {
        focusIndex: this.focusIndex,
        onSkipFocus: () => { this.focusIndex += 1; this.renderCurrentPage(); },
        onSelectLead: (id) => this.selectLead(id),
        onNavigate: (target) => this.navigate(target),
        onAutoFind: () => this.runAutoFind(),
        onStartSprint: () => this.openSprint(),
        onOpenRoute: () => this.openRoute(),
        onOpenTriage: () => this.openTriage(),
        onQuickAddLead: (input) => this.saveSingleLeadWithPrompt(input),
        onExportBackup: () => this.handleExportJson(),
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
        onStageFilterChange: (stage) => { this.pipelineState.stageFilter = stage; this.renderCurrentPage(); },
        onPhoneFilterChange: (phoneFilter) => { this.pipelineState.phoneFilter = phoneFilter; this.renderCurrentPage(); },
        onSortColumn: (field) => {
          if (this.pipelineState.sortField === field) {
            this.pipelineState.sortDir = this.pipelineState.sortDir === 'asc' ? 'desc' : 'asc';
          } else {
            this.pipelineState.sortField = field;
            this.pipelineState.sortDir = field === 'businessName' || field === 'category' ? 'asc' : 'desc';
          }
          this.renderCurrentPage();
        },
        onGroupByChange: (groupBy) => { this.pipelineState.groupBy = groupBy; this.renderCurrentPage(); },
        onViewModeChange: (mode) => { this.pipelineState.viewMode = mode; this.renderCurrentPage(); },
        onStageDrop: async (leadId, newStage) => {
          await updateLeadStage(leadId, newStage, db);
          if (newStage === 'appt' || newStage === 'client') celebrateMilestone();
          else playClickTick();
          await this.refreshData();
          this.renderCurrentPage();
          this.renderDrawer();
          showToast('Stage updated');
        },
        onToggleCheck: (leadId) => {
          const set = this.pipelineState.checkedIds;
          if (set.has(leadId)) set.delete(leadId);
          else set.add(leadId);
          this.renderCurrentPage();
        },
        onToggleCheckAll: (ids, checked) => {
          ids.forEach((id) => (checked ? this.pipelineState.checkedIds.add(id) : this.pipelineState.checkedIds.delete(id)));
          this.renderCurrentPage();
        },
        onBulkMarkDead: async (ids) => {
          await bulkUpdateLeadStage(ids, 'dead', db);
          this.pipelineState.checkedIds.clear();
          await this.reloadAndRender();
          showToast(`Marked ${ids.length} lead(s) as Dead`);
        },
        onBulkDelete: async (ids) => {
          await bulkDeleteLeads(ids, db);
          if (this.selectedLeadId && ids.includes(this.selectedLeadId)) this.selectedLeadId = null;
          this.pipelineState.checkedIds.clear();
          await this.reloadAndRender();
          showToast(`Deleted ${ids.length} lead(s)`);
        },
        onClearChecks: () => { this.pipelineState.checkedIds.clear(); this.renderCurrentPage(); },
        onExportCsv: () => exportCsvLeadsFile(this.leads),
        onOpenCsvImport: () => this.openCsvImport(),
        onOpenTriage: () => this.openTriage(),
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
          section: this.playbookSection,
          audience: this.playbookAudience,
          selectedKey: this.templateKey,
          selectedB2cKey: this.b2cKey,
          tone: this.playbookTone,
          editMode: this.playbookEditMode,
          activeTab: this.templateTab,
          previewLeadId: this.previewLeadId ?? this.selectedLeadId,
        },
        {
          onSectionChange: (sec) => { this.playbookSection = sec; this.renderCurrentPage(); },
          onAudienceChange: (aud) => { this.playbookAudience = aud; this.playbookEditMode = false; this.renderCurrentPage(); },
          onSelectTemplate: (key) => { this.templateKey = key; this.playbookTone = null; this.renderCurrentPage(); },
          onSelectB2cKey: (key) => { this.b2cKey = key; this.renderCurrentPage(); },
          onSelectTone: (tone) => { this.playbookTone = tone; this.renderCurrentPage(); },
          onToggleEditMode: () => { this.playbookEditMode = !this.playbookEditMode; this.renderCurrentPage(); },
          onSelectTab: (tab) => { this.templateTab = tab; this.renderCurrentPage(); },
          onSelectPreviewLead: (leadId) => { this.previewLeadId = leadId; this.renderCurrentPage(); },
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

    renderSettings(content, this.settings, this.leads.length, {
      onSaveSettings: async (next) => {
        await db.settings.put(next);
        await this.reloadAndRender();
        showToast('Advisor settings saved locally');
      },
      onExportJson: () => this.handleExportJson(),
      onImportJson: () => this.root.querySelector<HTMLInputElement>('#json-import-input')?.click(),
      onExportCsv: () => exportCsvLeadsFile(this.leads),
      onOpenCsvImport: () => this.openCsvImport(),
      onExportPlaybookPack: () => exportPlaybookPackFile(this.templates),
      onExportTerritoryPack: () => exportTerritoryPackFile(this.leads, this.findState.areaLabel),
      onImportLeaderPack: () => this.root.querySelector<HTMLInputElement>('#pack-import-input')?.click(),
      onWipeLocalData: async () => {
        await wipeAllLocalData(db);
        this.selectedLeadId = null;
        await this.refreshData();
        this.applyTheme();
        this.rerenderAll();
        showToast('All local data wiped');
      },
    });
  }

  private renderDrawer(): void {
    const drawerEl = this.root.querySelector<HTMLElement>('#lead-drawer');
    if (!drawerEl) return;
    const idx = this.leads.findIndex((l) => l.id === this.selectedLeadId);
    const lead = idx >= 0 ? (this.leads[idx] ?? null) : null;
    const isOverlayMode = this.page === 'map' || window.innerWidth <= 1280;

    renderLeadDrawer(drawerEl, lead, this.templates, this.settings, {
      activeTab: this.drawerTab,
      scriptTone: this.drawerTone,
      hasPrev: idx > 0,
      hasNext: idx >= 0 && idx < this.leads.length - 1,
      isOverlayMode,
      onTabChange: (tab) => { this.drawerTab = tab; this.renderDrawer(); },
      onToneChange: (tone) => { this.drawerTone = tone; this.renderDrawer(); },
      onPrevLead: () => { if (idx > 0) this.selectLead(this.leads[idx - 1]!.id); },
      onNextLead: () => { if (idx >= 0 && idx < this.leads.length - 1) this.selectLead(this.leads[idx + 1]!.id); },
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
        if (stage === 'appt' || stage === 'client') celebrateMilestone();
        else playClickTick();
        await this.reloadAndRender();
        showToast('Stage updated');
      },
      onLogOutcome: async (id, outcome) => {
        await logCallOutcome(id, outcome, { database: db });
        await this.refreshData();
        const m = computeActivityMetrics(this.leads);
        if (outcome === 'booked' || m.callsToday === this.settings.dailyCallGoal) celebrateMilestone();
        else playClickTick();
        this.rerenderAll();
        showToast('Call outcome logged');
      },
      onTogglePrepQuestion: async (id, rank) => {
        await togglePrepQuestion(id, rank, db);
        await this.refreshData();
        this.renderDrawer();
      },
      onToggleDnc: async (id, doNotCall) => {
        await toggleDoNotCall(id, doNotCall, db);
        await this.reloadAndRender();
        showToast(doNotCall ? 'Lead locked as Do-Not-Call (DNC)' : 'DNC lock removed');
      },
      onFindNearbyWalkIns: (leadItem) => {
        if (leadItem.lat === null || leadItem.lng === null) return;
        Object.assign(this.findState, {
          lat: leadItem.lat,
          lng: leadItem.lng,
          areaLabel: leadItem.area || leadItem.businessName,
          radiusMeters: 1000,
        });
        this.selectedLeadId = null;
        this.navigate('map');
        void runOsmSearch(this.findState, () => this.renderCurrentPage());
      },
      onAddReferral: async (referredBy, name, phone, area) => {
        const res = await addLeadWithDedupe(
          { businessName: name, picName: name, phone, area, referredBy, source: 'referral', notes: `Referred by ${referredBy}` },
          { database: db },
        );
        if (!res.saved) { showToast(`"${name}" is already in your pipeline`); return; }
        this.selectedLeadId = res.lead.id;
        await this.reloadAndRender();
        showToast(`Referral "${name}" added`);
      },
      onDelete: async (id) => {
        const snapshot = this.leads.find((l) => l.id === id);
        await deleteLead(id, db);
        this.selectedLeadId = null;
        await this.reloadAndRender();
        showToast('Lead deleted', snapshot ? {
          undoLabel: 'Undo',
          onUndo: async () => {
            await db.leads.put(snapshot);
            this.selectedLeadId = snapshot.id;
            await this.reloadAndRender();
            showToast('Lead restored');
          },
        } : undefined);
      },
    });
    invalidateFindMapSize();
  }

  private selectLead(id: string): void {
    this.selectedLeadId = id;
    this.drawerTone = null;
    if (window.innerWidth <= 1440 && !this.sidebarCollapsed) {
      this.sidebarCollapsed = true;
      this.renderShell();
      this.renderCurrentPage();
    }
    this.renderDrawer();
    if (this.page === 'pipeline') this.renderCurrentPage();
  }

  private getOverlayCtx(): OverlayContext {
    return {
      root: this.root,
      leads: this.leads,
      templates: this.templates,
      settings: this.settings,
      startLat: this.findState.lat,
      startLng: this.findState.lng,
      startLabel: this.findState.areaLabel || 'Kuala Lumpur',
      onRefreshAndRender: () => this.reloadAndRender(),
      onSelectLead: (id) => this.selectLead(id),
      onNavigate: (page) => this.navigate(page),
      onAutoFind: () => this.runAutoFind(),
    };
  }

  private runAutoFind(): void {
    const osmCats = BUSINESS_CATEGORIES.filter((c) => c.osmTags.length > 0);
    const counts = new Map<string, number>();
    this.leads.forEach((l) => counts.set(l.category, (counts.get(l.category) ?? 0) + 1));
    const bestCat = osmCats.find((c) => (counts.get(c.key) ?? 0) === 0) ?? osmCats[0];
    if (bestCat) this.findState.selectedCategories = [bestCat.key];
    this.navigate('map');
    void runOsmSearch(this.findState, () => this.renderCurrentPage());
  }

  private openSprint = () => launchSprintOverlay(this.getOverlayCtx());
  private openTriage = () => launchTriageOverlay(this.getOverlayCtx());
  private openRoute = () => launchRouteOverlay(this.getOverlayCtx());
  private openCmdPalette = () => launchCommandPaletteOverlay(this.getOverlayCtx());
  private openAddLead = () => launchAddLeadOverlay(this.getOverlayCtx());
  private openCsvImport = () => launchCsvImportOverlay(this.getOverlayCtx());

  private async handleExportJson(): Promise<void> {
    this.settings = await exportJsonBackupFile(this.settings);
  }
}

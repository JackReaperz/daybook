import { BUSINESS_CATEGORIES, DEFAULT_TEMPLATES } from './data';
import type { ScriptTone } from './data/playbooks';
import { db, ensureSeedData, getAdvisorSettings } from './db';
import { exportCsvLeadsFile, exportJsonBackupFile, exportPlaybookPackFile, exportTerritoryPackFile } from './services/io-actions';
import { addLeadWithDedupe, bulkDeleteLeads, bulkImportLeads, bulkUpdateLeadStage, deleteLead, listLeads, logCallOutcome, toggleDoNotCall, togglePrepQuestion, updateLead, updateLeadStage, type NewLeadInput } from './services/leads';
import { wipeAllLocalData } from './services/packs';
import { computeActivityMetrics } from './services/reports';
import { bindGlobalTactileClicks, celebrateMilestone, playClickTick, playComboTick } from './services/tactile';
import { applyAppearance, getContainerStyle, getThemePreset } from './services/theme';
import { setGlobalLanguage } from './services/game-feel';
import { deleteScheduleEvent, listScheduleEvents, saveScheduleEvent } from './services/schedule';
import { isZenBootEnabled, isZenDismissedThisSession, setZenDismissedThisSession } from './services/zen';
import type { AdvisorSettings, Lead, LeadStage, ScheduleEvent, ScriptTemplate } from './types';
import { bindGlobalShortcuts, launchAddLeadOverlay, launchCommandPaletteOverlay, launchCsvImportOverlay, launchRouteOverlay, launchSprintOverlay, launchTriageOverlay, type OverlayContext } from './ui/app-overlays';
import { renderDashboard, stopDashboardClock } from './ui/dashboard';
import { renderLeadDrawer, type DrawerHandlers, type DrawerTab } from './ui/drawer';
import { renderLeadDossierPage } from './ui/lead-dossier';
import { createInitialFindState, destroyFindMap, invalidateFindMapSize, renderScoutWorkspace, runOsmSearch, type FindHandlers, type FindState } from './ui/find';
import { openPatchNotesModal } from './ui/modals';
import { destroyMomentumChart } from './ui/momentum';
import { renderPipeline, type PipelineState } from './ui/pipeline';
import { stopRoleplayTimer } from './ui/roleplay';
import { destroyScheduleCalendar, renderSchedulePage } from './ui/schedule';
import { renderSettings } from './ui/settings';
import { renderZenCallCockpit } from './ui/zen-call-cockpit';
import { renderZenLaunchpad, stopZenTimers } from './ui/zen-launchpad';
import { renderAppShellHtml, type PageKey } from './ui/shell';
import { bindAppShellEvents } from './ui/shell-events';
import { renderStudioHub, type StudioTab } from './ui/studio';
import type { PlaybookAudience, PlaybookSection, TemplateTab } from './ui/templates';
import { showToast } from './ui/toast';

export class LeadMachineApp {
  private root: HTMLElement;
  private leads: Lead[] = []; private templates: ScriptTemplate[] = []; private events: ScheduleEvent[] = [];
  private settings!: AdvisorSettings; private page: PageKey = 'today'; private studioTab: StudioTab = 'playbooks';
  private selectedLeadId: string | null = null; private drawerTab: DrawerTab = 'prep'; private drawerTone: ScriptTone | null = null;
  private zenCallLeadId: string | null = null;
  private pipelineState: PipelineState = {
    searchQuery: '', stageFilter: 'all', phoneFilter: 'all',
    sortField: 'createdAt', sortDir: 'desc', groupBy: 'flat',
    viewMode: 'table', selectedLeadId: null, checkedIds: new Set<string>(),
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
  private sessionCombo = 0;
  private findState: FindState = createInitialFindState();
  private escBound = false;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  async init(): Promise<void> {
    await ensureSeedData(db);
    await this.refreshData();
    this.applyTheme();
    bindGlobalTactileClicks();
    this.bindGlobalKeys();
    this.rerenderAll();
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
    const [leads, templates, settings, sweeps, events] = await Promise.all([
      listLeads(db), db.templates.toArray(), getAdvisorSettings(db),
      db.sweeps.orderBy('sweptAt').reverse().limit(6).toArray().catch(() => []), listScheduleEvents(db),
    ]);
    this.leads = leads; this.templates = templates; this.settings = settings;
    this.findState.recentSweeps = sweeps; this.events = events;
  }

  private applyTheme(): void {
    applyAppearance(getThemePreset(this.settings.theme), getContainerStyle());
  }

  private rerenderAll(): void {
    const prevScroll = this.root.querySelector<HTMLElement>('#page-content')?.scrollTop ?? 0;
    this.renderShell();
    this.renderCurrentPage();
    this.renderDrawer();
    const nextCanvas = this.root.querySelector<HTMLElement>('#page-content');
    if (nextCanvas && prevScroll > 0) nextCanvas.scrollTop = prevScroll;
  }

  private async reloadAndRender(): Promise<void> {
    await this.refreshData();
    this.rerenderAll();
  }

  private renderShell(): void {
    this.root.innerHTML = renderAppShellHtml({
      page: this.page,
      leads: this.leads,
      settings: this.settings,
      isFullBleed: this.page === 'scout' && this.findState.scoutMode === 'map',
    });
    this.bindShellEvents();
  }

  private bindShellEvents(): void {
    bindAppShellEvents({
      root: this.root,
      getSettings: () => this.settings,
      setSettings: (next) => { this.settings = next; },
      onNavigate: (page) => this.navigate(page),
      onOpenAddLead: () => this.openAddLead(),
      onOpenCmdPalette: () => this.openCmdPalette(),
      onOpenZen: () => { this.zenCallLeadId = null; setZenDismissedThisSession(false); this.navigate('today'); },
      onExportJson: () => this.handleExportJson(),
      onAfterBackupImport: async () => {
        await this.refreshData();
        this.applyTheme();
        this.rerenderAll();
      },
      onAfterPackImport: async () => { await this.reloadAndRender(); },
      onChipsChanged: () => { this.rerenderAll(); },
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
      onStateChange: () => {
        const canvas = this.root.querySelector<HTMLElement>('#page-content');
        canvas?.classList.toggle('v4-canvas-fullbleed', this.page === 'scout' && this.findState.scoutMode === 'map');
        this.renderCurrentPage();
      },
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

    if (this.page !== 'today') { stopDashboardClock(); stopZenTimers(); }
    if (this.page !== 'schedule') destroyScheduleCalendar();
    if (this.page !== 'scout') destroyFindMap();
    if (this.page !== 'studio') { destroyMomentumChart(); stopRoleplayTimer(); }

    if (this.page === 'schedule') {
      renderSchedulePage(content, this.leads, this.events, {
        onSelectLead: (id) => this.selectLead(id),
        onRescheduleLead: async (leadId, isoStart) => { await this.scheduleLeadDate(leadId, isoStart, false); },
        onSaveEvent: async (evt) => { await saveScheduleEvent(evt, db); playClickTick(); await this.reloadAndRender(); showToast('Schedule block saved'); },
        onDeleteEvent: async (id) => { await deleteScheduleEvent(id, db); await this.reloadAndRender(); showToast('Schedule block removed'); },
      });
      return;
    }

    if (this.page === 'scout') {
      renderScoutWorkspace(content, this.leads, this.findState, this.getFindHandlers());
      return;
    }

    if (this.page === 'today') {
      if (this.zenCallLeadId) {
        const idx = this.leads.findIndex((l) => l.id === this.zenCallLeadId);
        const zLead = idx >= 0 ? (this.leads[idx] ?? null) : null;
        if (zLead) {
          stopDashboardClock(); stopZenTimers();
          content.innerHTML = `<div class="v4-canvas-inner"><div id="zcc-slot"></div></div>`;
          const zSlot = content.querySelector<HTMLElement>('#zcc-slot');
          if (zSlot) {
            renderZenCallCockpit(zSlot, zLead, this.templates, this.settings, {
              hasPrev: idx > 0, hasNext: idx >= 0 && idx < this.leads.length - 1,
              onExit: () => { this.zenCallLeadId = null; this.renderCurrentPage(); },
              onPrev: () => { if (idx > 0) { this.zenCallLeadId = this.leads[idx - 1]!.id; this.renderCurrentPage(); } },
              onNext: () => { if (idx >= 0 && idx < this.leads.length - 1) { this.zenCallLeadId = this.leads[idx + 1]!.id; this.renderCurrentPage(); } },
              onOpenFullDrawer: () => { const id = zLead.id; this.zenCallLeadId = null; this.selectLead(id); this.renderCurrentPage(); },
              onLogCall: async (id, outcome, note, objTag) => {
                await logCallOutcome(id, outcome, { note, objectionTag: objTag, database: db });
                this.sessionCombo += 1;
                await this.refreshData();
                if (outcome === 'booked') celebrateMilestone(); else playComboTick(this.sessionCombo);
                const nextLead = this.leads[idx + 1];
                this.zenCallLeadId = nextLead ? nextLead.id : null;
                this.rerenderAll();
                showToast(`Logged · Combo x${this.sessionCombo}`);
              },
              onQuickBook: async (id, iso) => { await this.scheduleLeadDate(id, iso, true); this.zenCallLeadId = null; this.renderCurrentPage(); },
            });
          }
          return;
        }
        this.zenCallLeadId = null;
      }

      if (isZenBootEnabled() && !isZenDismissedThisSession()) {
        stopDashboardClock();
        content.innerHTML = `<div class="v4-canvas-inner"><div id="zen-slot"></div></div>`;
        const zenSlot = content.querySelector<HTMLElement>('#zen-slot');
        if (zenSlot) {
          renderZenLaunchpad(zenSlot, this.leads, this.settings, {
            onStartCallRun: () => { setZenDismissedThisSession(true); this.renderCurrentPage(); this.openSprint(); },
            onEnterDashboard: () => { setZenDismissedThisSession(true); this.renderCurrentPage(); },
            onOpenSchedule: () => { setZenDismissedThisSession(true); this.navigate('schedule'); },
          });
        }
        return;
      }
      stopZenTimers();
      renderDashboard(content, this.leads, this.templates, this.settings, {
        focusIndex: this.focusIndex,
        sessionCombo: this.sessionCombo,
        onSkipFocus: () => { this.focusIndex += 1; this.renderCurrentPage(); },
        onSelectLead: (id) => { this.zenCallLeadId = id; this.renderCurrentPage(); },
        onNavigate: (target) => this.navigate(target),
        onOpenMomentum: () => { this.studioTab = 'momentum'; this.navigate('studio'); },
        onOpenCapture: () => { this.findState.scoutMode = 'capture'; this.navigate('scout'); },
        onOpenPipelineStage: (stage) => { this.pipelineState.stageFilter = stage; this.navigate('pipeline'); },
        onAutoFind: () => this.runAutoFind(),
        onStartSprint: () => this.openSprint(),
        onOpenRoute: () => this.openRoute(),
        onOpenTriage: () => this.openTriage(),
        onQuickAddLead: (input) => this.saveSingleLeadWithPrompt(input),
        onScheduleLead: (leadId, isoDate, markAppt) => this.scheduleLeadDate(leadId, isoDate, markAppt),
        onExportBackup: () => this.handleExportJson(),
      }, this.events);
      return;
    }

    if (this.page === 'pipeline') {
      const idx = this.leads.findIndex((l) => l.id === this.selectedLeadId);
      const activeLead = idx >= 0 ? (this.leads[idx] ?? null) : null;
      if (activeLead) {
        renderLeadDossierPage(content, activeLead, this.leads, this.templates, this.settings, {
          drawerHandlers: this.buildDrawerHandlers(idx, false),
          onBackToPipeline: () => {
            this.selectedLeadId = null;
            this.renderCurrentPage();
            this.renderDrawer();
          },
          onLogDetailedCall: async (id, outcome, note, objectionTag) => {
            await logCallOutcome(id, outcome, { note, objectionTag, database: db });
            this.sessionCombo += 1;
            await this.refreshData();
            if (outcome === 'booked') celebrateMilestone();
            else playComboTick(this.sessionCombo);
            this.rerenderAll();
          },
        });
        return;
      }

      content.innerHTML = `<div class="v4-canvas-inner"><div id="pipe-slot"></div></div>`;
      const pipeSlot = content.querySelector<HTMLElement>('#pipe-slot');
      if (!pipeSlot) return;
      this.pipelineState.selectedLeadId = this.selectedLeadId;
      renderPipeline(pipeSlot, this.leads, this.pipelineState, {
        onSelectLead: (id) => this.selectLead(id),
        onSearchChange: (q) => {
          this.pipelineState.searchQuery = q;
          this.renderCurrentPage();
          const input = this.root.querySelector<HTMLInputElement>('#pipe-search-input');
          if (input) { input.focus(); input.setSelectionRange(q.length, q.length); }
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
          if (newStage === 'appt' || newStage === 'client') celebrateMilestone(); else playClickTick();
          await this.reloadAndRender();
          showToast('Stage updated');
        },
        onToggleCheck: (leadId) => {
          const set = this.pipelineState.checkedIds;
          if (set.has(leadId)) set.delete(leadId); else set.add(leadId);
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
        onOpenCalendar: () => this.navigate('today'),
      });
      return;
    }

    if (this.page === 'studio') {
      renderStudioHub(content, {
        activeTab: this.studioTab, leads: this.leads, templates: this.templates, settings: this.settings,
        onTabChange: (tab) => { this.studioTab = tab; this.renderCurrentPage(); },
        onStartSprint: () => this.openSprint(),
        templatesState: {
          section: this.playbookSection, audience: this.playbookAudience, selectedKey: this.templateKey,
          selectedB2cKey: this.b2cKey, tone: this.playbookTone, editMode: this.playbookEditMode,
          activeTab: this.templateTab, previewLeadId: this.previewLeadId ?? this.selectedLeadId,
        },
        templatesHandlers: {
          onSectionChange: (sec) => { this.playbookSection = sec; this.studioTab = sec === 'frameworks' ? 'frameworks' : 'playbooks'; this.renderCurrentPage(); },
          onAudienceChange: (aud) => { this.playbookAudience = aud; this.playbookEditMode = false; this.renderCurrentPage(); },
          onSelectTemplate: (key) => { this.templateKey = key; this.playbookTone = null; this.renderCurrentPage(); },
          onSelectB2cKey: (key) => { this.b2cKey = key; this.renderCurrentPage(); },
          onSelectTone: (tone) => { setGlobalLanguage(tone); this.playbookTone = tone; this.renderCurrentPage(); },
          onToggleEditMode: () => { this.playbookEditMode = !this.playbookEditMode; this.renderCurrentPage(); },
          onSelectTab: (tab) => { this.templateTab = tab; this.renderCurrentPage(); },
          onSelectPreviewLead: (leadId) => { this.previewLeadId = leadId; this.renderCurrentPage(); },
          onSaveTemplate: async (tmpl) => { await db.templates.put(tmpl); await this.refreshData(); this.renderDrawer(); showToast('Template saved'); },
          onAddTemplate: async (tmpl) => { await db.templates.put(tmpl); this.templateKey = tmpl.key; await this.refreshData(); this.renderCurrentPage(); showToast(`Playbook "${tmpl.name}" created`); },
          onResetDefaults: async () => { await db.templates.bulkPut(DEFAULT_TEMPLATES.map((t) => ({ ...t }))); await this.reloadAndRender(); showToast('Default playbooks restored'); },
        },
      });
      return;
    }

    content.innerHTML = `<div class="v4-canvas-inner"><div id="settings-slot"></div></div>`;
    const settingsSlot = content.querySelector<HTMLElement>('#settings-slot');
    if (!settingsSlot) return;
    renderSettings(settingsSlot, this.settings, this.leads.length, {
      onSaveSettings: async (next) => {
        await db.settings.put(next);
        await this.reloadAndRender();
        showToast('Advisor settings saved locally');
      },
      onAppearanceChange: async (mode) => {
        this.settings = { ...this.settings, theme: mode };
        await db.settings.put(this.settings);
      },
      onOpenPatchNotes: () => {
        const backdrop = this.root.querySelector<HTMLElement>('#modal-backdrop');
        if (backdrop) openPatchNotesModal(backdrop);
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

  private buildDrawerHandlers(idx: number, isOverlayMode: boolean): DrawerHandlers {
    return {
      activeTab: this.drawerTab,
      scriptTone: this.drawerTone,
      hasPrev: idx > 0,
      hasNext: idx >= 0 && idx < this.leads.length - 1,
      isOverlayMode,
      onTabChange: (tab) => {
        this.drawerTab = tab;
        if (this.page === 'pipeline') this.renderCurrentPage();
        else this.renderDrawer();
      },
      onToneChange: (tone) => { setGlobalLanguage(tone); this.drawerTone = tone; this.rerenderAll(); },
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
      onScheduleLead: (leadId, isoDate, markAppt) => this.scheduleLeadDate(leadId, isoDate, markAppt),
      onLogOutcome: async (id, outcome) => {
        await logCallOutcome(id, outcome, { database: db });
        this.sessionCombo += 1;
        await this.refreshData();
        const m = computeActivityMetrics(this.leads);
        if (outcome === 'booked' || m.callsToday === this.settings.dailyCallGoal) celebrateMilestone();
        else playComboTick(this.sessionCombo);
        this.rerenderAll();
        showToast(`Call outcome logged · Combo x${this.sessionCombo}`);
      },
      onTogglePrepQuestion: async (id, rank) => {
        await togglePrepQuestion(id, rank, db);
        await this.refreshData();
        if (this.page === 'pipeline') this.renderCurrentPage();
        else this.renderDrawer();
      },
      onToggleDnc: async (id, doNotCall) => {
        await toggleDoNotCall(id, doNotCall, db);
        await this.reloadAndRender();
        showToast(doNotCall ? 'Lead locked as Do-Not-Call (DNC)' : 'DNC lock removed');
      },
      onFindNearbyWalkIns: (leadItem) => {
        if (leadItem.lat === null || leadItem.lng === null) return;
        Object.assign(this.findState, {
          scoutMode: 'map',
          lat: leadItem.lat,
          lng: leadItem.lng,
          areaLabel: leadItem.area || leadItem.businessName,
          radiusMeters: 1000,
        });
        this.selectedLeadId = null;
        this.navigate('scout');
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
      onOpenDojo: () => {
        this.selectedLeadId = null;
        this.studioTab = 'roleplay';
        this.navigate('studio');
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
    };
  }

  private renderDrawer(): void {
    const drawerEl = this.root.querySelector<HTMLElement>('#lead-drawer');
    if (!drawerEl) return;
    const idx = this.leads.findIndex((l) => l.id === this.selectedLeadId);
    const lead = this.page === 'pipeline' ? null : (idx >= 0 ? (this.leads[idx] ?? null) : null);
    const isOverlayMode = this.page === 'scout' || window.innerWidth <= 1280;
    renderLeadDrawer(drawerEl, lead, this.templates, this.settings, this.buildDrawerHandlers(idx, isOverlayMode));
    invalidateFindMapSize();
  }

  private selectLead(id: string): void {
    this.selectedLeadId = id;
    this.drawerTone = null;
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
    this.findState.scoutMode = 'map';
    this.navigate('scout');
    void runOsmSearch(this.findState, () => this.renderCurrentPage());
  }

  private openSprint = () => launchSprintOverlay(this.getOverlayCtx());
  private openTriage = () => launchTriageOverlay(this.getOverlayCtx());
  private openRoute = () => launchRouteOverlay(this.getOverlayCtx());
  private openCmdPalette = () => launchCommandPaletteOverlay(this.getOverlayCtx());
  private openAddLead = () => launchAddLeadOverlay(this.getOverlayCtx());
  private openCsvImport = () => launchCsvImportOverlay(this.getOverlayCtx());

  private async scheduleLeadDate(leadId: string, isoDate: string, markAppt: boolean): Promise<void> {
    await updateLead(leadId, { nextFollowUpAt: isoDate, ...(markAppt ? { stage: 'appt' } : {}) }, db);
    if (markAppt) celebrateMilestone();
    else playClickTick();
    await this.reloadAndRender();
    showToast(markAppt ? 'Appointment locked on schedule' : 'Follow-up scheduled');
  }

  private async handleExportJson(): Promise<void> {
    this.settings = await exportJsonBackupFile(this.settings);
  }
}

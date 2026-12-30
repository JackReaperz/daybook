import { db } from '../db';
import {
  addLeadWithDedupe,
  bulkImportLeads,
  logCallOutcome,
  updateLead,
  updateLeadStage,
} from '../services/leads';
import { formatWhatsAppScorecard } from '../services/reports';
import { animatePopIn, celebrateMilestone, playClickTick } from '../services/tactile';
import type { AdvisorSettings, Lead, ScriptTemplate } from '../types';
import { openCommandPalette } from './command-palette';
import { openAddLeadModal, openCsvImportModal } from './modals';
import { openFieldRouteModal } from './route-modal';
import type { PageKey } from './shell';
import { openPowerHourSprint } from './sprint';
import { showToast } from './toast';
import { startGuidedTour } from './tour';
import { openRapidEnrichTriage } from './triage';

export interface OverlayContext {
  root: HTMLElement;
  leads: Lead[];
  templates: ScriptTemplate[];
  settings: AdvisorSettings;
  startLat: number;
  startLng: number;
  startLabel: string;
  onRefreshAndRender: () => Promise<void>;
  onSelectLead: (id: string) => void;
  onNavigate: (page: PageKey) => void;
  onAutoFind: () => void;
}

function getBackdrop(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('#modal-backdrop');
}

export function launchSprintOverlay(ctx: OverlayContext): void {
  const backdrop = getBackdrop(ctx.root);
  if (!backdrop) return;
  openPowerHourSprint(backdrop, {
    leads: ctx.leads,
    templates: ctx.templates,
    settings: ctx.settings,
    targetCalls: ctx.settings.dailyCallGoal,
    onLogOutcome: async (leadId, outcome, note) => {
      await logCallOutcome(leadId, outcome, { database: db, note });
      if (outcome === 'booked') celebrateMilestone();
      else playClickTick();
      if (note) {
        const cur = await db.leads.get(leadId);
        if (cur) {
          const mergedNotes = cur.notes ? `${cur.notes}\n${note}` : note;
          await updateLead(leadId, { notes: mergedNotes }, db);
        }
      }
    },
    onOpenFindPhones: () => launchTriageOverlay(ctx),
    onOpenAutoFind: () => ctx.onAutoFind(),
    onComplete: () => void ctx.onRefreshAndRender(),
  });
}

export function launchTriageOverlay(ctx: OverlayContext): void {
  const backdrop = getBackdrop(ctx.root);
  if (!backdrop) return;
  openRapidEnrichTriage(backdrop, {
    leads: ctx.leads,
    onEnrichLead: async (id, patch) => {
      await updateLead(id, patch, db);
    },
    onMarkDead: async (id) => {
      await updateLeadStage(id, 'dead', db);
    },
    onClose: () => void ctx.onRefreshAndRender(),
  });
}

export function launchRouteOverlay(ctx: OverlayContext): void {
  const backdrop = getBackdrop(ctx.root);
  if (!backdrop) return;
  openFieldRouteModal(backdrop, {
    leads: ctx.leads,
    startLat: ctx.startLat,
    startLng: ctx.startLng,
    startLabel: ctx.startLabel,
    onSelectLead: ctx.onSelectLead,
    onMarkVisited: async (leadId) => {
      await logCallOutcome(leadId, 'gatekeeper', { database: db, note: 'Field walk-in visit' });
      await ctx.onRefreshAndRender();
      showToast('Stop marked visited');
    },
  });
}

export function launchAddLeadOverlay(ctx: OverlayContext): void {
  const backdrop = getBackdrop(ctx.root);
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
    await ctx.onRefreshAndRender();
    ctx.onSelectLead(res.lead.id);
    showToast(`Added "${res.lead.businessName}"`);
  });
}

export function launchCsvImportOverlay(ctx: OverlayContext): void {
  const backdrop = getBackdrop(ctx.root);
  if (!backdrop) return;
  openCsvImportModal(backdrop, async (inputs) => {
    const res = await bulkImportLeads(inputs, db);
    await ctx.onRefreshAndRender();
    return { added: res.added, skipped: res.skipped };
  });
}

export function launchCommandPaletteOverlay(ctx: OverlayContext): void {
  const backdrop = getBackdrop(ctx.root);
  if (!backdrop) return;
  openCommandPalette(
    backdrop,
    [
      { id: 'cmd-sprint', label: 'Start 10-Call Sprint', meta: 'Action', run: () => launchSprintOverlay(ctx) },
      { id: 'cmd-triage', label: 'Find Missing Phones', meta: 'Action', run: () => launchTriageOverlay(ctx) },
      { id: 'cmd-route', label: "Today's Field Route (Waze / Maps)", meta: 'Action', run: () => launchRouteOverlay(ctx) },
      { id: 'cmd-tour', label: 'Take 30-Second Guided Tour', meta: 'Help', run: () => startGuidedTour() },
      { id: 'cmd-add', label: 'Add New Lead Manually', meta: 'Action', run: () => launchAddLeadOverlay(ctx) },
      {
        id: 'cmd-wa-score',
        label: 'Copy WhatsApp Activity Scorecard',
        meta: 'Leader Report',
        run: () => {
          navigator.clipboard?.writeText(formatWhatsAppScorecard(ctx.leads, ctx.settings));
          showToast('WhatsApp Scorecard copied');
        },
      },
      { id: 'cmd-nav-dash', label: 'Go to Dashboard', meta: 'Daily Work', run: () => ctx.onNavigate('dashboard') },
      { id: 'cmd-nav-map', label: 'Go to Territory Map', meta: 'Daily Work', run: () => ctx.onNavigate('map') },
      { id: 'cmd-nav-capture', label: 'Go to Capture & Import (Paste / Warm / CSV)', meta: 'Daily Work', run: () => ctx.onNavigate('capture') },
      { id: 'cmd-nav-pipe', label: 'Go to Pipeline', meta: 'Daily Work', run: () => ctx.onNavigate('pipeline') },
      { id: 'cmd-nav-pb', label: 'Go to Playbooks & Frameworks (B2B / B2C)', meta: 'Practice', run: () => ctx.onNavigate('templates') },
      { id: 'cmd-nav-rp', label: 'Go to Buddy Roleplay Dojo', meta: 'Practice', run: () => ctx.onNavigate('roleplay') },
      { id: 'cmd-nav-mom', label: 'Go to Momentum & 84-Day Heatmap', meta: 'Practice', run: () => ctx.onNavigate('momentum') },
    ],
    ctx.leads,
    ctx.onSelectLead,
  );
  animatePopIn(backdrop.querySelector<HTMLElement>('.modal-card'));
}

export function bindGlobalShortcuts(handlers: {
  root: HTMLElement;
  onCmdK: () => void;
  onCloseDrawer: () => void;
  onStepLead: (delta: 1 | -1) => void;
}): void {
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      handlers.onCmdK();
      return;
    }
    const inInput = Boolean((e.target as HTMLElement)?.closest('input, textarea, select'));
    const backdrop = handlers.root.querySelector<HTMLElement>('#modal-backdrop');
    if (e.key === 'Escape') {
      if (backdrop?.classList.contains('open')) {
        backdrop.classList.remove('open');
        backdrop.innerHTML = '';
        return;
      }
      handlers.onCloseDrawer();
      return;
    }
    if (!inInput && !backdrop?.classList.contains('open')) {
      const key = e.key.toLowerCase();
      if (key === 'j') handlers.onStepLead(1);
      else if (key === 'k') handlers.onStepLead(-1);
    }
  });
}

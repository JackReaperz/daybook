import { db } from '../db';
import {
  handleJsonBackupFileInput,
  handleLeaderPackFileInput,
} from '../services/io-actions';
import type { ScriptTone } from '../data/playbooks';
import {
  setCockpitMode,
  setGlobalLanguage,
  toggleCockpitChip,
  toggleRunnerVision,
  type CockpitChips,
  type CockpitMode,
} from '../services/game-feel';
import { getUiCopy } from '../services/i18n';
import { toggleSoundEnabled } from '../services/tactile';
import {
  setContainerStyle,
  setThemePreset,
  type ContainerStyle,
  type ThemePreset,
} from '../services/theme';
import type { AdvisorSettings } from '../types';
import { iconSvg } from './icons';
import { openPatchNotesModal } from './modals';
import type { PageKey } from './shell';
import { showToast } from './toast';

export interface ShellEventHandlers {
  root: HTMLElement;
  getSettings: () => AdvisorSettings;
  setSettings: (next: AdvisorSettings) => void;
  onNavigate: (page: PageKey) => void;
  onOpenAddLead: () => void;
  onOpenCmdPalette: () => void;
  onExportJson: () => Promise<void>;
  onAfterBackupImport: () => Promise<void>;
  onAfterPackImport: () => Promise<void>;
  onChipsChanged: () => void;
}

let outsideClickBound = false;

export function bindAppShellEvents(h: ShellEventHandlers): void {
  h.root.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.nav as PageKey | undefined;
      if (target) h.onNavigate(target);
    });
  });

  const runnerBtn = h.root.querySelector<HTMLButtonElement>('#top-runner-btn');
  runnerBtn?.addEventListener('click', () => {
    const on = toggleRunnerVision();
    runnerBtn.classList.toggle('active', on);
    showToast(on ? 'Runner Vision ON - distractions dimmed' : 'Runner Vision OFF');
  });

  const soundBtn = h.root.querySelector<HTMLButtonElement>('#top-sound');
  soundBtn?.addEventListener('click', () => {
    const enabled = toggleSoundEnabled();
    soundBtn.innerHTML = iconSvg(enabled ? 'soundOn' : 'soundOff', 15);
    soundBtn.title = enabled ? 'Mute tactile UI sounds' : 'Enable tactile UI sounds';
    showToast(enabled ? 'Tactile UI sounds enabled' : 'Tactile UI sounds muted');
  });

  const themePopover = h.root.querySelector<HTMLElement>('#theme-popover');
  h.root.querySelector('#top-theme-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    themePopover?.classList.toggle('open');
  });

  themePopover?.querySelectorAll<HTMLButtonElement>('[data-theme-preset]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const preset = btn.dataset.themePreset as ThemePreset | undefined;
      if (!preset) return;
      const opt = setThemePreset(preset);
      const nextSettings: AdvisorSettings = { ...h.getSettings(), theme: opt.mode };
      h.setSettings(nextSettings);
      await db.settings.put(nextSettings);
      themePopover.querySelectorAll('[data-theme-preset]').forEach((b) => b.classList.toggle('active', b === btn));
      themePopover.classList.remove('open');
      showToast(`Theme: ${opt.label}`);
    });
  });

  themePopover?.querySelectorAll<HTMLButtonElement>('[data-container-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const style = btn.dataset.containerStyle as ContainerStyle | undefined;
      if (!style) return;
      setContainerStyle(style);
      themePopover.querySelectorAll('[data-container-style]').forEach((b) => b.classList.toggle('active', b === btn));
      const label = style === 'hairline' ? 'Crisp Hairline' : style === 'glass' ? 'Frosted Glass' : 'Tactile Card';
      showToast(`Surface: ${label}`);
    });
  });

  h.root.querySelectorAll<HTMLButtonElement>('[data-global-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.globalLang as ScriptTone | undefined;
      if (!lang) return;
      setGlobalLanguage(lang);
      h.onChipsChanged();
      showToast(getUiCopy(lang).langSwitchedToast);
    });
  });

  h.root.querySelectorAll<HTMLButtonElement>('[data-cockpit-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.cockpitMode as CockpitMode | undefined;
      if (!mode) return;
      setCockpitMode(mode);
      h.onChipsChanged();
      showToast(mode === 'rookie' ? 'Rookie Simple Mode (Focus View)' : 'Pro Cockpit Mode');
    });
  });

  themePopover?.querySelectorAll<HTMLInputElement>('[data-cockpit-chip]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const key = cb.dataset.cockpitChip as keyof CockpitChips | undefined;
      if (!key) return;
      toggleCockpitChip(key);
      h.onChipsChanged();
    });
  });

  if (!outsideClickBound) {
    outsideClickBound = true;
    document.addEventListener('click', (evt) => {
      const openPop = document.querySelector<HTMLElement>('#theme-popover.open');
      if (openPop && !(evt.target as HTMLElement)?.closest('.v4-theme-wrap')) {
        openPop.classList.remove('open');
      }
    });
  }

  h.root.querySelector('#top-settings-btn')?.addEventListener('click', () => h.onNavigate('settings'));
  h.root.querySelector('#top-add-lead')?.addEventListener('click', h.onOpenAddLead);
  h.root.querySelector('#top-cmd-k')?.addEventListener('click', h.onOpenCmdPalette);
  h.root.querySelector('#top-export-json')?.addEventListener('click', () => void h.onExportJson());

  h.root.querySelector('#top-version-btn')?.addEventListener('click', () => {
    const backdrop = h.root.querySelector<HTMLElement>('#modal-backdrop');
    if (backdrop) openPatchNotesModal(backdrop);
  });

  const jsonInput = h.root.querySelector<HTMLInputElement>('#json-import-input');
  h.root.querySelector('#top-import-json')?.addEventListener('click', () => jsonInput?.click());
  jsonInput?.addEventListener('change', async () => {
    const file = jsonInput.files?.[0];
    if (!file) return;
    await handleJsonBackupFileInput(file, h.onAfterBackupImport);
    jsonInput.value = '';
  });

  const packInput = h.root.querySelector<HTMLInputElement>('#pack-import-input');
  packInput?.addEventListener('change', async () => {
    const file = packInput.files?.[0];
    if (!file) return;
    await handleLeaderPackFileInput(file, h.onAfterPackImport);
    packInput.value = '';
  });
}

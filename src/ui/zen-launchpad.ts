import { esc, escAttr } from '../html-utils';
import { getGlobalLanguage } from '../services/game-feel';
import { getUiCopy } from '../services/i18n';
import { computeActivityMetrics } from '../services/reports';
import { playSuccessChime } from '../services/tactile';
import {
  getCustomZenImage,
  getDailyMainGoal,
  getDailyZenQuote,
  getZenBackdrop,
  getZenQuickTasks,
  saveCustomZenImage,
  saveDailyMainGoal,
  saveZenBackdrop,
  saveZenQuickTasks,
  ZEN_BACKDROPS,
  type ZenBackdropId,
} from '../services/zen';
import type { AdvisorSettings, Lead } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export const ZEN_SKIP_WAIT_SECONDS = 10;

export interface ZenLaunchpadHandlers {
  onStartCallRun: () => void;
  onEnterDashboard: () => void;
  onOpenSchedule: () => void;
}

let zenClockTimer: ReturnType<typeof setInterval> | null = null;
let zenSkipTimer: ReturnType<typeof setInterval> | null = null;
let zenPomoTimer: ReturnType<typeof setInterval> | null = null;
let pomoSecondsLeft = 25 * 60;
let pomoRunning = false;
let tasksPopoverOpen = false;
let bgPickerOpen = false;

export function stopZenTimers(): void {
  if (zenClockTimer) { clearInterval(zenClockTimer); zenClockTimer = null; }
  if (zenSkipTimer) { clearInterval(zenSkipTimer); zenSkipTimer = null; }
  if (zenPomoTimer) { clearInterval(zenPomoTimer); zenPomoTimer = null; }
}

function formatClock(now = new Date()): string {
  return now.toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit', hour12: false });
}

function formatPomo(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function renderZenLaunchpad(
  container: HTMLElement,
  leads: Lead[],
  settings: AdvisorSettings,
  handlers: ZenLaunchpadHandlers,
): void {
  stopZenTimers();

  const lang = getGlobalLanguage();
  const ui = getUiCopy(lang);
  const isBm = lang === 'bm';
  const metrics = computeActivityMetrics(leads);
  const callsLeft = Math.max(0, settings.dailyCallGoal - metrics.callsToday);
  const hr = new Date().getHours();
  const salutation = hr < 12 ? ui.greetMorning : hr < 18 ? ui.greetAfternoon : ui.greetEvening;
  const firstName = settings.advisorName.trim().split(' ')[0];
  const greeting = firstName ? `${salutation}, ${firstName}.` : `${salutation}.`;

  const mainGoal = getDailyMainGoal();
  const quote = getDailyZenQuote(lang);
  const backdropId = getZenBackdrop();
  const customImg = getCustomZenImage();
  const preset = ZEN_BACKDROPS.find((b) => b.id === backdropId) ?? ZEN_BACKDROPS[0]!;
  const bgStyle =
    backdropId === 'custom' && customImg
      ? `background-image: linear-gradient(rgba(8,14,14,0.44), rgba(8,14,14,0.62)), url('${customImg.replace(/'/g, '')}'); background-size: cover; background-position: center;`
      : preset.imageUrl
        ? `background-image: linear-gradient(rgba(8,14,14,0.38), rgba(8,14,14,0.62)), url('${preset.imageUrl}'); background-size: cover; background-position: center;`
        : `background: ${preset.cssBackground};`;

  const tasks = getZenQuickTasks();
  let skipRemaining = ZEN_SKIP_WAIT_SECONDS;

  container.innerHTML = `
    <div class="zen-stage" style="${bgStyle}">
      <div class="zen-top-row">
        <div class="zen-corner-group">
          <button type="button" class="zen-ghost-pill" id="zen-bg-toggle">
            ${iconSvg('palette', 14)} ${esc(backdropId === 'custom' ? 'Custom Photo' : preset.label)}
          </button>
          <button type="button" class="zen-ghost-pill" id="zen-open-sched">
            ${iconSvg('calendar', 14)} ${esc(ui.navSchedule)}
          </button>
        </div>

        <div class="zen-corner-group">
          <button type="button" class="zen-ghost-pill mono" id="zen-pomo-btn" title="Toggle 25-minute Focus Pomodoro">
            ${pomoRunning ? '● ' : '○ '}<span id="zen-pomo-time">${esc(formatPomo(pomoSecondsLeft))}</span> ${isBm ? 'Fokus' : 'Focus'}
          </button>
        </div>
      </div>

      ${
        bgPickerOpen
          ? `<div class="zen-bg-popover">
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; opacity:0.75; margin-bottom:6px;">
                ${isBm ? 'Pilih Latar Zen' : 'Zen Backdrop'}
              </div>
              <div style="display:flex; flex-direction:column; gap:4px;">
                ${ZEN_BACKDROPS.map(
                  (b) => `
                  <button type="button" class="zen-bg-opt ${backdropId === b.id ? 'active' : ''}" data-zen-bg="${escAttr(b.id)}">
                    <span>${esc(b.label)}</span>
                    <span style="opacity:0.65; font-size:11px;">${esc(b.location)}</span>
                  </button>
                `,
                ).join('')}
                <label class="zen-bg-opt" style="cursor:pointer;">
                  <span>+ ${isBm ? 'Muat Naik Gambar Sendiri' : 'Upload Custom Photo'}</span>
                  <input type="file" id="zen-bg-upload" accept="image/*" style="display:none;" />
                </label>
              </div>
            </div>`
          : ''
      }

      <div class="zen-center">
        <div class="zen-clock mono" id="zen-live-clock">${esc(formatClock())}</div>
        <h1 class="zen-greeting">${esc(greeting)}</h1>

        <div class="zen-quest-strip">
          <span>${isBm ? `Baki sasaran hari ini: ${callsLeft} panggilan` : `Today's Quest: ${callsLeft} calls left`}</span>
          <span>·</span>
          <span>${esc(metrics.totalAppts)}/${esc(settings.weeklyGoal)} ${esc(ui.apptsWeekLabel)}</span>
        </div>

        <form class="zen-goal-form" id="zen-goal-form">
          <label class="zen-goal-label" for="zen-goal-input">
            ${isBm ? 'Apakah fokus utama anda hari ini?' : lang === 'manglish' ? 'What is your #1 main goal today?' : 'What is your main goal for today?'}
          </label>
          <input
            class="zen-goal-input"
            id="zen-goal-input"
            value="${escAttr(mainGoal)}"
            placeholder="${escAttr(isBm ? 'Taip 1 matlamat utama dan tekan Enter...' : 'Type 1 main goal and press Enter...')}"
            autocomplete="off"
          />
        </form>

        <div class="zen-cta-stack">
          <button type="button" class="zen-primary-cta" id="zen-start-run">
            ${iconSvg('phone', 17)} ${isBm ? 'Mula Sesi Panggilan 25 Minit' : 'Start 25-Min Call Run'}
          </button>
          <button type="button" class="zen-skip-btn" id="zen-skip-btn" disabled>
            ${isBm ? `Ke Papan Pemuka Hari Ini (${skipRemaining}s)...` : `Skip to Today Dashboard (${skipRemaining}s)...`}
          </button>
        </div>
      </div>

      <div class="zen-bottom-row">
        <span class="zen-location">${esc(backdropId === 'custom' ? 'Custom Wallpaper' : preset.location)}</span>
        <span class="zen-quote">${esc(quote)}</span>
        <div style="position:relative;">
          <button type="button" class="zen-ghost-pill" id="zen-tasks-toggle">
            ${isBm ? 'Tugasan' : 'Tasks'} (${esc(tasks.filter((t) => !t.done).length)})
          </button>
          ${
            tasksPopoverOpen
              ? `<div class="zen-tasks-popover">
                  <div style="font-weight:700; font-size:13px; margin-bottom:8px;">${isBm ? 'Tugasan Hari Ini' : "Today's Tasks"}</div>
                  <div style="display:flex; flex-direction:column; gap:6px; max-height:180px; overflow-y:auto; margin-bottom:8px;">
                    ${
                      tasks.length === 0
                        ? `<div style="opacity:0.65; font-size:12px;">${isBm ? 'Tiada tugasan lagi.' : 'No tasks yet.'}</div>`
                        : tasks
                            .map(
                              (tk) => `
                              <label class="zen-task-item ${tk.done ? 'done' : ''}">
                                <input type="checkbox" data-zen-task-toggle="${escAttr(tk.id)}" ${tk.done ? 'checked' : ''} />
                                <span style="flex:1;">${esc(tk.text)}</span>
                                <button type="button" class="zen-task-del" data-zen-task-del="${escAttr(tk.id)}">x</button>
                              </label>
                            `,
                            )
                            .join('')
                    }
                  </div>
                  <form id="zen-task-add-form" style="display:flex; gap:6px;">
                    <input class="input" id="zen-task-input" placeholder="${escAttr(isBm ? '+ Tugasan baru...' : '+ New task...')}" style="padding:5px 8px; font-size:12px;" />
                    <button type="submit" class="btn btn-primary btn-xs">+</button>
                  </form>
                </div>`
              : ''
          }
        </div>
      </div>
    </div>
  `;

  zenClockTimer = setInterval(() => {
    const el = container.querySelector('#zen-live-clock');
    if (el) el.textContent = formatClock();
  }, 10_000);

  const skipBtn = container.querySelector<HTMLButtonElement>('#zen-skip-btn');
  zenSkipTimer = setInterval(() => {
    skipRemaining -= 1;
    if (!skipBtn) return;
    if (skipRemaining <= 0) {
      if (zenSkipTimer) { clearInterval(zenSkipTimer); zenSkipTimer = null; }
      skipBtn.disabled = false;
      skipBtn.classList.add('ready');
      skipBtn.textContent = isBm ? 'Ke Papan Pemuka Hari Ini ->' : 'Skip to Today Dashboard ->';
    } else {
      skipBtn.textContent = isBm
        ? `Ke Papan Pemuka Hari Ini (${skipRemaining}s)...`
        : `Skip to Today Dashboard (${skipRemaining}s)...`;
    }
  }, 1000);

  if (pomoRunning) {
    zenPomoTimer = setInterval(() => {
      pomoSecondsLeft = Math.max(0, pomoSecondsLeft - 1);
      const tEl = container.querySelector('#zen-pomo-time');
      if (tEl) tEl.textContent = formatPomo(pomoSecondsLeft);
      if (pomoSecondsLeft === 0) {
        pomoRunning = false;
        pomoSecondsLeft = 25 * 60;
        playSuccessChime();
        showToast(isBm ? 'Sesi Fokus 25 minit tamat! Rehat 5 minit.' : '25-min Focus Run complete! Take a 5-min breather.');
      }
    }, 1000);
  }

  container.querySelector('#zen-start-run')?.addEventListener('click', () => {
    pomoRunning = true;
    stopZenTimers();
    handlers.onStartCallRun();
  });

  skipBtn?.addEventListener('click', () => {
    if (skipBtn.disabled) return;
    stopZenTimers();
    handlers.onEnterDashboard();
  });

  container.querySelector('#zen-open-sched')?.addEventListener('click', () => {
    stopZenTimers();
    handlers.onOpenSchedule();
  });

  container.querySelector('#zen-pomo-btn')?.addEventListener('click', () => {
    pomoRunning = !pomoRunning;
    renderZenLaunchpad(container, leads, settings, handlers);
  });

  container.querySelector<HTMLFormElement>('#zen-goal-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = container.querySelector<HTMLInputElement>('#zen-goal-input')?.value ?? '';
    saveDailyMainGoal(val);
    showToast(isBm ? 'Fokus utama hari ini disimpan' : 'Daily main goal locked in');
  });
  container.querySelector<HTMLInputElement>('#zen-goal-input')?.addEventListener('blur', (e) => {
    saveDailyMainGoal((e.target as HTMLInputElement).value);
  });

  container.querySelector('#zen-bg-toggle')?.addEventListener('click', () => {
    bgPickerOpen = !bgPickerOpen;
    tasksPopoverOpen = false;
    renderZenLaunchpad(container, leads, settings, handlers);
  });
  container.querySelectorAll<HTMLButtonElement>('[data-zen-bg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.zenBg as ZenBackdropId | undefined;
      if (!id) return;
      saveZenBackdrop(id);
      bgPickerOpen = false;
      renderZenLaunchpad(container, leads, settings, handlers);
    });
  });
  container.querySelector<HTMLInputElement>('#zen-bg-upload')?.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        saveCustomZenImage(reader.result);
        bgPickerOpen = false;
        renderZenLaunchpad(container, leads, settings, handlers);
        showToast('Custom Zen wallpaper applied');
      }
    };
    reader.readAsDataURL(file);
  });

  container.querySelector('#zen-tasks-toggle')?.addEventListener('click', () => {
    tasksPopoverOpen = !tasksPopoverOpen;
    bgPickerOpen = false;
    renderZenLaunchpad(container, leads, settings, handlers);
  });
  container.querySelector<HTMLFormElement>('#zen-task-add-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const txt = container.querySelector<HTMLInputElement>('#zen-task-input')?.value.trim() ?? '';
    if (!txt) return;
    saveZenQuickTasks([...getZenQuickTasks(), { id: `zt-${Date.now()}`, text: txt, done: false }]);
    renderZenLaunchpad(container, leads, settings, handlers);
  });
  container.querySelectorAll<HTMLInputElement>('[data-zen-task-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.zenTaskToggle;
      const next = getZenQuickTasks().map((tk) => (tk.id === id ? { ...tk, done: !tk.done } : tk));
      saveZenQuickTasks(next);
      renderZenLaunchpad(container, leads, settings, handlers);
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-zen-task-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.zenTaskDel;
      saveZenQuickTasks(getZenQuickTasks().filter((tk) => tk.id !== id));
      renderZenLaunchpad(container, leads, settings, handlers);
    });
  });
}

import type { Calendar as EcCalendar } from '@event-calendar/core';
import { esc, escAttr } from '../html-utils';
import { triggerFileDownload } from '../services/exports';
import {
  buildCustomEventIcs,
  buildUnifiedCalendarItems,
  createScheduleEventRecord,
  SCHEDULE_KIND_META,
} from '../services/schedule';
import type { Lead, ScheduleEvent, ScheduleEventKind } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export type ScheduleViewType = 'timeGridWeek' | 'timeGridDay' | 'dayGridMonth' | 'listWeek';

export interface ScheduleHandlers {
  onSelectLead: (leadId: string) => void;
  onRescheduleLead: (leadId: string, isoStart: string) => Promise<void>;
  onSaveEvent: (evt: ScheduleEvent) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
}

let activeEc: EcCalendar | null = null;
let currentView: ScheduleViewType = 'timeGridWeek';

export function destroyScheduleCalendar(): void {
  if (activeEc) {
    const inst = activeEc;
    activeEc = null;
    void import('@event-calendar/core')
      .then((ec) => ec.destroyCalendar(inst))
      .catch(() => undefined);
  }
}

function toLocalDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toLocalTimeInput(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function renderSchedulePage(
  container: HTMLElement,
  leads: Lead[],
  customEvents: ScheduleEvent[],
  handlers: ScheduleHandlers,
): void {
  destroyScheduleCalendar();
  const items = buildUnifiedCalendarItems(leads, customEvents);

  container.innerHTML = `
    <div class="v4-canvas-inner schedule-page-wrap">
      <header class="schedule-top-bar">
        <div>
          <h1 class="serif-title" style="font-size:24px; margin:0;">Full Schedule &amp; Time-Blocking</h1>
          <div class="muted" style="font-size:12.5px; margin-top:2px;">
            Click any time slot to book a custom block, or drag events to reschedule. Lead appointments sync automatically.
          </div>
        </div>
        <div class="row-actions" style="flex-wrap:wrap;">
          <div class="mode-switch">
            <button type="button" class="mode-switch-btn ${currentView === 'timeGridWeek' ? 'active' : ''}" data-sched-view="timeGridWeek">Week</button>
            <button type="button" class="mode-switch-btn ${currentView === 'timeGridDay' ? 'active' : ''}" data-sched-view="timeGridDay">Day</button>
            <button type="button" class="mode-switch-btn ${currentView === 'dayGridMonth' ? 'active' : ''}" data-sched-view="dayGridMonth">Month</button>
            <button type="button" class="mode-switch-btn ${currentView === 'listWeek' ? 'active' : ''}" data-sched-view="listWeek">Agenda</button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="sched-new-event-btn">
            ${iconSvg('plus', 14)} Book Custom Block
          </button>
        </div>
      </header>

      <div class="schedule-legend-row">
        <span class="badge"><span class="dot" style="background:#059669;"></span>Lead Appt</span>
        <span class="badge"><span class="dot" style="background:#0284c7;"></span>Follow-Up</span>
        ${(Object.keys(SCHEDULE_KIND_META) as ScheduleEventKind[])
          .map(
            (k) => `
            <button type="button" class="badge" data-quick-preset="${escAttr(k)}" style="cursor:pointer;" title="Quick-add ${escAttr(SCHEDULE_KIND_META[k].label)}">
              <span class="dot" style="background:${escAttr(SCHEDULE_KIND_META[k].color)};"></span>+ ${esc(SCHEDULE_KIND_META[k].label)}
            </button>
          `,
          )
          .join('')}
      </div>

      <section class="panel schedule-grid-host">
        <div id="ec-calendar-mount" style="min-height:640px;">
          <div class="empty-state" style="padding:48px 16px;">
            <p class="muted">Loading interactive schedule...</p>
          </div>
        </div>
      </section>
    </div>
  `;

  const openEditor = (opts: {
    existing?: ScheduleEvent;
    defaultDate?: Date;
    defaultKind?: ScheduleEventKind;
    defaultTitle?: string;
  }) => {
    const backdrop = document.querySelector<HTMLElement>('#modal-backdrop');
    if (!backdrop) return;
    openScheduleEventModal(backdrop, opts, handlers);
  };

  container.querySelector('#sched-new-event-btn')?.addEventListener('click', () => {
    openEditor({ defaultDate: new Date() });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-quick-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.quickPreset as ScheduleEventKind | undefined;
      if (!kind) return;
      const start = new Date();
      start.setMinutes(0, 0, 0);
      start.setHours(start.getHours() + 1);
      openEditor({
        defaultDate: start,
        defaultKind: kind,
        defaultTitle: SCHEDULE_KIND_META[kind].label,
      });
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-sched-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextView = btn.dataset.schedView as ScheduleViewType | undefined;
      if (!nextView) return;
      currentView = nextView;
      container.querySelectorAll<HTMLButtonElement>('[data-sched-view]').forEach((b) => {
        b.classList.toggle('active', b.dataset.schedView === currentView);
      });
      activeEc?.setOption('view', currentView);
    });
  });

  const mountEl = container.querySelector<HTMLElement>('#ec-calendar-mount');
  if (!mountEl) return;

  void (async () => {
    const [{ createCalendar, TimeGrid, DayGrid, List, Interaction }] = await Promise.all([
      import('@event-calendar/core'),
      import('@event-calendar/core/index.css'),
    ]);
    if (!document.body.contains(mountEl)) return;
    mountEl.innerHTML = '';

    const ecEvents = items.map((item) => ({
      id: item.id,
      title: item.title,
      start: item.start,
      end: item.end,
      backgroundColor: item.color,
      extendedProps: {
        source: item.source,
        leadId: item.leadId,
        customEventId: item.customEventId,
      },
    }));

    activeEc = createCalendar(mountEl, [TimeGrid, DayGrid, List, Interaction], {
      view: currentView,
      firstDay: 1,
      slotMinTime: '07:00:00',
      slotMaxTime: '22:00:00',
      scrollTime: '08:30:00',
      nowIndicator: true,
      editable: true,
      selectable: true,
      height: '660px',
      headerToolbar: {
        start: 'prev,next today',
        center: 'title',
        end: '',
      },
      events: ecEvents,
      dateClick: (info) => {
        openEditor({ defaultDate: info.date });
      },
      select: (info) => {
        openEditor({ defaultDate: info.start });
      },
      eventClick: (info) => {
        const props = info.event.extendedProps as {
          source?: 'lead' | 'custom';
          leadId?: string;
          customEventId?: string;
        };
        if (props.source === 'lead' && props.leadId) {
          handlers.onSelectLead(props.leadId);
          return;
        }
        if (props.source === 'custom' && props.customEventId) {
          const found = customEvents.find((e) => e.id === props.customEventId);
          if (found) openEditor({ existing: found });
        }
      },
      eventDrop: async (info) => {
        const props = info.event.extendedProps as {
          source?: 'lead' | 'custom';
          leadId?: string;
          customEventId?: string;
        };
        if (props.source === 'lead' && props.leadId) {
          await handlers.onRescheduleLead(props.leadId, info.event.start.toISOString());
          return;
        }
        if (props.source === 'custom' && props.customEventId) {
          const found = customEvents.find((e) => e.id === props.customEventId);
          if (found) {
            await handlers.onSaveEvent({
              ...found,
              start: info.event.start.toISOString(),
              end: info.event.end.toISOString(),
            });
          }
        }
      },
      eventResize: async (info) => {
        const props = info.event.extendedProps as {
          source?: 'lead' | 'custom';
          customEventId?: string;
        };
        if (props.source === 'custom' && props.customEventId) {
          const found = customEvents.find((e) => e.id === props.customEventId);
          if (found) {
            await handlers.onSaveEvent({
              ...found,
              start: info.event.start.toISOString(),
              end: info.event.end.toISOString(),
            });
          }
        }
      },
    });
  })();
}

function openScheduleEventModal(
  backdrop: HTMLElement,
  opts: {
    existing?: ScheduleEvent;
    defaultDate?: Date;
    defaultKind?: ScheduleEventKind;
    defaultTitle?: string;
  },
  handlers: ScheduleHandlers,
): void {
  const existing = opts.existing;
  const startDt = existing ? new Date(existing.start) : (opts.defaultDate ?? new Date());
  const endDt = existing ? new Date(existing.end) : new Date(startDt.getTime() + 60 * 60_000);
  const kind: ScheduleEventKind = existing?.kind ?? opts.defaultKind ?? 'call_block';
  const titleVal = existing?.title ?? opts.defaultTitle ?? '';

  backdrop.innerHTML = `
    <div class="modal-card" style="max-width:480px;">
      <div class="panel-head">
        <h2 class="panel-title">${existing ? 'Edit Schedule Block' : 'Book Custom Schedule Block'}</h2>
        <button type="button" class="btn btn-secondary btn-icon" id="sched-modal-close" aria-label="Close">${iconSvg('close', 16)}</button>
      </div>
      <form class="panel-body" id="sched-event-form" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-field">
          <label class="field-label" for="se-title">Title *</label>
          <input class="input" id="se-title" required value="${escAttr(titleVal)}" placeholder="e.g. Morning Cold-Call Power Hour, Agency Meeting, Gym..." />
        </div>

        <div class="form-field">
          <label class="field-label" for="se-kind">Block Type</label>
          <select class="select" id="se-kind">
            ${(Object.keys(SCHEDULE_KIND_META) as ScheduleEventKind[])
              .map(
                (k) =>
                  `<option value="${escAttr(k)}" ${kind === k ? 'selected' : ''}>${esc(SCHEDULE_KIND_META[k].label)}</option>`,
              )
              .join('')}
          </select>
        </div>

        <div style="display:grid; grid-template-columns:1.2fr 1fr 1fr; gap:8px;">
          <div class="form-field">
            <label class="field-label" for="se-date">Date</label>
            <input type="date" class="input" id="se-date" required value="${escAttr(toLocalDateInput(startDt))}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="se-start">Start</label>
            <input type="time" class="input" id="se-start" required value="${escAttr(toLocalTimeInput(startDt))}" />
          </div>
          <div class="form-field">
            <label class="field-label" for="se-end">End</label>
            <input type="time" class="input" id="se-end" required value="${escAttr(toLocalTimeInput(endDt))}" />
          </div>
        </div>

        <div class="form-field">
          <label class="field-label" for="se-notes">Notes (Optional)</label>
          <textarea class="textarea" id="se-notes" style="min-height:64px;" placeholder="Location, Zoom link, or reminder notes...">${esc(existing?.notes ?? '')}</textarea>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding-top:8px; border-top:1px solid var(--border); flex-wrap:wrap;">
          <div class="row-actions">
            ${
              existing
                ? `<button type="button" class="btn btn-danger btn-xs" id="se-delete">${iconSvg('trash', 13)} Delete</button>
                   <button type="button" class="btn btn-secondary btn-xs" id="se-ics">${iconSvg('calendar', 13)} .ics</button>`
                : ''
            }
          </div>
          <div class="row-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="se-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Changes' : 'Save Block'}</button>
          </div>
        </div>
      </form>
    </div>
  `;
  backdrop.classList.add('open');

  const close = () => {
    backdrop.classList.remove('open');
    backdrop.innerHTML = '';
  };

  backdrop.querySelector('#sched-modal-close')?.addEventListener('click', close);
  backdrop.querySelector('#se-cancel')?.addEventListener('click', close);
  backdrop.querySelector('#se-ics')?.addEventListener('click', () => {
    if (!existing) return;
    triggerFileDownload(buildCustomEventIcs(existing), 'daybook-event.ics', 'text/calendar;charset=utf-8');
    showToast('Event (.ics) downloaded');
  });
  backdrop.querySelector('#se-delete')?.addEventListener('click', async () => {
    if (!existing) return;
    await handlers.onDeleteEvent(existing.id);
    close();
  });

  backdrop.querySelector<HTMLFormElement>('#sched-event-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = backdrop.querySelector<HTMLInputElement>('#se-title')?.value.trim() ?? '';
    const selKind = (backdrop.querySelector<HTMLSelectElement>('#se-kind')?.value ?? 'personal') as ScheduleEventKind;
    const dateVal = backdrop.querySelector<HTMLInputElement>('#se-date')?.value ?? toLocalDateInput(new Date());
    const startVal = backdrop.querySelector<HTMLInputElement>('#se-start')?.value ?? '09:00';
    const endVal = backdrop.querySelector<HTMLInputElement>('#se-end')?.value ?? '10:00';
    const notes = backdrop.querySelector<HTMLTextAreaElement>('#se-notes')?.value.trim() ?? '';
    if (!title) return;

    const startIso = new Date(`${dateVal}T${startVal}:00`).toISOString();
    let endDate = new Date(`${dateVal}T${endVal}:00`);
    if (endDate <= new Date(startIso)) {
      endDate = new Date(new Date(startIso).getTime() + 45 * 60_000);
    }

    const record = createScheduleEventRecord({
      id: existing?.id,
      title,
      kind: selKind,
      start: startIso,
      end: endDate.toISOString(),
      notes,
    });
    await handlers.onSaveEvent(record);
    close();
  });
}

import { STAGE_MAP } from '../data';
import { esc, escAttr } from '../html-utils';
import { generateCalendarIcs, triggerFileDownload } from '../services/exports';
import { SCHEDULE_KIND_META } from '../services/schedule';
import type { AdvisorSettings, Lead, ScheduleEvent } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export interface CalendarHandlers {
  onSelectLead: (leadId: string) => void;
  onScheduleLead: (leadId: string, isoDate: string, markAppt: boolean) => Promise<void>;
  onOpenFullSchedule?: () => void;
}

let viewYear = new Date().getFullYear();
let viewMonth = new Date().getMonth();
let selectedDayKey = toDayKey(new Date());

export function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function groupLeadsByCalendarDay(leads: Lead[]): Map<string, Lead[]> {
  const map = new Map<string, Lead[]>();
  for (const lead of leads) {
    if (lead.stage === 'dead') continue;
    const raw = lead.nextFollowUpAt || (lead.stage === 'appt' ? lead.lastContact || lead.createdAt : null);
    if (!raw) continue;
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = toDayKey(parsed);
    const list = map.get(key) ?? [];
    list.push(lead);
    map.set(key, list);
  }
  return map;
}

export function buildCalendarMonthCells(
  year: number,
  month: number,
  byDay: Map<string, Lead[]>,
): Array<{ key: string; dayNum: number; inMonth: boolean; items: Lead[] }> {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);
  const cells: Array<{ key: string; dayNum: number; inMonth: boolean; items: Lead[] }> = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    const key = toDayKey(d);
    cells.push({
      key,
      dayNum: d.getDate(),
      inMonth: d.getMonth() === month,
      items: byDay.get(key) ?? [],
    });
  }
  return cells;
}

/** Compact live calendar embedded directly on the Today dashboard */
export function renderEmbeddedCalendarWidget(
  container: HTMLElement,
  leads: Lead[],
  _settings: AdvisorSettings,
  handlers: CalendarHandlers,
  customEvents: ScheduleEvent[] = [],
): void {
  const byDay = groupLeadsByCalendarDay(leads);
  const customByDay = new Map<string, ScheduleEvent[]>();
  for (const ev of customEvents) {
    const dt = new Date(ev.start);
    if (Number.isNaN(dt.getTime())) continue;
    const key = toDayKey(dt);
    const list = customByDay.get(key) ?? [];
    list.push(ev);
    customByDay.set(key, list);
  }
  const todayKey = toDayKey(new Date());
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const monthLabel = firstOfMonth.toLocaleDateString('en-MY', { month: 'short', year: 'numeric' });
  const cells = buildCalendarMonthCells(viewYear, viewMonth, byDay);

  const dayLeads = byDay.get(selectedDayKey) ?? [];
  const dayCustom = customByDay.get(selectedDayKey) ?? [];
  const totalOnDay = dayLeads.length + dayCustom.length;
  const activeLeads = leads.filter((l) => l.stage !== 'dead').slice(0, 50);

  container.innerHTML = `
    <section class="rhythm-card" style="gap:12px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <div>
          <div class="dossier-kicker" style="color:var(--text-muted);">Live Schedule</div>
          <div class="serif-title" style="font-size:18px; margin-top:1px;">${esc(monthLabel)}</div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-secondary btn-xs" id="ecal-prev">&lt;</button>
          <button type="button" class="btn btn-secondary btn-xs" id="ecal-today">Today</button>
          <button type="button" class="btn btn-secondary btn-xs" id="ecal-next">&gt;</button>
          ${handlers.onOpenFullSchedule ? `<button type="button" class="btn btn-primary btn-xs" id="ecal-open-full">Full Screen -></button>` : ''}
        </div>
      </div>

      <div class="dash-cal-grid">
        ${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((w) => `<div class="dash-cal-wd">${w}</div>`).join('')}
        ${cells
          .map(
            (c) => {
              const cCustom = customByDay.get(c.key) ?? [];
              return `
            <button
              type="button"
              class="dash-cal-cell ${c.inMonth ? '' : 'other'} ${c.key === todayKey ? 'today' : ''} ${c.key === selectedDayKey ? 'selected' : ''}"
              data-ecal-day="${escAttr(c.key)}"
            >
              <span class="mono" style="font-size:11px; font-weight:700;">${esc(c.dayNum)}</span>
              <span class="dash-cal-dots">
                ${c.items
                  .slice(0, 3)
                  .map((l) => `<span class="dash-cal-dot ${l.stage === 'appt' ? 'appt' : ''}" title="${escAttr(l.businessName)}"></span>`)
                  .join('')}
                ${cCustom
                  .slice(0, 2)
                  .map((ev) => `<span class="dash-cal-dot" style="background:${escAttr(SCHEDULE_KIND_META[ev.kind].color)};" title="${escAttr(ev.title)}"></span>`)
                  .join('')}
              </span>
            </button>
          `;
            },
          )
          .join('')}
      </div>

      <div style="border-top:1px solid var(--border); padding-top:10px; display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong class="mono" style="font-size:12px;">${esc(selectedDayKey)} (${esc(totalOnDay)} scheduled)</strong>
        </div>
        ${
          totalOnDay === 0
            ? `<div class="muted" style="font-size:12.5px;">Open slot - book a lead below or open Full Screen to block personal time.</div>`
            : `${dayCustom
                .slice(0, 3)
                .map((ev) => {
                  const meta = SCHEDULE_KIND_META[ev.kind];
                  const tStr = new Date(ev.start).toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' });
                  return `
                    <div class="attn-row" style="padding:7px 10px; border:1px solid var(--border); border-left:3px solid ${escAttr(meta.color)}; border-radius:var(--radius-sm);">
                      <div style="min-width:0;">
                        <div style="font-weight:700; font-size:13px;">${esc(ev.title)}</div>
                        <div class="muted" style="font-size:11.5px;">${esc(tStr)} · ${esc(meta.label)}</div>
                      </div>
                    </div>
                  `;
                })
                .join('')}${dayLeads
                .slice(0, 3)
                .map((l) => {
                  const st = STAGE_MAP[l.stage];
                  return `
                    <div class="attn-row" data-ecal-lead="${escAttr(l.id)}" style="padding:7px 10px; border:1px solid var(--border); border-radius:var(--radius-sm);">
                      <div style="min-width:0;">
                        <div style="font-weight:700; font-size:13px;">${esc(l.businessName)}</div>
                        <div class="muted" style="font-size:11.5px;">${esc(st.shortLabel)} · ${esc(l.area || 'Malaysia')}</div>
                      </div>
                      <button type="button" class="btn btn-secondary btn-xs" data-ecal-ics="${escAttr(l.id)}" title="Download .ics invite">${iconSvg('calendar', 12)}</button>
                    </div>
                  `;
                })
                .join('')}`
        }
        ${
          activeLeads.length > 0
            ? `<form id="ecal-book-form" style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-top:2px;">
                <select class="select" id="ecal-lead-sel" style="flex:1; min-width:150px; padding:6px 8px; font-size:12.5px;">
                  ${activeLeads.map((l) => `<option value="${escAttr(l.id)}">${esc(l.businessName)}</option>`).join('')}
                </select>
                <button type="submit" class="btn btn-primary btn-xs">${iconSvg('plus', 12)} Book</button>
              </form>`
            : ''
        }
      </div>
    </section>
  `;

  container.querySelector('#ecal-prev')?.addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderEmbeddedCalendarWidget(container, leads, _settings, handlers, customEvents);
  });
  container.querySelector('#ecal-next')?.addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderEmbeddedCalendarWidget(container, leads, _settings, handlers, customEvents);
  });
  container.querySelector('#ecal-today')?.addEventListener('click', () => {
    const now = new Date();
    viewYear = now.getFullYear();
    viewMonth = now.getMonth();
    selectedDayKey = toDayKey(now);
    renderEmbeddedCalendarWidget(container, leads, _settings, handlers, customEvents);
  });
  container.querySelector('#ecal-open-full')?.addEventListener('click', () => {
    handlers.onOpenFullSchedule?.();
  });

  container.querySelectorAll<HTMLButtonElement>('[data-ecal-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.ecalDay) {
        selectedDayKey = btn.dataset.ecalDay;
        renderEmbeddedCalendarWidget(container, leads, _settings, handlers, customEvents);
      }
    });
  });

  container.querySelectorAll<HTMLElement>('[data-ecal-lead]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-ecal-ics]')) return;
      const id = el.dataset.ecalLead;
      if (id) handlers.onSelectLead(id);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-ecal-ics]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const lead = leads.find((l) => l.id === btn.dataset.ecalIcs);
      if (!lead) return;
      const dt = lead.nextFollowUpAt ? new Date(lead.nextFollowUpAt) : new Date(`${selectedDayKey}T10:00:00`);
      const ics = generateCalendarIcs(lead, dt);
      triggerFileDownload(`${lead.businessName.replace(/[^a-z0-9]+/gi, '_')}.ics`, ics, 'text/calendar;charset=utf-8');
      showToast('Calendar invite (.ics) downloaded');
    });
  });

  container.querySelector<HTMLFormElement>('#ecal-book-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const leadId = container.querySelector<HTMLSelectElement>('#ecal-lead-sel')?.value;
    if (!leadId) return;
    await handlers.onScheduleLead(leadId, new Date(`${selectedDayKey}T10:00:00`).toISOString(), true);
  });
}

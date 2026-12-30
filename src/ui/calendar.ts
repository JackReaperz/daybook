import { STAGE_MAP } from '../data';
import { esc, escAttr } from '../html-utils';
import { generateCalendarIcs, triggerFileDownload } from '../services/exports';
import { formatTodayMalaysianDate } from '../services/theme';
import type { AdvisorSettings, Lead } from '../types';
import { iconSvg } from './icons';
import { showToast } from './toast';

export interface CalendarHandlers {
  onSelectLead: (leadId: string) => void;
  onScheduleLead: (leadId: string, isoDate: string, markAppt: boolean) => Promise<void>;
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

export function renderCalendarPage(
  container: HTMLElement,
  leads: Lead[],
  settings: AdvisorSettings,
  handlers: CalendarHandlers,
): void {
  const byDay = groupLeadsByCalendarDay(leads);
  const todayKey = toDayKey(new Date());
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
  const gridStart = new Date(viewYear, viewMonth, 1 - startOffset);
  const monthLabel = firstOfMonth.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' });

  const cells: Array<{ key: string; dayNum: number; inMonth: boolean; items: Lead[] }> = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    const key = toDayKey(d);
    cells.push({
      key,
      dayNum: d.getDate(),
      inMonth: d.getMonth() === viewMonth,
      items: byDay.get(key) ?? [],
    });
  }

  const dayLeads = byDay.get(selectedDayKey) ?? [];
  const activeLeads = leads.filter((l) => l.stage !== 'dead').slice(0, 60);
  const upcomingAppts = leads
    .filter((l) => l.stage === 'appt' || Boolean(l.nextFollowUpAt))
    .sort((a, b) => Date.parse(a.nextFollowUpAt || a.createdAt) - Date.parse(b.nextFollowUpAt || b.createdAt))
    .slice(0, 8);

  container.innerHTML = `
    <div class="v4-canvas-inner">
      <header class="studio-header">
        <div>
          <h1 class="serif-title" style="font-size:26px;">Appointments &amp; Follow-Up Calendar</h1>
          <p class="muted" style="font-size:13.5px; margin-top:2px;">Today is ${esc(formatTodayMalaysianDate())}. Click any date to view or book a follow-up.</p>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-secondary btn-xs" id="cal-prev">&lt; Prev</button>
          <button type="button" class="btn btn-secondary btn-xs" id="cal-today">Today</button>
          <button type="button" class="btn btn-secondary btn-xs" id="cal-next">Next &gt;</button>
          <strong class="mono" style="margin-left:8px; font-size:14px;">${esc(monthLabel)}</strong>
        </div>
      </header>

      <div class="cal-layout">
        <section class="panel" style="overflow:hidden;">
          <div class="cal-grid">
            ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
              .map((wd) => `<div class="cal-weekday">${wd}</div>`)
              .join('')}
            ${cells
              .map(
                (cell) => `
                <button
                  type="button"
                  class="cal-cell ${cell.inMonth ? '' : 'other-month'} ${cell.key === todayKey ? 'today' : ''} ${cell.key === selectedDayKey ? 'selected' : ''}"
                  data-cal-day="${escAttr(cell.key)}"
                >
                  <span class="cal-day-num">${esc(cell.dayNum)}</span>
                  ${cell.items
                    .slice(0, 3)
                    .map(
                      (l) => `
                      <span class="cal-event-pill ${l.stage === 'appt' ? 'appt' : ''}">
                        ${esc(l.businessName)}
                      </span>
                    `,
                    )
                    .join('')}
                  ${cell.items.length > 3 ? `<span class="muted" style="font-size:10.5px;">+${esc(cell.items.length - 3)} more</span>` : ''}
                </button>
              `,
              )
              .join('')}
          </div>
        </section>

        <div style="display:flex; flex-direction:column; gap:14px;">
          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title mono">${esc(selectedDayKey)} (${esc(dayLeads.length)})</h2>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
              ${
                dayLeads.length === 0
                  ? `<p class="muted" style="font-size:13px;">No follow-ups or appointments on this date yet.</p>`
                  : dayLeads
                      .map((l) => {
                        const st = STAGE_MAP[l.stage];
                        return `
                          <div class="osm-card" style="cursor:pointer;" data-cal-lead="${escAttr(l.id)}">
                            <div style="display:flex; justify-content:space-between; gap:8px; align-items:center;">
                              <strong style="font-size:13.5px;">${esc(l.businessName)}</strong>
                              <span class="badge">${esc(st.shortLabel)}</span>
                            </div>
                            <div class="muted" style="font-size:12px; margin-top:3px;">${esc(l.area || 'Malaysia')} ${l.phone ? `· ${esc(l.phone)}` : ''}</div>
                            <div class="row-actions" style="margin-top:8px;">
                              <button type="button" class="btn btn-secondary btn-xs" data-cal-ics="${escAttr(l.id)}">${iconSvg('calendar', 12)} Export .ics</button>
                            </div>
                          </div>
                        `;
                      })
                      .join('')
              }

              ${
                activeLeads.length > 0
                  ? `<form id="cal-book-form" style="border-top:1px solid var(--border); padding-top:10px; display:flex; flex-direction:column; gap:8px;">
                      <div style="font-weight:700; font-size:12.5px;">Schedule on ${esc(selectedDayKey)}</div>
                      <select class="select" id="cal-lead-select">
                        ${activeLeads.map((l) => `<option value="${escAttr(l.id)}">${esc(l.businessName)} (${esc(l.area || 'MY')})</option>`).join('')}
                      </select>
                      <label style="display:flex; align-items:center; gap:6px; font-size:12.5px; cursor:pointer;">
                        <input type="checkbox" id="cal-mark-appt" checked />
                        <span>Mark stage as Appointed</span>
                      </label>
                      <button type="submit" class="btn btn-primary btn-xs">${iconSvg('plus', 13)} Book on Date</button>
                    </form>`
                  : ''
              }
            </div>
          </section>

          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">All Scheduled (${esc(upcomingAppts.length)})</h2></div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:6px;">
              ${
                upcomingAppts.length === 0
                  ? `<p class="muted" style="font-size:12.5px;">Schedule a follow-up from any lead or above.</p>`
                  : upcomingAppts
                      .map(
                        (l) => `
                        <button type="button" class="dossier-peek-item" data-cal-lead="${escAttr(l.id)}" style="padding:8px 10px;">
                          <div style="font-weight:700; font-size:13px;">${esc(l.businessName)}</div>
                          <div class="muted mono" style="font-size:11px;">
                            ${esc(l.nextFollowUpAt ? toDayKey(new Date(l.nextFollowUpAt)) : 'Appointed')} · ${esc(STAGE_MAP[l.stage].shortLabel)}
                          </div>
                        </button>
                      `,
                      )
                      .join('')
              }
            </div>
          </section>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#cal-prev')?.addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderCalendarPage(container, leads, settings, handlers);
  });
  container.querySelector('#cal-next')?.addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderCalendarPage(container, leads, settings, handlers);
  });
  container.querySelector('#cal-today')?.addEventListener('click', () => {
    const now = new Date();
    viewYear = now.getFullYear();
    viewMonth = now.getMonth();
    selectedDayKey = toDayKey(now);
    renderCalendarPage(container, leads, settings, handlers);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-cal-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.calDay) {
        selectedDayKey = btn.dataset.calDay;
        renderCalendarPage(container, leads, settings, handlers);
      }
    });
  });

  container.querySelectorAll<HTMLElement>('[data-cal-lead]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-cal-ics]')) return;
      const id = el.dataset.calLead;
      if (id) handlers.onSelectLead(id);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-cal-ics]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const lead = leads.find((l) => l.id === btn.dataset.calIcs);
      if (!lead) return;
      const dt = lead.nextFollowUpAt ? new Date(lead.nextFollowUpAt) : new Date(`${selectedDayKey}T10:00:00`);
      const ics = generateCalendarIcs(lead, dt);
      triggerFileDownload(`${lead.businessName.replace(/[^a-z0-9]+/gi, '_')}.ics`, ics, 'text/calendar;charset=utf-8');
      showToast('Calendar invite (.ics) downloaded');
    });
  });

  container.querySelector<HTMLFormElement>('#cal-book-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const leadId = container.querySelector<HTMLSelectElement>('#cal-lead-select')?.value;
    const markAppt = Boolean(container.querySelector<HTMLInputElement>('#cal-mark-appt')?.checked);
    if (!leadId) return;
    const iso = new Date(`${selectedDayKey}T10:00:00`).toISOString();
    await handlers.onScheduleLead(leadId, iso, markAppt);
  });
}

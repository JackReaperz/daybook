import { db, type LeadMachineDB } from '../db';
import type { Lead, ScheduleEvent, ScheduleEventKind } from '../types';

export interface ScheduleKindMeta {
  kind: ScheduleEventKind;
  label: string;
  color: string;
}

export const SCHEDULE_KIND_META: Record<ScheduleEventKind, ScheduleKindMeta> = {
  call_block: { kind: 'call_block', label: 'Call Block / Power Hour', color: '#0f766e' },
  agency: { kind: 'agency', label: 'Agency / Training', color: '#6366f1' },
  meeting: { kind: 'meeting', label: 'Client / Custom Meeting', color: '#d97706' },
  personal: { kind: 'personal', label: 'Personal / Busy', color: '#64748b' },
};

export interface UnifiedCalendarItem {
  id: string;
  source: 'lead' | 'custom';
  title: string;
  start: Date;
  end: Date;
  color: string;
  kindLabel: string;
  leadId?: string;
  customEventId?: string;
  notes?: string;
}

export function createScheduleEventRecord(input: {
  id?: string;
  title: string;
  kind: ScheduleEventKind;
  start: string;
  end: string;
  notes?: string;
  leadId?: string;
}): ScheduleEvent {
  return {
    id:
      input.id ||
      (crypto.randomUUID
        ? `evt-${crypto.randomUUID()}`
        : `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    title: input.title.trim(),
    kind: input.kind,
    start: input.start,
    end: input.end,
    notes: (input.notes ?? '').trim(),
    ...(input.leadId ? { leadId: input.leadId } : {}),
    createdAt: new Date().toISOString(),
  };
}

export async function listScheduleEvents(
  database: LeadMachineDB = db,
): Promise<ScheduleEvent[]> {
  return database.events.orderBy('start').toArray().catch(() => []);
}

export async function saveScheduleEvent(
  evt: ScheduleEvent,
  database: LeadMachineDB = db,
): Promise<ScheduleEvent> {
  await database.events.put(evt);
  return evt;
}

export async function deleteScheduleEvent(
  id: string,
  database: LeadMachineDB = db,
): Promise<void> {
  await database.events.delete(id);
}

export function buildUnifiedCalendarItems(
  leads: Lead[],
  customEvents: ScheduleEvent[],
): UnifiedCalendarItem[] {
  const items: UnifiedCalendarItem[] = [];

  for (const lead of leads) {
    if (lead.stage === 'dead') continue;
    const raw =
      lead.nextFollowUpAt ||
      (lead.stage === 'appt' ? lead.lastContact || lead.createdAt : null);
    if (!raw) continue;
    const start = new Date(raw);
    if (Number.isNaN(start.getTime())) continue;
    // If timestamp is midnight, default visual block to 10:00am so it sits cleanly on the time grid
    if (start.getHours() === 0 && start.getMinutes() === 0) {
      start.setHours(10, 0, 0, 0);
    }
    const durationMin = lead.stage === 'appt' ? 60 : 30;
    const end = new Date(start.getTime() + durationMin * 60_000);
    items.push({
      id: `lead:${lead.id}`,
      source: 'lead',
      title: `${lead.stage === 'appt' ? '[Appt] ' : '[FU] '}${lead.businessName}`,
      start,
      end,
      color: lead.stage === 'appt' ? '#059669' : '#0284c7',
      kindLabel: lead.stage === 'appt' ? 'Lead Appointment' : 'Lead Follow-Up',
      leadId: lead.id,
      notes: lead.notes,
    });
  }

  for (const evt of customEvents) {
    const start = new Date(evt.start);
    const end = new Date(evt.end);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
    const meta = SCHEDULE_KIND_META[evt.kind] ?? SCHEDULE_KIND_META.personal;
    items.push({
      id: `custom:${evt.id}`,
      source: 'custom',
      title: evt.title,
      start,
      end: end > start ? end : new Date(start.getTime() + 45 * 60_000),
      color: meta.color,
      kindLabel: meta.label,
      customEventId: evt.id,
      leadId: evt.leadId,
      notes: evt.notes,
    });
  }

  return items.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function buildCustomEventIcs(evt: ScheduleEvent): string {
  const fmt = (iso: string) =>
    new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const escIcs = (s: string) =>
    s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Daybook//Schedule//EN',
    'BEGIN:VEVENT',
    `UID:${evt.id}@daybook.local`,
    `DTSTAMP:${fmt(new Date().toISOString())}`,
    `DTSTART:${fmt(evt.start)}`,
    `DTEND:${fmt(evt.end)}`,
    `SUMMARY:${escIcs(evt.title)}`,
    `DESCRIPTION:${escIcs(evt.notes || SCHEDULE_KIND_META[evt.kind].label)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

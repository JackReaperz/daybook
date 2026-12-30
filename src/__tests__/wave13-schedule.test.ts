import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { BackupBundleSchema, ScheduleEventSchema } from '../schemas';
import { createLeadRecord } from '../services/leads';
import {
  buildCustomEventIcs,
  buildUnifiedCalendarItems,
  createScheduleEventRecord,
  SCHEDULE_KIND_META,
} from '../services/schedule';

describe('Wave 13 v6.3 Full-Screen Schedule & Custom Time Blocks', () => {
  it('merges lead appointments and custom personal/agency blocks in chronological order', () => {
    const lead = createLeadRecord({
      businessName: 'Klinik Sejahtera',
      category: 'clinic',
      stage: 'appt',
    });
    lead.nextFollowUpAt = '2026-12-31T14:00:00.000Z';

    const custom = createScheduleEventRecord({
      title: 'Morning Cold-Call Power Hour',
      kind: 'call_block',
      start: '2026-12-31T09:00:00.000Z',
      end: '2026-12-31T10:30:00.000Z',
      notes: '10 calls minimum',
    });

    const unified = buildUnifiedCalendarItems([lead], [custom]);
    expect(unified).toHaveLength(2);
    expect(unified[0]?.source).toBe('custom');
    expect(unified[0]?.color).toBe(SCHEDULE_KIND_META.call_block.color);
    expect(unified[1]?.source).toBe('lead');
    expect(unified[1]?.title).toContain('[Appt] Klinik Sejahtera');
  });

  it('validates custom schedule events in BackupBundleSchema and exports valid .ics', () => {
    const evt = createScheduleEventRecord({
      title: 'Agency Weekly Training',
      kind: 'agency',
      start: '2026-12-31T02:00:00.000Z',
      end: '2026-12-31T03:30:00.000Z',
    });

    const parsedEvt = v.parse(ScheduleEventSchema, evt);
    expect(parsedEvt.kind).toBe('agency');

    const bundle = v.parse(BackupBundleSchema, {
      version: 3,
      exportedAt: new Date().toISOString(),
      leads: [],
      templates: [],
      events: [evt],
    });
    expect(bundle.events).toHaveLength(1);

    const ics = buildCustomEventIcs(evt);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:Agency Weekly Training');
    expect(ics).toContain('END:VCALENDAR');
  });
});

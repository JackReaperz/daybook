import * as v from 'valibot';

export const LeadStageSchema = v.picklist([
  'cold',
  'gate',
  'pic',
  'info',
  'follow',
  'appt',
  'dead',
]);

export const CategoryKeySchema = v.picklist([
  'clinic',
  'dental',
  'lawfirm',
  'accounting',
  'pharmacy',
  'optical',
  'property',
  'nursery',
  'vet',
  'gym',
  'salon',
  'workshop',
  'restaurant',
  'retail',
  'other',
]);

export const LeadSourceSchema = v.picklist([
  'osm',
  'csv',
  'smart-paste',
  'manual',
  'import',
]);

export const CallOutcomeSchema = v.picklist([
  'no_answer',
  'gatekeeper',
  'pic_spoke',
  'wa_sent',
  'booked',
  'not_interested',
]);

export const CallLogEntrySchema = v.object({
  at: v.pipe(v.string(), v.minLength(1)),
  outcome: CallOutcomeSchema,
  note: v.optional(v.string()),
});

export const LeadSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  businessName: v.pipe(v.string(), v.trim(), v.minLength(1)),
  picName: v.optional(v.string(), ''),
  phone: v.optional(v.string(), ''),
  phoneNormalized: v.optional(v.string(), ''),
  email: v.optional(v.string(), ''),
  address: v.optional(v.string(), ''),
  area: v.optional(v.string(), ''),
  lat: v.optional(v.nullable(v.number()), null),
  lng: v.optional(v.nullable(v.number()), null),
  category: v.optional(CategoryKeySchema, 'other'),
  stage: v.optional(LeadStageSchema, 'cold'),
  notes: v.optional(v.string(), ''),
  mapsUrl: v.optional(v.string(), ''),
  website: v.optional(v.string(), ''),
  source: v.optional(LeadSourceSchema, 'manual'),
  lastContact: v.optional(v.nullable(v.string()), null),
  nextFollowUpAt: v.optional(v.nullable(v.string()), null),
  callCount: v.optional(v.number(), 0),
  callLog: v.optional(v.array(CallLogEntrySchema), []),
  usedPrepQuestions: v.optional(v.array(v.number()), []),
  doNotCall: v.optional(v.boolean(), false),
  createdAt: v.pipe(v.string(), v.minLength(1)),
  dedupeKey: v.optional(v.string(), ''),
});

export const AdvisorSettingsSchema = v.object({
  id: v.literal('advisor'),
  advisorName: v.optional(v.string(), ''),
  advisorPhone: v.optional(v.string(), ''),
  agencyName: v.optional(v.string(), 'Great Eastern Takaful'),
  weeklyGoal: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100)), 5),
  dailyCallGoal: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(200)), 10),
  lastBackupAt: v.optional(v.nullable(v.string()), null),
  theme: v.optional(v.picklist(['light', 'dark']), 'light'),
});

export const ScriptTemplateSchema = v.object({
  key: v.pipe(v.string(), v.minLength(1)),
  name: v.pipe(v.string(), v.minLength(1)),
  gatekeeper: v.string(),
  pic: v.string(),
  whatsapp: v.string(),
});

export const BackupBundleSchema = v.object({
  version: v.literal(3),
  exportedAt: v.pipe(v.string(), v.minLength(1)),
  leads: v.array(LeadSchema),
  templates: v.optional(v.array(ScriptTemplateSchema), []),
  settings: v.optional(AdvisorSettingsSchema),
});

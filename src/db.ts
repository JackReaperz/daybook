import Dexie, { type EntityTable } from 'dexie';
import { DEFAULT_FNA } from './schemas';
import type { AdvisorSettings, Lead, ScheduleEvent, ScriptTemplate, TerritorySweep } from './types';
import { DEFAULT_TEMPLATES } from './data/templates';

export const DEFAULT_ADVISOR_SETTINGS: AdvisorSettings = {
  id: 'advisor',
  advisorName: '',
  advisorPhone: '',
  agencyName: 'Great Eastern Takaful',
  weeklyGoal: 5,
  dailyCallGoal: 10,
  lastBackupAt: null,
  theme: 'light',
};

export class LeadMachineDB extends Dexie {
  leads!: EntityTable<Lead, 'id'>;
  templates!: EntityTable<ScriptTemplate, 'key'>;
  settings!: EntityTable<AdvisorSettings, 'id'>;
  sweeps!: EntityTable<TerritorySweep, 'id'>;
  events!: EntityTable<ScheduleEvent, 'id'>;

  constructor(name = 'LeadMachineV3') {
    super(name);
    this.version(1).stores({
      leads: 'id, businessName, phoneNormalized, dedupeKey, category, stage, area, source, lastContact, createdAt',
      templates: 'key, name',
      settings: 'id',
    });

    this.version(2)
      .stores({
        leads: 'id, businessName, phoneNormalized, dedupeKey, category, stage, area, source, lastContact, nextFollowUpAt, createdAt',
        templates: 'key, name',
        settings: 'id',
      })
      .upgrade((tx) =>
        tx
          .table('leads')
          .toCollection()
          .modify((lead: Partial<Lead>) => {
            if (lead.nextFollowUpAt === undefined) lead.nextFollowUpAt = null;
            if (lead.callCount === undefined) lead.callCount = 0;
            if (!Array.isArray(lead.callLog)) lead.callLog = [];
            if (!Array.isArray(lead.usedPrepQuestions)) lead.usedPrepQuestions = [];
          }),
      );

    this.version(3)
      .stores({
        leads: 'id, businessName, phoneNormalized, dedupeKey, category, stage, area, source, lastContact, nextFollowUpAt, doNotCall, createdAt',
        templates: 'key, name',
        settings: 'id',
        sweeps: 'id, sweptAt, areaLabel',
      })
      .upgrade(async (tx) => {
        await tx
          .table('leads')
          .toCollection()
          .modify((lead: Partial<Lead>) => {
            if (lead.doNotCall === undefined) lead.doNotCall = false;
          });
        await tx
          .table('settings')
          .toCollection()
          .modify((s: Partial<AdvisorSettings>) => {
            if (s.dailyCallGoal === undefined) s.dailyCallGoal = 10;
            if (s.lastBackupAt === undefined) s.lastBackupAt = null;
          });
      });

    this.version(4)
      .stores({
        leads: 'id, businessName, phoneNormalized, dedupeKey, category, stage, area, source, lastContact, nextFollowUpAt, doNotCall, referredBy, createdAt',
        templates: 'key, name',
        settings: 'id',
        sweeps: 'id, sweptAt, areaLabel',
      })
      .upgrade((tx) =>
        tx
          .table('leads')
          .toCollection()
          .modify((lead: Partial<Lead>) => {
            if (lead.referredBy === undefined) lead.referredBy = '';
            if (lead.lifeEvent === undefined) lead.lifeEvent = '';
            if (!lead.fna) lead.fna = { ...DEFAULT_FNA };
            if (lead.submissionStatus === undefined) lead.submissionStatus = 'none';
          }),
      );

    this.version(5).stores({
      leads: 'id, businessName, phoneNormalized, dedupeKey, category, stage, area, source, lastContact, nextFollowUpAt, doNotCall, referredBy, createdAt',
      templates: 'key, name',
      settings: 'id',
      sweeps: 'id, sweptAt, areaLabel',
      events: 'id, start, end, kind, leadId',
    });
  }
}

export const db = new LeadMachineDB();

export async function ensureSeedData(database: LeadMachineDB = db): Promise<void> {
  const existingSettings = await database.settings.get('advisor');
  if (!existingSettings) {
    await database.settings.put({ ...DEFAULT_ADVISOR_SETTINGS });
  }

  const existingKeys = new Set(await database.templates.toCollection().primaryKeys());
  const missingTemplates = DEFAULT_TEMPLATES.filter((item) => !existingKeys.has(item.key));
  if (missingTemplates.length > 0) {
    await database.templates.bulkPut(missingTemplates.map((item) => ({ ...item })));
  }
}

export async function getAdvisorSettings(
  database: LeadMachineDB = db,
): Promise<AdvisorSettings> {
  const saved = await database.settings.get('advisor');
  return saved ?? { ...DEFAULT_ADVISOR_SETTINGS };
}

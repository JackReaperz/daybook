export type LeadStage = 'cold' | 'gate' | 'pic' | 'info' | 'follow' | 'appt' | 'client' | 'dead';

export type CategoryKey =
  | 'clinic'
  | 'dental'
  | 'lawfirm'
  | 'accounting'
  | 'pharmacy'
  | 'optical'
  | 'property'
  | 'nursery'
  | 'vet'
  | 'gym'
  | 'salon'
  | 'workshop'
  | 'restaurant'
  | 'retail'
  | 'hardware'
  | 'bakery'
  | 'printing'
  | 'itshop'
  | 'furniture'
  | 'logistics'
  | 'laundry'
  | 'petshop'
  | 'other';

export type LeadSource = 'osm' | 'csv' | 'smart-paste' | 'manual' | 'import' | 'warm' | 'referral';

export type SubmissionStatus = 'none' | 'submitted' | 'pending_medical' | 'approved';

export interface FactFindData {
  dependants: string;
  monthlyProtect: string;
  existingCoverage: string;
  comfortBudget: string;
  decisionMaker: string;
  ageBand?: string;
  smoker?: string;
  healthFlag?: string;
  primaryGoal?: string;
  gapAgreed: boolean;
  budgetCleared: boolean;
  decisionMakerAligned: boolean;
  jposCreated?: boolean;
  jposSent?: boolean;
  gapNote: string;
}

export type CallOutcome =
  | 'no_answer'
  | 'gatekeeper'
  | 'pic_spoke'
  | 'wa_sent'
  | 'booked'
  | 'not_interested';

export interface CallLogEntry {
  at: string;
  outcome: CallOutcome;
  note?: string;
  objectionTag?: string;
}

export interface Lead {
  id: string;
  businessName: string;
  picName: string;
  phone: string;
  phoneNormalized: string;
  email: string;
  address: string;
  area: string;
  lat: number | null;
  lng: number | null;
  category: CategoryKey;
  stage: LeadStage;
  notes: string;
  mapsUrl: string;
  website: string;
  source: LeadSource;
  lastContact: string | null;
  nextFollowUpAt: string | null;
  callCount: number;
  callLog: CallLogEntry[];
  usedPrepQuestions: number[];
  doNotCall: boolean;
  referredBy: string;
  lifeEvent: string;
  fna: FactFindData;
  submissionStatus: SubmissionStatus;
  createdAt: string;
  dedupeKey: string;
}

export interface TerritorySweep {
  id: string;
  areaLabel: string;
  categories: CategoryKey[];
  lat: number;
  lng: number;
  radiusMeters: number;
  resultCount: number;
  sweptAt: string;
}

export interface AdvisorSettings {
  id: 'advisor';
  advisorName: string;
  advisorPhone: string;
  agencyName: string;
  weeklyGoal: number;
  dailyCallGoal: number;
  lastBackupAt: string | null;
  theme: 'light' | 'dark';
}

export interface ScriptTemplate {
  key: string;
  name: string;
  gatekeeper: string;
  pic: string;
  whatsapp: string;
}

export interface StageDefinition {
  key: LeadStage;
  label: string;
  shortLabel: string;
  color: string;
  nextAction: string;
}

export interface OsmTagFilter {
  key: string;
  value: string;
}

export interface BusinessCategory {
  key: CategoryKey;
  icon: string;
  name: string;
  score: number;
  why: string;
  osmTags: OsmTagFilter[];
}

export interface PrepQuestion {
  rank: 1 | 2 | 3 | 4 | 5;
  text: string;
  why: string;
}

export interface PrepKit {
  category: CategoryKey;
  framework: string;
  painPoints: string[];
  productAngle: string[];
  questions: PrepQuestion[];
  objections: string[];
}

export type ScheduleEventKind = 'call_block' | 'agency' | 'personal' | 'meeting';

export interface ScheduleEvent {
  id: string;
  title: string;
  kind: ScheduleEventKind;
  start: string;
  end: string;
  notes: string;
  leadId?: string;
  createdAt: string;
}

export interface BackupUiPrefs {
  themePreset?: string;
  containerStyle?: 'hairline' | 'bento' | 'glass';
  language?: 'en' | 'bm' | 'manglish';
  cockpitMode?: 'rookie' | 'pro';
  workday?: { startHour: number; startMin: number; endHour: number; endMin: number };
  cockpitChips?: Record<string, boolean>;
}

export interface BackupBundle {
  version: 3;
  exportedAt: string;
  leads: Lead[];
  templates: ScriptTemplate[];
  events?: ScheduleEvent[];
  settings?: AdvisorSettings;
  uiPrefs?: BackupUiPrefs;
}

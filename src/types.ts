export type LeadStage = 'cold' | 'gate' | 'pic' | 'info' | 'follow' | 'appt' | 'dead';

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
  | 'other';

export type LeadSource = 'osm' | 'csv' | 'smart-paste' | 'manual' | 'import';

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
  createdAt: string;
  dedupeKey: string;
}

export interface AdvisorSettings {
  id: 'advisor';
  advisorName: string;
  advisorPhone: string;
  agencyName: string;
  weeklyGoal: number;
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

export interface BackupBundle {
  version: 3;
  exportedAt: string;
  leads: Lead[];
  templates: ScriptTemplate[];
  settings?: AdvisorSettings;
}

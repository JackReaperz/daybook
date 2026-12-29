import type { LeadStage, StageDefinition } from '../types';

export const PIPELINE_STAGES: StageDefinition[] = [
  {
    key: 'cold',
    label: 'Cold',
    shortLabel: 'Cold',
    color: '#64748b',
    nextAction: 'Make first gatekeeper call',
  },
  {
    key: 'gate',
    label: 'Gatekeeper',
    shortLabel: 'Gate',
    color: '#2563eb',
    nextAction: 'Call back - try to reach PIC',
  },
  {
    key: 'pic',
    label: 'PIC Reached',
    shortLabel: 'PIC',
    color: '#7c3aed',
    nextAction: 'Send WhatsApp follow-up',
  },
  {
    key: 'info',
    label: 'Info Sent',
    shortLabel: 'Info',
    color: '#d97706',
    nextAction: 'Follow up - info sent 2+ days ago',
  },
  {
    key: 'follow',
    label: 'Follow Up',
    shortLabel: 'Follow',
    color: '#ea580c',
    nextAction: 'Book appointment - prospect is warm',
  },
  {
    key: 'appt',
    label: 'Appointed',
    shortLabel: 'Appt',
    color: '#059669',
    nextAction: 'Review Fact-Find & Prep Kit before appointment',
  },
  {
    key: 'client',
    label: 'Closed Client',
    shortLabel: 'Client',
    color: '#0d9488',
    nextAction: 'Deliver policy & ask for 2 warm referrals',
  },
  {
    key: 'dead',
    label: 'Dead',
    shortLabel: 'Dead',
    color: '#475569',
    nextAction: 'Closed out - no follow-up needed',
  },
];

export const STAGE_MAP: Record<LeadStage, StageDefinition> = PIPELINE_STAGES.reduce(
  (acc, stage) => {
    acc[stage.key] = stage;
    return acc;
  },
  {} as Record<LeadStage, StageDefinition>,
);

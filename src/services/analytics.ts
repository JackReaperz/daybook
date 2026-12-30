import { CATEGORY_MAP } from '../data';
import { DEFAULT_FNA } from '../schemas';
import type { CategoryKey, FactFindData, Lead } from '../types';

export interface CategoryCallStats {
  category: CategoryKey;
  name: string;
  total: number;
  called: number;
  uncalled: number;
  booked: number;
  connectRatePct: number;
}

export interface ObjectionCount {
  tag: string;
  count: number;
  pct: number;
  categories: string[];
}

export interface ProspectQuote {
  leadId: string;
  businessName: string;
  categoryName: string;
  at: string;
  text: string;
  objectionTag?: string;
}

export interface PipelineIntelligence {
  totalLeads: number;
  calledLeads: number;
  uncalledLeads: number;
  totalCalls: number;
  bookedCount: number;
  connectRatePct: number;
  byCategory: CategoryCallStats[];
  topObjections: ObjectionCount[];
  recentQuotes: ProspectQuote[];
}

const OBJECTION_DETECTORS: Array<{ tag: string; patterns: RegExp[] }> = [
  { tag: 'Already have agent / policy', patterns: [/already have/i, /ada ejen/i, /dah ada/i, /have policy/i, /got agent/i] },
  { tag: 'Too busy / call later', patterns: [/busy/i, /sibuk/i, /call later/i, /next month/i, /no time/i] },
  { tag: 'Send WhatsApp / brochure', patterns: [/send wa/i, /whatsapp/i, /brochure/i, /email me/i, /hantar/i] },
  { tag: 'No budget / expensive', patterns: [/budget/i, /mahal/i, /expensive/i, /tight/i, /bajet/i, /kos/i] },
  { tag: 'Need to ask spouse / partner', patterns: [/spouse/i, /wife/i, /husband/i, /partner/i, /isteri/i, /suami/i] },
  { tag: 'Gatekeeper blocked', patterns: [/gatekeeper/i, /reception/i, /boss not in/i, /not around/i, /tiada/i] },
  { tag: 'Not interested', patterns: [/not interested/i, /tak minat/i, /no need/i, /tak perlu/i] },
];

export function detectObjectionTagFromText(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  for (const det of OBJECTION_DETECTORS) {
    if (det.patterns.some((re) => re.test(trimmed))) return det.tag;
  }
  return null;
}

export function getLeadFnaSummaryBadges(lead: Lead): string[] {
  const fna: FactFindData = { ...DEFAULT_FNA, ...(lead.fna ?? {}) };
  const badges: string[] = [];
  if (fna.primaryGoal) badges.push(fna.primaryGoal);
  if (fna.monthlyProtect) badges.push(`Inc ${fna.monthlyProtect}`);
  if (fna.comfortBudget) badges.push(`Bgt ${fna.comfortBudget}`);
  const ready = [fna.gapAgreed, fna.budgetCleared, fna.decisionMakerAligned].filter(Boolean).length;
  if (ready > 0) badges.push(`Ready ${ready}/3`);
  if (fna.jposSent) badges.push('JPOS Sent ✓');
  else if (fna.jposCreated) badges.push('JPOS Draft');
  return badges;
}

export function compilePipelineIntelligence(leads: Lead[]): PipelineIntelligence {
  const active = leads.filter((l) => !l.doNotCall);
  let calledLeads = 0;
  let totalCalls = 0;
  let connectedLeads = 0;
  let bookedCount = 0;

  const catBuckets = new Map<CategoryKey, { total: number; called: number; connected: number; booked: number }>();
  const objBuckets = new Map<string, { count: number; cats: Set<string> }>();
  const quotes: ProspectQuote[] = [];

  for (const lead of active) {
    const calls = Math.max(lead.callCount ?? 0, lead.callLog?.length ?? 0);
    const wasCalled = calls > 0 || lead.stage !== 'cold';
    const connected = ['pic', 'info', 'follow', 'appt', 'client'].includes(lead.stage);
    const booked = lead.stage === 'appt' || lead.stage === 'client';

    if (wasCalled) calledLeads++;
    if (connected) connectedLeads++;
    if (booked) bookedCount++;
    totalCalls += calls;

    const b = catBuckets.get(lead.category) ?? { total: 0, called: 0, connected: 0, booked: 0 };
    b.total += 1;
    if (wasCalled) b.called += 1;
    if (connected) b.connected += 1;
    if (booked) b.booked += 1;
    catBuckets.set(lead.category, b);

    const catName = CATEGORY_MAP[lead.category]?.name ?? 'Business';

    const recordObj = (tag: string) => {
      const ob = objBuckets.get(tag) ?? { count: 0, cats: new Set<string>() };
      ob.count += 1;
      ob.cats.add(catName);
      objBuckets.set(tag, ob);
    };

    const seenTagsForLead = new Set<string>();
    for (const entry of lead.callLog ?? []) {
      const tag = entry.objectionTag?.trim() || (entry.note ? detectObjectionTagFromText(entry.note) : null);
      if (tag) {
        recordObj(tag);
        seenTagsForLead.add(tag);
      }
      if (entry.note?.trim()) {
        quotes.push({
          leadId: lead.id,
          businessName: lead.businessName,
          categoryName: catName,
          at: entry.at,
          text: entry.note.trim(),
          objectionTag: tag ?? undefined,
        });
      }
    }

    const noteText = (lead.notes || '').trim();
    const fnaGap = (lead.fna?.gapNote || '').trim();
    const combinedNote = [fnaGap, noteText].filter(Boolean).join(' · ');
    if (combinedNote) {
      const detected = detectObjectionTagFromText(combinedNote);
      if (detected && !seenTagsForLead.has(detected)) recordObj(detected);
      quotes.push({
        leadId: lead.id,
        businessName: lead.businessName,
        categoryName: catName,
        at: lead.lastContact || lead.createdAt,
        text: combinedNote,
        objectionTag: detected ?? undefined,
      });
    }
  }

  const byCategory: CategoryCallStats[] = Array.from(catBuckets.entries())
    .map(([category, b]) => ({
      category,
      name: CATEGORY_MAP[category]?.name ?? category,
      total: b.total,
      called: b.called,
      uncalled: Math.max(0, b.total - b.called),
      booked: b.booked,
      connectRatePct: b.called > 0 ? Math.round((b.connected / b.called) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total || b.called - a.called);

  const totalObjHits = Array.from(objBuckets.values()).reduce((sum, x) => sum + x.count, 0);
  const topObjections: ObjectionCount[] = Array.from(objBuckets.entries())
    .map(([tag, info]) => ({
      tag,
      count: info.count,
      pct: totalObjHits > 0 ? Math.round((info.count / totalObjHits) * 100) : 0,
      categories: Array.from(info.cats).slice(0, 3),
    }))
    .sort((a, b) => b.count - a.count);

  const recentQuotes = quotes
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 14);

  return {
    totalLeads: active.length,
    calledLeads,
    uncalledLeads: Math.max(0, active.length - calledLeads),
    totalCalls,
    bookedCount,
    connectRatePct: calledLeads > 0 ? Math.round((connectedLeads / calledLeads) * 100) : 0,
    byCategory,
    topObjections,
    recentQuotes,
  };
}

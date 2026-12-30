import type { ScriptTone } from '../data/playbooks';
import { getGlobalLanguage } from './game-feel';
import { BM_COPY, MANGLISH_COPY } from './i18n-data';

export type UiLang = ScriptTone;

export interface UiCopy {
  // Navigation & Dock
  navToday: string;
  navSchedule: string;
  navScout: string;
  navPipeline: string;
  navStudio: string;
  navSettings: string;
  jumpSearch: string;
  addBtn: string;
  rookieShort: string;
  proShort: string;
  rookieFull: string;
  proFull: string;
  surfaceStyle: string;
  surfaceHairline: string;
  surfaceTactile: string;
  surfaceGlass: string;
  appLanguage: string;
  cockpitMode: string;
  cockpitChips: string;
  langSwitchedToast: string;

  // Greetings & Today Dashboard
  greetMorning: string;
  greetAfternoon: string;
  greetEvening: string;
  rookieKicker: string;
  switchToPro: string;
  step1Profile: string;
  step1ProfileHint: string;
  openSettings: string;
  todaySimpleTarget: string;
  callsTodayLabel: string;
  apptsWeekLabel: string;
  findLeadsBtn: string;
  allLeadsBtn: string;
  rookieFocusHint: string;
  inQueue: string;
  routeClipboard: string;
  missingPhones: string;
  tenCallSprint: string;
  upNextInQueue: string;
  viewAll: string;
  quickDropKicker: string;
  capture3Sec: string;
  friendRefTab: string;
  pasteMapsTab: string;
  saveLeadBtn: string;
  extractSaveBtn: string;
  openPrepScripts: string;
  skipBtn: string;
  autoFindLeads: string;
  setHours: string;
  elapsed: string;
  quotaLabel: string;

  // Scout & Capture
  scoutTitle: string;
  mapHudTab: string;
  captureWorkbenchTab: string;
  importCsvBtn: string;
  manualEntryBtn: string;
  scoutDragLabel: string;
  townPlaceholder: string;
  goBtn: string;
  phoneOnly: string;
  searchArea: string;
  searching: string;
  categoriesLabel: string;
  addAllBtn: string;
  noScoutResults: string;
  pasteMapsTitle: string;
  addFriendTitle: string;
  uploadCsvTitle: string;

  // Pipeline & Insights
  pipeMissingPhone: string;
  pipeLandline: string;
  pipeNeedFollowUp: string;
  pipeBooked: string;
  pipeSearchPlaceholder: string;
  pipeAllContacts: string;
  pipePhoneReady: string;
  pipeNeedsPhone: string;
  pipeLandlineOnly: string;
  pipeHasEmail: string;
  pipeFlat: string;
  pipeByArea: string;
  pipeByStage: string;
  pipeTable: string;
  pipeBoard: string;
  pipeInsights: string;
  pipeImport: string;
  pipeAddLead: string;
  colBusiness: string;
  colCategory: string;
  colPhone: string;
  colStage: string;
  colFollowUp: string;
  colCalls: string;
  colActions: string;
  noMatchingLeads: string;

  // Lead Dossier & Insights
  backToPipeline: string;
  dossierDockHint: string;
  prevBtn: string;
  nextBtn: string;
  logCallNoteTitle: string;
  autoCompiledHint: string;
  whatDidTheySayPlaceholder: string;
  tagObjectionLabel: string;
  logOutcomeLabel: string;
  savedFnaSnapshot: string;
  callQuoteTimeline: string;
  noCallsLoggedYet: string;
  calledVsUncalled: string;
  totalCallsLogged: string;
  picConnectRate: string;
  bookedClients: string;
  autoCategorizedTitle: string;
  topRecurringObjections: string;
  compiledQuotesTitle: string;

  // Drawer Tabs & Fact-Find
  tabPrep: string;
  tabCall: string;
  tabFna: string;
  tabEdit: string;
  pasteAndFill: string;
  fnaHeader: string;
  autoSavedBadge: string;
  copySummary: string;
  readinessLabel: string;
  saveAndSync: string;
  saveFnaToPipeline: string;
  fnaAutoSaveHint: string;
  fnaPriority: string;
  fnaIncome: string;
  fnaBudget: string;
  fnaDependants: string;
  fnaExisting: string;
  fnaAge: string;
  fnaSmoker: string;
  fnaHealth: string;
  fnaDecisionMaker: string;
  fnaReadinessCheck: string;
  fnaClientWords: string;

  // Studio & Settings
  studioTitle: string;
  studioSub: string;
  studioPlaybooks: string;
  studioFrameworks: string;
  studioRoleplay: string;
  studioMomentum: string;
  settingsTitle: string;
  settingsSub: string;
  settingsProfileTitle: string;
  settingsAppearanceTitle: string;
  settingsWorkdayTitle: string;
  settingsUpdateTitle: string;
  settingsBackupTitle: string;
  settingsSaveProfile: string;
}

const EN_COPY: UiCopy = {
  navToday: 'Today',
  navSchedule: 'Schedule',
  navScout: 'Scout',
  navPipeline: 'Pipeline',
  navStudio: 'Studio',
  navSettings: 'Settings',
  jumpSearch: 'Jump...',
  addBtn: 'Add',
  rookieShort: 'Rookie',
  proShort: 'Pro',
  rookieFull: 'Rookie Simple',
  proFull: 'Pro Cockpit',
  surfaceStyle: 'Surface Style',
  surfaceHairline: 'Hairline',
  surfaceTactile: 'Tactile',
  surfaceGlass: 'Glass',
  appLanguage: 'App & Script Language',
  cockpitMode: 'Experience Mode',
  cockpitChips: 'Cockpit Chips (Today)',
  langSwitchedToast: 'Language switched to English (UI + Scripts)',

  greetMorning: 'Good morning',
  greetAfternoon: 'Good afternoon',
  greetEvening: 'Good evening',
  rookieKicker: 'Rookie Simple Mode · 1 Focus At A Time',
  switchToPro: 'Switch to Pro Cockpit ->',
  step1Profile: 'Step 1: Set your Advisor Name & Phone',
  step1ProfileHint: '- Auto-fills every script for you.',
  openSettings: 'Open Settings',
  todaySimpleTarget: "Today's Simple Target",
  callsTodayLabel: 'calls today',
  apptsWeekLabel: 'appointments this week',
  findLeadsBtn: 'Find Leads',
  allLeadsBtn: 'All Leads',
  rookieFocusHint:
    'Focus only on the card above. Tap Open Prep & Scripts before calling. When ready for Calendar, Route Clipboard, and Rejection Armor, tap Pro in the top bar.',
  inQueue: 'in queue',
  routeClipboard: 'Route Clipboard',
  missingPhones: 'Missing Phones',
  tenCallSprint: '10-Call Sprint',
  upNextInQueue: 'Up Next In Queue',
  viewAll: 'View All',
  quickDropKicker: 'Quick Drop',
  capture3Sec: 'Capture in 3 Seconds',
  friendRefTab: 'Friend / Ref',
  pasteMapsTab: 'Paste Maps',
  saveLeadBtn: 'Save Lead',
  extractSaveBtn: 'Extract & Save',
  openPrepScripts: 'Open Prep & Scripts',
  skipBtn: 'Skip',
  autoFindLeads: 'Auto-Find Leads Nearby',
  setHours: 'Set Hours',
  elapsed: 'elapsed',
  quotaLabel: 'Quota:',

  scoutTitle: 'Scout & Capture',
  mapHudTab: 'Map HUD',
  captureWorkbenchTab: 'Capture Workbench',
  importCsvBtn: 'Import CSV',
  manualEntryBtn: 'Manual Entry',
  scoutDragLabel: 'Scout Panel · Drag to Move',
  townPlaceholder: 'Town in Malaysia (e.g. Wangsa Maju, Subang)...',
  goBtn: 'Go',
  phoneOnly: 'Phone only',
  searchArea: 'Search Area',
  searching: 'Searching...',
  categoriesLabel: 'Categories',
  addAllBtn: 'Add All',
  noScoutResults: 'No results yet. Pick categories and click Search Area.',
  pasteMapsTitle: 'Paste From Google Maps or Website',
  addFriendTitle: 'Add a Friend or Referral (3 Seconds)',
  uploadCsvTitle: 'Upload a Spreadsheet or Add Manually',

  pipeMissingPhone: 'Missing Phone',
  pipeLandline: 'Landline Only',
  pipeNeedFollowUp: 'Need Follow-Up',
  pipeBooked: 'Booked Appts',
  pipeSearchPlaceholder: 'Search business, PIC, phone, area...',
  pipeAllContacts: 'All Contacts',
  pipePhoneReady: 'Phone Ready',
  pipeNeedsPhone: 'Needs Phone',
  pipeLandlineOnly: 'Landline Only',
  pipeHasEmail: 'Has Email',
  pipeFlat: 'Flat',
  pipeByArea: 'By Area',
  pipeByStage: 'By Stage',
  pipeTable: 'Table',
  pipeBoard: 'Board',
  pipeInsights: 'Insights',
  pipeImport: 'Import',
  pipeAddLead: 'Add Lead',
  colBusiness: 'Business',
  colCategory: 'Category',
  colPhone: 'Phone',
  colStage: 'Stage',
  colFollowUp: 'Follow-Up',
  colCalls: 'Calls',
  colActions: 'Actions',
  noMatchingLeads: 'No matching leads.',

  backToPipeline: 'Back to Pipeline',
  dossierDockHint: 'Switch to Today / Scout / Studio anytime to keep this lead docked as a Side Drawer.',
  prevBtn: 'Prev',
  nextBtn: 'Next',
  logCallNoteTitle: 'Log Call Note & Objection',
  autoCompiledHint: 'Auto-compiled to Insights',
  whatDidTheySayPlaceholder: "What did they say? (e.g. 'Boss in meeting, ask to WA brochure first')",
  tagObjectionLabel: 'Tag Objection Heard (Optional)',
  logOutcomeLabel: 'Log Outcome & Save Entry',
  savedFnaSnapshot: 'Saved Fact-Find Snapshot',
  callQuoteTimeline: 'Call & Quote Timeline',
  noCallsLoggedYet: 'No calls logged yet. Use the logger above after dialing.',
  calledVsUncalled: 'Called vs Uncalled',
  totalCallsLogged: 'Total Calls Logged',
  picConnectRate: 'PIC Connect Rate',
  bookedClients: 'Booked / Clients',
  autoCategorizedTitle: 'Auto-Categorized Calling Breakdown',
  topRecurringObjections: 'Top Recurring Objections',
  compiledQuotesTitle: 'Compiled Prospect Quotes & Notes',

  tabPrep: '1. Prep Kit',
  tabCall: '2. Call & Scripts',
  tabFna: '3. Fact-Find',
  tabEdit: '4. Edit',
  pasteAndFill: 'Paste & Fill',
  fnaHeader: '1-Tap Malaysian Takaful Fact-Find',
  autoSavedBadge: 'Auto-saved to Pipeline ✓',
  copySummary: 'Copy Summary',
  readinessLabel: 'Readiness:',
  saveAndSync: 'Save & Sync',
  saveFnaToPipeline: 'Save Fact-Find to Pipeline ✓',
  fnaAutoSaveHint: 'Every chip tap saves immediately and appears on your Pipeline row.',
  fnaPriority: '#1 Protection Priority',
  fnaIncome: 'Monthly Income / Overhead to Protect',
  fnaBudget: 'Comfort Contribution Budget / Month',
  fnaDependants: 'Dependants',
  fnaExisting: 'Existing Coverage',
  fnaAge: 'Age Band',
  fnaSmoker: 'Smoking & Health (Underwriting)',
  fnaHealth: 'Health Status',
  fnaDecisionMaker: 'Decision Maker',
  fnaReadinessCheck: '3-Point Closing Readiness Check',
  fnaClientWords: "1-Line Agreed Gap / Client's Own Words",

  studioTitle: 'Practice & Growth Studio',
  studioSub: 'Prepare scripts, sharpen frameworks, drill face-to-face roleplay, and review calling consistency.',
  studioPlaybooks: 'Playbooks',
  studioFrameworks: 'Sales Frameworks',
  studioRoleplay: 'Roleplay Dojo',
  studioMomentum: 'Momentum',
  settingsTitle: 'Daybook Settings & Cockpit Control',
  settingsSub: 'Customize your profile, palettes, workday hours, modules, backups, and updates in one place.',
  settingsProfileTitle: 'Advisor Profile & Targets (Local Only)',
  settingsAppearanceTitle: 'Appearance Studio (12 Palettes)',
  settingsWorkdayTitle: 'Workday Watch, Audio & Cockpit Chips',
  settingsUpdateTitle: 'Version, Auto-Update & Force Refresh',
  settingsBackupTitle: 'Portability Backups (PC <-> Phone)',
  settingsSaveProfile: 'Save Advisor Profile',
};

const DICTIONARIES: Record<UiLang, UiCopy> = {
  en: EN_COPY,
  bm: BM_COPY,
  manglish: MANGLISH_COPY,
};

export function getUiCopy(lang: UiLang = getGlobalLanguage()): UiCopy {
  return DICTIONARIES[lang] ?? EN_COPY;
}

export function t<K extends keyof UiCopy>(key: K, lang?: UiLang): string {
  return getUiCopy(lang)[key];
}

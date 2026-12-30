export interface PatchNoteRelease {
  version: string;
  date: string;
  title: string;
  added?: string[];
  fixed?: string[];
  qol?: string[];
  underTheHood?: string;
}

export const PATCH_NOTES: PatchNoteRelease[] = [
  {
    version: '7.1.0',
    date: '2026-12-30',
    title: 'Zen Call Cockpit, Real Malaysian Zen Photos, 12-Objection Panic Deck & Clean Dock',
    added: [
      'Real Scenic Malaysian Photography for Zen Launchpad: Added high-resolution local photographs of Gunung Mulu Pinnacles, Cameron Highlands Mist, and Langkawi Twilight right in public/zen/ so Zen loads offline with real Momentum-grade atmosphere.',
      'Zen Focus Call Cockpit (Open Cockpit & Book): Clicking Open Cockpit & Book on Today now transports you into a serene, singular-target Zen calling screen showing the giant prospect name, #1 Blind Spot to help them realize, Live Opening Line, 1-tap Call/WhatsApp, Quick Book, and Outcome -> Next Lead.',
      'Live 12-Objection Panic Deck (EN | BM | Manglish): Expanded to 12 authentic Malaysian Takaful field objections inside both the Zen Call Cockpit and Lead Drawer - tapping any chip flips the exact counter-script and auto-tags it for Pipeline Insights.',
      '1-Click Zen Pill in Top Dock: Moved rarely-used JSON export/import buttons into Settings and placed a crisp Zen pill in the Top Dock so you can return to Zen from any page.',
    ],
    fixed: [
      'Completed remaining BM/MY translations across Prep Kit, Call & Scripts, Momentum Behavioral Science cards, and Roleplay Dojo channel tabs.',
      'Stripped leftover [data-runner] CSS from v5-diegetic.css and updated the Guided Tour for the 5-tab Top Dock.',
    ],
    underTheHood:
      'Added src/ui/zen-call-cockpit.ts, localized 12-objection deck in src/data/objections.ts, and Wave 16 unit tests (73/73 passing).',
  },
  {
    version: '7.0.0',
    date: '2026-12-30',
    title: 'Momentum Zen Launchpad (10s Focus Gate) & Chrome New-Tab Extension',
    added: [
      'Momentum-Style Zen Launchpad: Opens on a serene Malaysian backdrop (Mulu Pinnacles Mist, Kinabalu Dawn, Cameron Mossy Forest, Langkawi Midnight, or upload your own photo) with giant live clock, greeting, editable Daily Main Goal, built-in 25m Focus Pomodoro timer, quiet corner Tasks popover, and daily EN/BM/MY quotes.',
      '10-Second Productive Friction Skip Button: "Start 25-Min Call Run" is ready immediately, while "Skip to Today Dashboard" unlocks after a calm 10-second countdown so stillness nudges you toward action instead of busywork. Re-enter Zen anytime via the Zen button on Today, or toggle startup boot in Settings.',
      'Ready-to-Load Chrome / Edge New-Tab Extension: Added a zero-permission 2-file chrome-extension/ folder in the repo so pressing Ctrl+T can open Daybook live whenever you are ready to install it.',
    ],
    underTheHood:
      'Added src/services/zen.ts, src/ui/zen-launchpad.ts, src/styles/v7-zen.css, chrome-extension/, and Wave 15 unit tests (70/70 passing).',
  },
  {
    version: '6.4.1',
    date: '2026-12-30',
    title: 'Harmonized Studio Themes, BM Command Palette, First-Win Momentum & Runner Removal',
    added: [
      'Day-1 First-Win Quest & Permanent Competence Milestones: Replaced the demoralizing zero-state in Momentum with an encouraging First-Win Quest plus 5 permanent milestones (First Call, First PIC, First 3/3 Fact-Find, First JPOS Quote Sent, First Appt Booked) that never reset.',
      'True Theme-Harmonized Studio Colors: Overrode Studio CSS accent & CTA variables per module (Playbooks Amber, Frameworks Indigo, Dojo Rose, Momentum Emerald) so inner buttons, timers, and tabs harmonize cleanly instead of fighting your theme.',
    ],
    fixed: [
      'Removed Runner Vision completely (code, settings toggle, and shell bindings) since Rookie Simple replaces it cleanly.',
      'Fixed Manglish search pill wrapping ("Cari...") and added BM translations for Command Palette (Ctrl+K), Momentum, and Roleplay Dojo headers.',
    ],
    underTheHood:
      'All 68 unit & integration tests passing with zero hygiene violations.',
  },
  {
    version: '6.4.0',
    date: '2026-12-30',
    title: 'Compact Top Dock, Schedule Modal Fix, Studio Learning Themes & JPOS Handoff',
    added: [
      'Studio Distinct Learning Color Themes: Studio now visually shifts into a dedicated Learning & Practice Space with distinct module identities - Playbooks (Warm Amber), Sales Frameworks (Scholar Indigo), Roleplay Dojo (Coral), and Momentum (Emerald) - clearly separating learning from dialing.',
      'JPOS Quotation Summary Handoff Step: Added a dedicated proposal step inside Fact-Find & Lead Dossier with 1-click Copy Brief for JPOS, 2-step tracking (1. Created in JPOS -> 2. Sent Quotation to Client), and live JPOS Draft / JPOS Sent badges on Pipeline rows.',
      'Scout Clear History: Added a 1-click Clear button beside recent Scout area sweeps to wipe old map searches anytime.',
    ],
    fixed: [
      'Top Dock Overflow Fix: Removed duplicate top date pill and unused Runner Vision icon, stacked Daybook version under brand name, stacked Rookie/Pro above EN/BM/MY, and scoped Rookie/Pro quick toggle to the Today page so Palette & Settings buttons are always 100% visible and Scout never remaps accidentally.',
      'Schedule Custom Event Modal Fix: Upgraded modal container to .modal-card with crisp surface contrast and readable labels.',
    ],
    underTheHood:
      'Added Wave 14 integration contract tests (68/68 passing) covering Dock layout, Rookie scoping, and JPOS Fact-Find badges.',
  },
  {
    version: '6.3.0',
    date: '2026-12-30',
    title: 'Full-Screen Schedule (@event-calendar/core), Custom Time-Blocks & Audio Audit',
    added: [
      '5th Top Dock Tab (Schedule): Powered by open-source @event-calendar/core (MIT, lazy-loaded) with interactive Week, Day, Month, and Agenda time-grids adapted to all 12 Daybook themes.',
      'Custom Personal & Agency Time-Blocks (Dexie v5): Click any empty slot or quick preset (+ Call Block, + Agency / Training, + Client Meeting, + Personal / Busy) to block your own schedule alongside auto-synced Lead Appointments. Supports drag-and-drop rescheduling, resize, .ics download, and full JSON backup sync.',
      'Today Mini-Calendar Upgrade: Shows both Lead Appointments and your Custom Blocks with a 1-click "Full Screen ->" button.',
    ],
    fixed: [
      'Audio Notification Audit: Silenced noisy mundane UI clicks so Daybook stays calm and plays intentional audio only on meaningful wins (logged calls, saved blocks, booked appointments, closed clients, and daily goals).',
    ],
    underTheHood:
      'Added @event-calendar/core, Dexie v5 events store, src/services/schedule.ts, src/ui/schedule.ts, and Wave 13 unit tests.',
  },
  {
    version: '6.2.0',
    date: '2026-12-30',
    title: 'Full-App EN / BM / Manglish UI Translation',
    added: [
      'Full-Website Language Toggle (EN | BM | MY): Toggling EN, BM, or MY on the Top Dock or Settings now translates the entire Daybook interface (navigation, greetings, Rookie & Pro dashboards, Scout map HUD, Capture workbench, Pipeline headers/filters, Full-Page Lead Dossier, Insights, Fact-Find, Studio, and Settings) alongside all call & WhatsApp scripts.',
      'Natural Everyday Malaysian Copy: Hand-crafted Bahasa Malaysia and grounded Malaysian Manglish dictionaries with zero robotic phrasing and zero em dashes.',
    ],
    underTheHood:
      'Added src/services/i18n.ts dictionary engine and Wave 12 i18n unit tests (64/64 passing).',
  },
  {
    version: '6.1.0',
    date: '2026-12-30',
    title: 'Full-Page Lead Dossier, Call & Objection Insights, True Rookie Mode & Scout Fixes',
    added: [
      'Visible Top-Dock Controls & 3 Distinct Surface Styles: Promoted Rookie/Pro and EN/BM/MY toggles directly to the Top Dock bar, and upgraded Surface Styles to Crisp Hairline, Tactile Card, and Frosted Glass.',
      'True Rookie Simple Mode: Centers the Today workspace into 2 calm focus blocks (Your Next Lead + Today Simple Target) so new agents have zero visual overwhelm until ready for Pro Cockpit.',
      'Context-Aware Full-Page Lead Dossier: Clicking a lead inside Pipeline now opens a spacious 2-column Full-Page Lead Dossier (Prep/Scripts/Fact-Find on left, Call Note & Objection Logger, Saved Fact-Find Snapshot, Call Timeline & Category Benchmark on right). Switching to Today/Scout/Studio seamlessly docks that same lead into the Side Drawer.',
      'Auto-Compiled Pipeline Insights: New Insights tab in Pipeline auto-categorizes Called vs Uncalled per business category, ranks your Top Recurring Objections, and compiles actual prospect quotes into a clickable feed.',
      'Explicit Fact-Find Save Feedback: Added "Auto-saved to Pipeline ✓" badge, Save & Sync button, and live Fact-Find summary pills right on Pipeline rows.',
    ],
    fixed: [
      'Scout Map HUD: Categories now auto-collapse immediately when you click Search Area, selecting bottom categories no longer jumps scroll back to top, and the floating Scout panel now has a Drag-to-Move header bar with 1-click Reset.',
    ],
    underTheHood:
      'Added src/services/analytics.ts, src/ui/lead-dossier.ts, src/ui/dashboard-rookie.ts, and Wave 11 unit tests.',
  },
  {
    version: '6.0.0',
    date: '2026-12-30',
    title: 'Global Language Lock, Teaching-First Prep Kit, Realistic FNA & Rookie/Pro Mode',
    added: [
      'Global Script Language Lock (EN | BM | Manglish): Switch language once in Top Dock, Settings, or Drawer and 100% of Walk-In, Gatekeeper, PIC, WhatsApp, Ghosting, Referral Ask, and Coach Whispers stay locked cleanly to that language - zero mixed BM/English surprises.',
      '1-Click Rookie Simple vs Pro Cockpit Mode: New agents can switch to Rookie Simple Mode (shows only Next Lead, Calendar, and Quick Drop) and unlock Pro Cockpit whenever ready.',
      'Chronological Drawer Flow & Teaching-First Prep Kit: Reordered Lead Inspector to 1. Prep Kit -> 2. Call & Scripts -> 3. Fact-Find -> 4. Edit. Prep Kit now teaches the Core Mental Model, hidden prospect fears, psychological "Why It Works" on every question, and a 1-click "Drill in Dojo" jump.',
      'Realistic Malaysian Takaful Fact-Find: Added RM1.5k-2.5k, RM3k-4.5k, RM5k-8k, RM10k-15k, RM20k+ + Custom RM input, comfort budget from RM80-150, Age Band, Smoker, Health Status, #1 Protection Priority, and 1-click Copy Fact-Find Summary.',
    ],
    fixed: [
      'Zero-Error Inline Paste & Fill: Replaced browser-blocked clipboard API with an instant inline Ctrl+V dropzone right inside the Lead Inspector that previews and fills only blank fields.',
      'Pruned ~150 lines of retired v3.8 Bento & Map-Workspace CSS from src/style.css.',
    ],
    underTheHood:
      'Extended FactFindSchema & BackupUiPrefsSchema with Wave 10 unit tests (58/58 passing).',
  },
  {
    version: '5.3.0',
    date: '2026-12-30',
    title: 'Daybook Custom Logo & Full-Width Settings Command Center',
    added: [
      'Custom Daybook Brand Logo: Installed your custom frosted-glass compass/target logo across the Top Dock emblem, browser favicon, Apple touch icon, and PWA manifest.',
      'Full-Width 2-Column Settings Command Center: Rebuilt Settings to utilize 100% width and centralize Advisor Profile, 12-Palette Appearance Studio, Hairline/Bento toggle, Workday Hours, Tactile Audio (with Test Click), Runner Vision, 5 Cockpit Plug-In Chips, Auto-Update / Force Refresh controls, Backups, Leader Packs, and PDPA Wipe.',
    ],
  },
  {
    version: '5.2.0',
    date: '2026-12-30',
    title: 'Auto-Update Detector, Force Refresh & Daybook Repo Migration',
    added: [
      'Auto-Update Detector & Force Refresh Banner: Daybook now checks public/version.json on launch, every 5 minutes, and whenever you return to the tab. When a new release is live, a floating "Update Ready -> Refresh Now" banner clears stale SW/HTTP caches and reloads cleanly while keeping 100% of your local IndexedDB leads safe.',
      'On-Demand Force Refresh: Available inside Patch Notes (click v5.2.0 top-left) and via Ctrl+K -> "Check for App Update / Force Refresh".',
    ],
    underTheHood:
      'Added src/services/updater.ts, public/version.json (excluded from SW cache), and migrated repository to JackReaperz/daybook.',
  },
  {
    version: '5.1.0',
    date: '2026-12-30',
    title: 'Daybook Rebrand & 12 Open-Source Dark/Light Palettes',
    added: [
      'Daybook Brand Identity: Renamed the visible app header (DB), browser tab title, and PWA manifest to Daybook for a clean, discreet daily planner look on any office screen.',
      '12 Beloved Open-Source Palettes (7 Dark + 5 Light): Added Flexoki Dark & Paper (Obsidian), Catppuccin Mocha & Latte, Rosé Pine & Dawn, Kanagawa Wave, Nord Polar, Everforest Dark & Light, Icon Legacy Teal, and Swiss Crisp - each with live 3-color preview swatches in the Palette menu.',
    ],
  },
  {
    version: '5.0.1',
    date: '2026-12-30',
    title: 'Red-Team Hardening, Bundle Code-Splitting & Automated Security Tests',
    fixed: [
      'Fixed Document Click Listener Leak: Outside-click handling for the Theme popover is now bound once globally instead of stacking stale listeners on every rerender.',
      'Fixed CSV Formula Injection & Schema Drift: Exported CSV cells now neutralize leading =, +, -, and @ payloads, and CSV imports dynamically accept all 23 categories and all 8 stages (including Closed Client).',
      'Fixed 6-Week Calendar Clipping: Embedded calendar now always renders 42 cells (6 rows) so Day 30 and Day 31 are never cut off.',
      'Fixed Background Roleplay Timer & Scroll Reset: Leaving Studio now cleanly stops any active Roleplay countdown, and soft rerenders preserve your scroll position.',
      'Upgraded PWA Service Worker to Network-First for HTML navigation so updates never trap users on stale builds.',
    ],
    qol: [
      'Backup JSON now carries your Theme Preset, Hairline/Bento style, Workday Hours, and Cockpit Chips across PC and office laptop.',
      'Replaced browser-native Workday Hours prompt with a sleek inline time-picker popover, and made Today stage badges clickable to jump directly into Pipeline.',
    ],
    underTheHood:
      'Lazy-loaded driver.js and sortablejs, added Vite vendor manualChunks to eliminate 500 kB chunk warnings, and added src/__tests__/security-contracts.test.ts.',
  },
  {
    version: '5.0.0',
    date: '2026-12-30',
    title: 'Diegetic Game-Designer Cockpit (Inline Calendar, Workday Watch & Route Clipboard)',
    added: [
      'Zero-Tab-Switch Embedded Calendar & Inline Quick-Book: Removed the detached Calendar tab. Your live month grid & daily schedule now sit directly beside your Next Lead Dossier on Today, AND an Inline Quick-Book strip lives inside the Lead Inspector Drawer right above your scripts so you can lock appointments mid-call in 2 clicks.',
      'Metro 2033 Customizable Workday Chronometer: Live Malaysian clock, date, customizable workday Start/End hours (default 09:00-18:00), % elapsed progress meter, and remaining time alongside your daily call quota.',
      'Metro 2033 Visual Route Clipboard: Rebuilt Today\'s Route into a connected vertical mission timeline showing Stop 01 -> leg distance & est. drive minutes -> Stop 02, a mission progress bar, active stop spotlight, and physical VISITED ink-stamps.',
      'Dead Space RIG Spines, Outer Wilds Intel Gaps & Disco Elysium Coach Whisper: Lead dossiers now show live urgency-colored RIG spines, ? Phone / ? PIC / ? Email gap chips, and a 1-line contextual Tactical Coach Whisper (VOSS, CHALLENGER, SANDLER, COMPOSURE).',
      'Hades Rejection Armor, Balatro Flow Combo, Mirror\'s Edge Runner Vision & NieR Plug-In Chips: Every logged outcome advances your Rejection Armor cycle and builds a live Flow Combo with subtly escalating Web Audio pitch ticks; toggle Runner Vision (flame icon) to dim distractions or toggle Today modules on/off via Cockpit Chips in the Palette menu.',
    ],
    underTheHood:
      'Added src/services/game-feel.ts, src/styles/v5-diegetic.css, and Wave 9 unit tests.',
  },
  {
    version: '4.1.0',
    date: '2026-12-30',
    title: '5-Theme Selector, Appointments Calendar, Resizable Scout HUD & Email Outreach',
    added: [
      '5-Theme Palette & Container Style Switcher: Pick live between Icon Legacy Teal, Obsidian Brass, Midnight Slate, Warm Paper, and Swiss Crisp, plus toggle Architectural Hairline (sharp 4px borders, zero box fatigue) vs Soft Bento right from the Top Dock palette button.',
      'Sharp Open-Source Cockpit Typography: Upgraded to Space Grotesk (headings), DM Sans (UI/tables), and JetBrains Mono (phones, dates, timers).',
      'Full-Width Workspace + Resizable Scout Rail: Removed the 1360px center cap so every page uses 100% of your monitor width, and added a drag-to-resize handle + 1-click Reset Width button on the Scout Map rail.',
      'Today\'s Date & Built-In Appointments Calendar: Live Malaysian date chip in the Top Dock plus a full monthly Calendar page showing all scheduled follow-ups and appointments, inline booking, and .ics export.',
      '8 More High-Density Malaysian Categories + Landline/Email Outreach Lane: Added Hardware/Reno, Bakery/Cafe, Furniture/Interior, IT Shop, Printing/Signage, Logistics/Courier, Laundry/Car Wash, and Pet Shop, plus 1-click pre-written Intro Email (mailto:) and Pipeline Predictive Next-Move Strip.',
    ],
    fixed: [
      'Zero-Flash Sound Toggle & Audible Tactile Clicks: Toggling sound no longer rerenders the page or flashes the Leaflet map, and Web Audio clicks are now crisp and audible on purposeful UI actions.',
      'Simpler Plain-English Capture Workbench labels.',
    ],
    underTheHood:
      'Added src/services/theme.ts, src/ui/calendar.ts, and Wave 8 unit tests.',
  },
  {
    version: '4.0.0',
    date: '2026-12-30',
    title: 'Floating Top Dock, Warm Editorial Craft & Full-Bleed Scout HUD',
    added: [
      'Floating Top Pill Dock (Zero Left Sidebar): Replaced the legacy 228px admin sidebar with a centered frosted-glass Floating Top Dock (Today · Scout · Pipeline · Studio), reclaiming full-canvas breathing room on every screen.',
      'Warm Desk Paper (Light) & Smoked Obsidian & Brass (Dark) Visual Identity: Paired Fraunces editorial serif headings, Plus Jakarta Sans UI controls, and JetBrains Mono metrics with warm stone-ivory / deep forest teal / burnished amber in Light mode and rich charcoal-obsidian / warm brass gold in Dark mode.',
      'Today Morning Briefing Stage: Replaced generic KPI boxes with a personalized editorial greeting, a physical Index Card Focus Dossier (with live opening script and 3 peeking up-next cards), a Daily Rhythm column, and a 3-second Quick Drop capture card.',
      'Full-Bleed Scout Map HUD: Edge-to-edge full-screen Leaflet map with a floating frosted-glass search/results rail, plus a 1-click toggle to the 2-column Capture Workbench (Smart Paste, 3s Warm Market, CSV).',
      'Unified Studio Hub & Floating Rounded Inspector Drawer: Grouped Playbooks (B2B/B2C), Printed-Manual Frameworks, the standalone Roleplay Dojo (with large monospace 03:00 studio timer), and Momentum into one calm Studio workspace, with a floating rounded Lead Inspector Drawer.',
    ],
    underTheHood:
      'Modularized v4 design system into src/styles/ (v4-tokens.css, v4-shell.css, v4-views.css), added src/ui/studio.ts, and slimmed src/app.ts well below the 600-line hygiene cap.',
  },
  {
    version: '3.8.0',
    date: '2026-12-30',
    title: 'Spatial Architecture Redesign, Bento Dashboard & B2C Playbooks',
    added: [
      'Grouped Mental-Workspace Navigation: Sidebar is now organized by headspace into Daily Work (Dashboard, Territory Map, Capture & Import, Pipeline), Practice & Growth (Playbooks, Roleplay Dojo, Momentum), and System (Settings).',
      '12-Column Asymmetric Bento Command Dashboard: Focus Now now shows your live rendered opening line and last note right on Home; Today\'s Pulse pairs your daily progress with 1-tap Sprint and Route; Quick Capture lets you log Warm contacts or Smart Paste listings directly from Dashboard.',
      'Dedicated Full-Bleed Territory Map & Unified 2-Column Capture Workbench: Promoted the map to its own full-height page with a compact Category dropdown (2x more results space), and merged Smart Paste, Warm Market, and CSV/Manual into one balanced 2-column Capture page with zero empty tabs.',
      'Upgraded Pipeline Table: Click any column header (Business, Category, Stage, Follow-Up, Calls) to sort with directional arrows, change stages inline right in the row without opening the drawer, and switch between Flat, By Area, and By Stage grouping.',
      'B2B + B2C Playbooks & Standalone Face-to-Face Roleplay Dojo: Added 5 Malaysian B2C playbooks (Young Professional, New Parents / Family Hibah, Homebuyer MRTT vs MLTT, Corporate Medical Top-Up, Warm Friend / Referral) in BM/English/Manglish, promoted Roleplay Dojo to its own standalone space with new Face-to-Face / Cafe scenarios, and rebuilt Sales Frameworks as high-contrast editorial reading cards.',
    ],
    fixed: [
      'High-Contrast Light & Dark Reading Palette: Replaced dim grey secondary text and muddy tinted framework boxes with crisp readable ink (#111827 on Light, #f3f4f6 / #b4bcc8 on Dark) and clean 3px left-border callouts.',
    ],
    underTheHood:
      'Refactored app routing, pipeline sorting/grouping helpers, and B2C playbook data with Wave 7 unit tests.',
  },
  {
    version: '3.7.0',
    date: '2026-12-30',
    title: 'Momentum Evidence Page, Marker Clustering, Tactile Sound & 30s Tour',
    added: [
      'Dedicated Momentum & Evidence Page: Built for both Evidence-Stackers and Glance-and-Go agents - features an 84-day GitHub-style Proof-of-Work Heatmap, a 7-day Chart.js daily call volume chart, Longest Streak & conversion ratios, and the behavioral science behind why consistency compounds.',
      'Clickable 7-Day Momentum Dot Strip on Dashboard: Replaces the old text footnote with a clean M-T-W-T-F-S-S dot strip that opens the full Momentum page in 1 click.',
      'Airbnb-Style Map Clustering & Dark-Mode Map Tiles: Dense KL business pins now group cleanly into numbered clusters via leaflet.markercluster, and Dark Mode automatically harmonizes map tiles so they never blind you.',
      'Tactile Feedback, Earned Celebrations & 5-Second Undo: Subtle muteable Web Audio micro-clicks, canvas-confetti bursts ONLY on real wins (Appointment Booked, Closed Client, or Daily Call Goal hit), Motion spring pop-ins, and a 5-second Undo button when deleting leads.',
      'Interactive 30-Second Guided Tour (Driver.js): Click "30s Tour" on Dashboard (or via Ctrl+K) for a live spotlight walkthrough of the cockpit.',
    ],
    underTheHood:
      'Integrated open-source motion, driver.js, canvas-confetti, leaflet.markercluster, and tree-shaken chart.js with Wave 6 unit tests (37/37 passing).',
  },
  {
    version: '3.6.0',
    date: '2026-12-30',
    title: 'Editorial SaaS Craft (Attio & Linear Design System)',
    added: [
      'True Neutral Light & Obsidian Dark Palettes: Replaced the neon-cyan-on-navy dark theme with Linear/Raycast-grade neutral obsidian (#09090b / #111113) and crisp paper-white light surfaces with alpha hairline borders and monochrome primary CTAs.',
      'Recessed Segmented Controls: Every tab bar (Find Leads, Playbooks, Lead Drawer) now uses Attio/Linear recessed tracks with elevated floating active tabs.',
      'Flat Hairline KPI Metric Strip: Replaced 4 clunky separate dashboard boxes with 1 unified hairline-divided metric strip using tabular numerals.',
      'Topbar Command Search Pill: Replaced the small Ctrl+K button with a recessed search-bar trigger ("Search leads or jump... Ctrl K") and frosted-glass topbar.',
    ],
    qol: [
      'Sentence-Case Visual Hierarchy: Removed noisy ALL-CAPS micro-labels across section headers and tables in favor of calm medium-weight typography, tighter heading tracking, and crisp focus rings.',
    ],
    underTheHood:
      'Full ground-up CSS token overhaul in src/style.css modeled after Attio, Linear, and Folk CRM standards.',
  },
  {
    version: '3.5.0',
    date: '2026-12-30',
    title: 'Warm Market, 1-Tap Fact-Find, Referrals & Buddy Roleplay Dojo',
    added: [
      '3-Second Warm Market & Referral Rapid Entry: New tab inside Find Leads - pick a life-event trigger (New Baby, Just Married, New House, New Business, Job Change, Parents Aging, Catch-Up), type a name, hit Enter, and get a natural Malaysian opener.',
      '1-Tap Mid-Call Fact-Find (FNA) Tab in Lead Drawer: Capture Dependants, Monthly Income/Overhead to Protect, Existing Coverage, Comfort Budget, Decision Maker, and 3-Point Closing Readiness (Gap Agreed, Budget Cleared, Decision Maker Aligned) in 10 seconds with zero typing.',
      'Closed Client Stage & 14-Day Referral Loop: Moving a lead to Closed Client auto-schedules a 14-day Policy Delivery & Referral check-in, tracks Submission Status, provides a Warm Referral Ask script, and lets you add referrals linked directly to the client.',
      'Interactive Buddy Roleplay Dojo (Playbooks Tab): Built-in 4-step 15-minute Buddy Session guide, 6 realistic Malaysian scenarios, live 3-minute countdown timer, Self vs. Buddy 5-skill scoring rubric, auto-debrief naming the #1 skill to drill next, and a Senior Agent Live Coaching checklist.',
    ],
    underTheHood:
      'Upgraded Dexie to schema v4 (adds referredBy, lifeEvent, fna, submissionStatus, and client stage) with full Wave 5 test coverage.',
  },
  {
    version: '3.4.0',
    date: '2026-12-30',
    title: 'Zero-Doubt Field Polish',
    added: [
      'Smart Landline vs. Mobile Detection: Distinguishes Malaysian 01X mobile numbers (WhatsApp ready) from 03/04/05/07/08/09 landlines (shows Call (Landline) + "Ask for WA" instead of broken WhatsApp links).',
      'First Win in 2 Minutes Onboarding Strip: New agents with 0 leads see a 3-step launchpad right on Dashboard (Set Profile -> Auto-Find 15 Leads -> Find Missing Phones).',
      'Zero Dead-End Sprint Chaining: Opening 10-Call Sprint with no phone-ready leads now jumps directly into Find Missing Phones or Auto-Find instead of hitting a dead end.',
      'Pre-Call Mindset Cue & Quick Call Note in Sprint: Adds a calming focus cue before dialing plus a 1-line note box saved automatically alongside every outcome.',
      'Mobile Direct-Paste Fallback in Find Missing Phones: Adds a tap-and-paste textarea inside Find Missing Phones so iPhone/Android Safari users never get blocked by clipboard permissions.',
      'Mark Stop Visited in Today\'s Route: Cross off completed field walk-ins stop-by-stop directly inside the Route modal.',
      'Pipeline Sort & Leader Conversion Ratios: Sort Pipeline by Newest, Next Follow-Up Due, or Fewest Calls, and get Call -> PIC % and PIC -> Appt % inside the 1-tap WhatsApp Scorecard.',
    ],
    fixed: [
      'Fixed "Dr. Tuan/Puan" Script Bug: English scripts now fall back cleanly to "Doctor" or "there" when PIC Name is blank, and never duplicate "Dr. Dr.".',
      'Preserved Industry Challenger Hooks Across All 3 Tones: Dental hand-injury, clinic overhead, law billable-hours, pharmacy dispensing, and F&B payroll hooks now stay sharp in BM, English, and Manglish.',
    ],
    qol: [
      'Plain-English De-Jargon Pass: Renamed OSINT -> Research This Business, Rapid Enrich Triage -> Find Missing Phones, Export/Import JSON -> Backup / Restore, and OSM -> Area Map Search.',
    ],
    underTheHood:
      'Added Wave 4 unit tests covering landline/mobile detection, English/BM placeholder rendering, industry hooks, and scorecard conversion ratios (32/32 tests passing).',
  },
  {
    version: '3.3.0',
    date: '2026-12-30',
    title: 'Battlecard Playbooks, Field Route, Rapid Enrich & Command Bar',
    added: [
      '4-Card Battlecard Playbooks Hub: Replaced the single empty script box with a dense 2x2 grid showing all 5 Malaysian field moments at once - Physical Walk-In (Voss + Sandler), Phone Gatekeeper + PIC (SPIN), WhatsApp First Touch (Challenger), and 3+ Day Ghosting Revival (Voss No-Oriented Question).',
      'Dedicated Sales Frameworks Field Guide Tab: Full-edge Malaysian Takaful reference for The Challenger Sale, SPIN Selling, Sandler Selling System, and Chris Voss Tactical Empathy (never watered down).',
      '1-Tap BM / English / Manglish Switcher: Smart per-category defaults (e.g. Law Firm -> EN, Clinic -> BM, Salon -> Manglish) with instant mid-call switching inside both Playbooks and the Lead Drawer.',
      'Rapid Enrich Triage (M / V / X / K): 10-second assembly line for leads missing phones - press M to open Google Maps, copy listing, press V to auto-paste & advance, or X to trash junk.',
      "Today's Field Route (Waze + Google Maps): Pure client-side nearest-neighbour stop optimizer for Appointed & Follow-Up leads (with an optional Cold Walk-Ins toggle) and 1-tap Waze / Google Maps navigation.",
      'Global Ctrl+K Command Palette & J/K Drawer Navigation: Jump to any lead, launch Sprint, Rapid Enrich, Field Route, or copy your WhatsApp Scorecard without touching the mouse.',
      'Sunday Streak Freeze: Automatically protects your calling streak on Sundays while rewarding Saturday activity.',
    ],
    underTheHood:
      'Extracted modal launchers into app-overlays.ts, added Haversine nearest-neighbour route engine, and expanded test coverage to 28 passing tests.',
  },
  {
    version: '3.2.0',
    date: '2026-12-30',
    title: 'Power-Hour Sprint, Leader Scorecard & Compliance Guard',
    added: [
      'Power-Hour 10-Call Sprint Mode: Launch a distraction-free sprint from Dashboard that locks to 1 phone-ready lead at a time with live progress, 1-tap No Answer -> Intro WhatsApp, live objection chips, and auto-advance.',
      'Daily Call Habit Ring & Calling Streak: Track daily dials against your goal alongside a multi-day calling streak on the Dashboard.',
      '1-Tap WhatsApp Leader Scorecard: Copy a clean daily/weekly activity report (Calls Today, 7-Day Calls, PICs Reached, WA Sent, Appointments vs Goal, Streak) ready to paste into your agency WhatsApp group.',
      'Agency Leader Packs: Export Playbook-Only Packs (scripts with zero personal leads) or sanitized Territory Packs (stages reset to Cold, notes/DNC stripped) so new agents can start calling on Day 1.',
      '1-Click Paste & Enrich in Drawer: Copy any Google Maps listing and tap Paste & Enrich inside the Lead Drawer to auto-fill missing phone, email, address, area, and website in 2 seconds.',
      'Live Mid-Call Objection Chips & SSM/Director OSINT: Tap common Malaysian objections ("Dah ada", "Tak ada masa", "Hantar WhatsApp dulu", "Bajet ketat") mid-call for instant BM/EN rebuttals, plus 1-click Sdn Bhd / Director lookup.',
      'Territory Sweep History & Nearby Walk-Ins (1 km): Remembers towns you already swept on the map, and lets you jump from any geocoded lead to find neighbours within 1 km.',
      'PDPA Do-Not-Call (DNC) Lock & Shared-PC Wipe: Permanently lock opted-out leads (disables Call/WA and keeps them out of queues and territory exports), plus a 1-click Wipe Local Data button in Settings.',
    ],
    qol: [
      'Mobile Sticky Call Bar: Keeps Call, WhatsApp, and Next pinned in thumb reach inside the mobile Lead Drawer.',
      'Gentle Backup Reminder: Reminds you to export a JSON backup when you have 10+ leads without a backup in 7 days.',
    ],
    underTheHood:
      'Upgraded Dexie to schema v3 (adds doNotCall, dailyCallGoal, lastBackupAt, and TerritorySweep history) with full Wave 2 unit and integration test coverage.',
  },
  {
    version: '3.1.0',
    date: '2026-12-30',
    title: 'Call-First Cockpit & Zero-Flicker Map',
    added: [
      '3-Tab Call-First Slide-Over Drawer: Opens straight onto Call & Scripts (no more scrolling past Latitude/Longitude mid-call), with dedicated Prep Kit and Edit Details tabs.',
      '1-Tap Call Outcomes & Real Follow-Up Scheduling: Log No Answer (+2d), Gatekeeper (+1d), PIC Spoke (+2d), WhatsApp Sent (+2d), Booked Appt, or Not Interested in one click with timestamped call history.',
      'Power-Dialer Prev/Next & Esc Shortcut: Blitz through your pipeline list from inside the Drawer without clicking back to the table.',
      'True 1-Click Auto-Find: Dashboard Auto-Find now picks your highest-scoring unworked category and fires the OpenStreetMap search automatically.',
      'Pipeline Bulk Actions & Phone Filter: Multi-select rows to bulk-mark Dead or delete, plus filter by Phone Ready vs Needs Phone.',
      'In-App Patch Notes & Version Badge: Click the version pill anytime to verify what build you are running and what changed.',
    ],
    fixed: [
      'Zero Map Flicker: Leaflet now mounts once and updates only pins and radius layers when toggling categories or moving your pin, preserving zoom and pan.',
      'Drawer + Map Layout Collision: Drawer now overlays cleanly on Find Leads and calls map resize automatically so tiles never turn grey.',
      'Persisted Prep Kit Checkmarks: Checked SPIN/LAER/Challenger questions now save to IndexedDB instead of resetting on re-render.',
    ],
    qol: [
      'Mobile JSON Sync Access: Export/Import JSON icons now stay reachable on mobile topbars.',
    ],
    underTheHood:
      'Upgraded Dexie to schema v2 (backward-compatible), dynamically code-split Leaflet (~150 kB off initial boot), and added end-to-end integration + version-sync tests.',
  },
  {
    version: '3.0.2',
    date: '2026-12-30',
    title: 'Territory Split-Map, Focus Window & Google Maps Smart Paste',
    added: [
      'Split-Pane Territory Map: Full-height interactive map on the right with scrollable lead cards on the left; click any card to fly straight to its pin.',
      'Do This Next Focus Cockpit: Dashboard now surfaces your single highest-priority next action with 1-click Open, Call, WhatsApp, Google Maps, and Skip.',
      'Playbook & Script Studio: Expanded to 9 Malaysian industry playbooks with a real-time split-screen Live Preview rendered against your actual leads.',
    ],
    fixed: [
      'Google Maps Highlight Smart Paste: Now cleanly strips Maps UI chrome, Plus Codes, and hours while extracting wa.me/60... numbers, Lor/Jalan addresses, and exact neighbourhoods.',
      'Automated Name-Based Google Maps Links: Clicking Google Maps now searches the business name + area directly instead of dropping a blank coordinate pin.',
      'Collapsed Sidebar Alignment: Fixed icon-rail collapse so the brand mark never clips off the left edge.',
    ],
  },
  {
    version: '3.0.1',
    date: '2026-12-29',
    title: 'Responsive Offline CRM & Portable Backups',
    added: [
      'PC + Mobile CRM: Light mode default + Dark mode toggle, collapsible sidebar, mobile bottom nav, Fuse.js typo-tolerant search, and SortableJS Kanban board.',
      'PC-to-Phone Portability: 1-tap Export/Import JSON Backup with Valibot validation and automatic deduplication, plus RFC-4180 CSV Import/Export.',
      'Offline Export Tools: Pure client-side .vcf Contact and .ics Calendar generators inside the Lead Drawer.',
    ],
  },
  {
    version: '3.0.0',
    date: '2026-12-29',
    title: 'Lead Machine v3 Foundation',
    added: [
      'Vite + TypeScript Offline PWA: Clean rewrite backed by Dexie IndexedDB, Valibot schemas, libphonenumber-js Malaysian E.164 normalization, and automated PDPA/hygiene guard.',
      'Migrated Takaful Knowledge Base: 15 Malaysian business categories with closing-probability scores, 7 pipeline stages, BM/EN scripts, and 9 SPIN/LAER/Challenger Meeting Prep Kits.',
    ],
  },
];

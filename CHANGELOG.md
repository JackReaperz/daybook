# Daybook - Patch Notes

## Patch v7.1.0 (2026-12-30) - "Zen Call Cockpit, Real Malaysian Zen Photos, 12-Objection Panic Deck & Clean Dock"

### New & Improved
- **Real Malaysian Landscape Photography for Zen Launchpad:** Bundled high-res local photographs of Gunung Mulu Pinnacles, Cameron Highlands Mist, and Langkawi Twilight in `public/zen/` for instant offline Momentum-style serenity.
- **Zen Focus Call Cockpit (`Open Cockpit & Book`):** Clicking `Open Cockpit & Book` on `Today` opens a serene, single-target calling screen with giant Prospect Name, #1 Blind Spot, Live Opening Line, 1-tap Call/WhatsApp, Quick Book, and 1-tap Outcome -> Next Lead.
- **Live 12-Objection Panic Deck (`EN` | `BM` | `Manglish`):** Expanded to 12 Malaysian Takaful field objections with instant counter-scripts and automatic Insights tagging.
- **Cleaner Top Dock + 1-Click `Zen` Return:** Moved rarely-used JSON export/import icons out of the Top Dock (available in Settings) and added a `Zen` pill accessible from every page.

### Fixed
- **Completed BM/MY Translation Pockets:** Translated Prep Kit labels, Call & Scripts subheaders, Momentum Behavioral Science cards, and Roleplay Dojo channel pills.
- **Dead CSS Strip & Tour Sync:** Removed leftover `[data-runner]` CSS rules and updated Guided Tour copy to the 5-tab Top Dock.

*Under the Hood:* Added `src/ui/zen-call-cockpit.ts`, expanded `src/data/objections.ts`, and added `src/__tests__/wave16-v71.test.ts`.

---

## Patch v7.0.0 (2026-12-30) - "Momentum Zen Launchpad (10s Focus Gate) & Chrome New-Tab Extension"

### New & Improved
- **Momentum-Style Zen Launchpad:** Calm full-bleed Malaysian nature backdrops (Mulu Pinnacles Mist, Kinabalu Dawn, Cameron Mossy Forest, Langkawi Midnight, or custom uploaded photo), giant centered clock, greeting, editable *"What is your main goal for today?"*, 25-min Focus Pomodoro timer, collapsible corner `Today's Tasks` popover, and daily EN/BM/MY quotes.
- **10-Second Productive Friction Gate:** **`Start 25-Min Call Run`** launches immediately, while **`Skip to Today Dashboard`** unlocks after a 10-second countdown to reward calm action over busywork. Toggleable in Settings and re-enterable anytime via the **`Zen`** button on `Today`.
- **Chrome / Edge New-Tab Extension (`chrome-extension/`):** Zero-permission 2-file extension ready to load unpacked whenever you want every `Ctrl+T` new tab to open Daybook live.

*Under the Hood:* Added `src/services/zen.ts`, `src/ui/zen-launchpad.ts`, `src/styles/v7-zen.css`, `chrome-extension/`, and `src/__tests__/wave15-zen.test.ts`.

---

## Patch v6.4.1 (2026-12-30) - "Harmonized Studio Themes, BM Command Palette, First-Win Momentum & Runner Removal"

### New & Improved
- **Theme-Harmonized Studio Accents:** Studio now shifts `--accent`, `--cta-bg`, and soft surface tint per module (Playbooks Amber, Frameworks Indigo, Roleplay Rose, Momentum Emerald) so every inner button, timer, and tab matches harmoniously.
- **Momentum First-Win Quest & Permanent Competence Milestones:** Replaces the empty zero-state with a Day-1 Warmup Quest and 5 permanent milestones that never reset even if a streak breaks.

### Fixed
- **Removed Runner Vision:** Trimmed Runner Vision completely from `game-feel.ts`, `settings.ts`, `shell-events.ts`, and `app.ts`.
- **Search Pill Wrap & Deeper BM Translation:** Fixed `"Cari..."` pill wrapping and translated the `Ctrl+K` Command Palette, Momentum page, and Roleplay Dojo headers into BM.

---

## Patch v6.4.0 (2026-12-30) - "Compact Top Dock, Schedule Modal Fix, Studio Learning Themes & JPOS Handoff"

### New & Improved
- **Studio Distinct Learning Color Themes:** Studio now has its own dedicated Learning & Practice Space tint and per-module color identities: **Playbooks** (Warm Amber), **Sales Frameworks** (Scholar Indigo), **Roleplay Dojo** (Coral), and **Momentum** (Emerald).
- **JPOS Quotation Summary Handoff:** Inside Fact-Find & Lead Dossier, a dedicated proposal card guides you to **Create Quotation Summary in JPOS -> Send to Client**, with 1-click **Copy Brief for JPOS**, 2-step checkboxes, and live `JPOS Draft` / `JPOS Sent` badges in Pipeline.
- **Scout Clear History:** Added a **Clear** button right next to recent Scout area pills.

### Fixed
- **Top Dock Overflow & Clipping:** Removed duplicate date pill and unused Runner Vision flame icon, stacked `v6.4.0` neatly under `Daybook`, stacked `Rookie | Pro` above `EN | BM | MY`, and scoped `Rookie | Pro` to `Today` so Palette & Settings never clip off-screen and Scout never remaps unnecessarily.
- **Schedule Booking Modal Contrast:** Fixed floating transparent modal container by using `.modal-card` with proper surface background and crisp readable labels.

*Under the Hood:* Added `src/__tests__/wave14-v64.test.ts` integration tests.

---

## Patch v6.3.0 (2026-12-30) - "Full-Screen Schedule (@event-calendar/core), Custom Time-Blocks & Audio Audit"

### New & Improved
- **5th Top Dock Tab (`Schedule`):** Full-screen interactive Week, Day, Month, and Agenda calendar powered by MIT open-source **`@event-calendar/core`** (lazy-loaded), inheriting all 12 Daybook palettes cleanly.
- **Custom Personal & Agency Time-Blocks (Dexie v5):** Book your own `Call Block / Power Hour`, `Agency / Training`, `Client / Custom Meeting`, or `Personal / Busy` slots right alongside auto-synced Lead Appointments. Click any time slot to book, drag-and-drop to reschedule, resize blocks, export `.ics`, and sync automatically in JSON backups.
- **Upgraded `Today` Mini-Calendar:** Now displays custom time-blocks alongside lead appointments plus a 1-click **`Full Screen ->`** expand button.

### Fixed
- **Audio Notification Audit:** Removed noisy mundane UI button clicks. Daybook now plays crisp, intentional sound only when a meaningful outcome happens (logged call, saved block, booked appointment, closed client, or daily goal).

*Under the Hood:* Installed `@event-calendar/core`, upgraded Dexie to `v5` with `events` table, added `src/services/schedule.ts`, `src/ui/schedule.ts`, and `src/__tests__/wave13-schedule.test.ts`.

---

## Patch v6.2.0 (2026-12-30) - "Full-App EN / BM / Manglish UI Translation"

### New & Improved
- **Full-Website Language Toggle (`EN` | `BM` | `MY`):** Switching language on the Top Dock or in Settings now translates the entire Daybook interface (Top Dock, Rookie & Pro Dashboards, Scout HUD, Capture Workbench, Pipeline, Full-Page Lead Dossier, Insights, Drawer & Fact-Find, Studio, and Settings) in sync with all call and WhatsApp scripts.
- **Natural Malaysian Copy:** Crafted everyday Bahasa Malaysia and grounded Manglish labels with zero robotic translation and zero em dashes.

*Under the Hood:* Added `src/services/i18n.ts` and `src/__tests__/wave12-i18n.test.ts`.

---

## Patch v6.1.0 (2026-12-30) - "Full-Page Lead Dossier, Call & Objection Insights, True Rookie Mode & Scout Fixes"

### New & Improved
- **Visible Top-Dock Controls & 3 Surface Styles:** Moved `Rookie | Pro` and `EN | BM | MY` toggles directly onto the Top Dock bar; upgraded Container Style to **Crisp Hairline**, **Tactile Card**, and **Frosted Glass**.
- **True `Rookie Simple` Mode:** Strips `Today` down to 2 centered focus panels (`Your Next Lead` + `Today's Simple Target`) so rookies have one clear action at a time.
- **Full-Page Pipeline Lead Dossier + Auto Side Drawer:** Clicking a lead inside Pipeline opens a 2-column Full-Page Dossier with Call Note & Objection Logger, Saved Fact-Find Snapshot, Call Timeline, and Category Benchmark. Moving to another tab docks that lead into the Side Drawer automatically.
- **Auto-Compiled Pipeline `Insights` Tab:** Automatically tracks Called vs. Uncalled by category, ranks Top Recurring Objections, and compiles prospect quotes/notes.
- **Explicit Fact-Find Save State:** Added live `Auto-saved to Pipeline` indicator, explicit `Save Fact-Find to Pipeline` button, and compact Fact-Find pills directly on Pipeline rows.

### Fixed
- **Scout Map HUD:** Categories auto-collapse on Search Area, bottom category clicks preserve scroll position instead of jumping to top, and the floating Scout panel can now be dragged to reposition (with 1-click Reset).

*Under the Hood:* Added `src/services/analytics.ts`, `src/ui/lead-dossier.ts`, `src/ui/dashboard-rookie.ts`, and Wave 11 tests.

---

## Patch v6.0.0 (2026-12-30) - "Global Language Lock, Teaching-First Prep Kit, Realistic FNA & Rookie/Pro Mode"

### New & Improved
- **Global Script Language Lock (`EN` | `BM` | `Manglish`):** Standardizes 100% of Walk-In, Gatekeeper, PIC, WhatsApp, Ghosting, Warm Referral Ask, and Tactical Coach Whispers to one clean language everywhere.
- **1-Click `Rookie Simple` vs `Pro Cockpit` Mode:** Switch in Settings or the Top Dock Palette menu between a calm 3-panel Rookie view and the full Pro instrument panel.
- **Chronological Inspector Flow & Teaching-First Prep Kit:** Reordered the Lead Inspector to **`1. Prep Kit` -> `2. Call & Scripts` -> `3. Fact-Find` -> `4. Edit`**, upgraded Prep Kit to teach the Core Mental Model + psychological *Why It Works* + 1-click **Drill in Dojo**.
- **Realistic Malaysian Fact-Find:** Expanded income brackets (`RM1.5k-2.5k` through `RM20k+` + Custom RM), comfort budget from `RM80-150`, Age Band, Smoker, Health Status, #1 Priority, and 1-click **Copy Summary**.

### Fixed
- **Zero-Error Inline `Paste & Fill`:** Replaced browser-blocked `navigator.clipboard.readText()` with an instant inline `Ctrl+V` dropzone showing a live preview of blank fields to fill.
- **CSS De-Bloat:** Pruned retired `v3.8` Bento and Map-Workspace blocks from `src/style.css`.

*Under the Hood:* Extended `FactFindSchema`, `BackupUiPrefsSchema`, and added Wave 10 tests.

---

## Patch v5.3.0 (2026-12-30) - "Daybook Custom Logo & Full-Width Settings Command Center"

### New & Improved
- **Custom Daybook Logo:** Replaced the placeholder `DB` text emblem with your custom frosted-glass compass/target logo across the Top Dock, browser tab favicon, Apple touch icon, and PWA manifest.
- **Full-Width 2-Column Settings Command Center:** Unified all controls in one clean 2-column cockpit: Advisor Profile & Goals, 12-Palette Appearance Studio, Hairline/Bento switcher, Workday Hours, Tactile Audio (with Test Click), Runner Vision, 5 Cockpit Plug-In Chips, Version & Force Refresh, Portability Backups, Leader Packs, and PDPA Shared-PC Wipe.

---

## Patch v5.2.0 (2026-12-30) - "Auto-Update Detector, Force Refresh & Daybook Repo Migration"

### New & Improved
- **Auto-Update Detector & Force Refresh:** Automatically polls `version.json` (bypassing SW/CDN caches) on boot, every 5 minutes, and on tab focus. When a newer build is deployed, displays an **Update Ready -> Refresh Now** banner that clears stale service worker caches and reloads cleanly while preserving 100% of local IndexedDB leads and settings.
- **1-Click Force Refresh:** Accessible from the Patch Notes modal and `Ctrl+K`.
- **Renamed Repository to `daybook`:** Cleanly migrated GitHub repo and Pages deployment to `JackReaperz/daybook`.

---

## Patch v5.1.0 (2026-12-30) - "Daybook Rebrand & 12 Open-Source Dark/Light Palettes"

### New & Improved
- **Daybook Rebrand:** Updated the visible app brand (`DB · Daybook`), browser title, and PWA manifest to **Daybook** for a discreet, sellable daily planner identity.
- **12 Open-Source Dark & Light Palettes:** Expanded the Palette Picker into grouped **Dark (7)** and **Light (5)** palettes featuring **Flexoki**, **Catppuccin**, **Rosé Pine**, **Kanagawa Wave**, **Nord Polar**, **Everforest**, **Icon Legacy Teal**, and **Swiss Crisp**, each with live 3-color swatches.

---

## Patch v5.0.1 (2026-12-30) - "Red-Team Hardening, Bundle Code-Splitting & Automated Security Tests"

### Fixed
- **Eliminated Document Click Listener Leak:** Bound the Theme popover outside-click handler once globally so rerenders never accumulate stale listeners.
- **Blocked CSV Formula Injection & Schema Drift:** Neutralized leading `=`, `+`, `-`, and `@` cells on CSV export and synced CSV import validation dynamically with all 23 categories and 8 stages (`client` included).
- **Fixed 6-Week Month Calendar Clipping:** Expanded the embedded calendar grid to 42 cells so Day 30/31 never disappear on Saturday/Sunday-start months.
- **Stopped Rogue Roleplay Timer & Preserved Scroll:** Leaving Studio now stops the 3:00 timer automatically, and soft rerenders preserve scroll position.
- **Network-First PWA Navigation:** Upgraded `public/sw.js` to network-first for HTML pages so new releases load cleanly.

### Quality of Life
- **Full UI Prefs Portability in JSON Backups:** Theme preset, Hairline/Bento geometry, Workday Hours, and Cockpit Chips now travel inside your JSON backup file.
- **Inline Workday Hours Editor & Clickable Stage Badges:** Replaced `window.prompt()` with an inline time-picker popover and wired Today's stage badges directly into Pipeline filters.

*Under the Hood:* Lazy-loaded `driver.js` and `sortablejs`, configured Vite `manualChunks` (`vendor-data`, `vendor-charts`, `vendor-ui`), and added automated Security Fuzz & Schema-Sync Contract tests (`src/__tests__/security-contracts.test.ts`).

---

## Patch v5.0.0 (2026-12-30) - "Diegetic Game-Designer Cockpit (Inline Calendar, Workday Watch & Route Clipboard)"

### New & Improved
- **Zero-Context-Switch Calendar (Celia Hodent UX Law):** Removed the detached Calendar tab. Embedded a live **Calendar & Schedule** directly on `Today` next to your Focus Dossier, plus an **Inline Quick-Book Strip** inside the Lead Inspector Drawer so you can lock an appointment mid-call without ever leaving your script.
- **Customizable Workday Chronometer (Metro 2033 Watch):** Live clock, Malaysian date, configurable Start/End workday hours (`09:00-18:00`), `% elapsed` progress bar, and time remaining paired with your daily call quota.
- **Visual Route Clipboard (Metro 2033 Clipboard):** Upgraded `Today's Route` into a connected vertical mission timeline (`Stop 01` -> `+1.4 km · ~4 min` -> `Stop 02`) with a mission progress bar, active objective highlight, and physical **VISITED** stamps.
- **Diegetic Lead Intelligence (Dead Space + Outer Wilds + Disco Elysium):** Added urgency-coded **RIG spines** on dossiers, `? Phone` / `? PIC` / `? Email` **Intel Gap chips**, and a 1-line contextual **Tactical Coach Whisper** (`VOSS`, `CHALLENGER`, `SANDLER`, `COMPOSURE`).
- **Anti-Burnout Feedback Loops & Modularity (Hades + Balatro + Mirror's Edge + NieR):** Added **Rejection Armor** cycle tracking, **Flow Combo (`x2`, `x3`...)** with escalating Web Audio pitch ticks, 1-click **Runner Vision** focus mode (flame icon in Top Dock), and **Cockpit Plug-In Chips** inside the Palette menu to toggle `Today` modules on/off.

*Under the Hood:* Added `src/services/game-feel.ts`, `src/styles/v5-diegetic.css`, and Wave 9 unit tests.

---

## Patch v4.1.0 (2026-12-30) - "5-Theme Selector, Appointments Calendar, Resizable Scout HUD & Email Outreach"

### New & Improved
- **5-Theme Selector & Container Geometry Toggle:** Switch live from the Top Dock palette menu between **Icon Legacy Teal**, **Obsidian Brass**, **Midnight Slate**, **Warm Paper**, and **Swiss Crisp**, plus toggle **Architectural Hairline** (sharp 4px flat dividers) vs **Soft Bento** (rounded cards).
- **Sharper Open-Source Typography:** Switched to `Space Grotesk` (headings), `DM Sans` (body/tables), and `JetBrains Mono` (phones/dates/timers).
- **Full-Width Layout & Resizable Scout Rail:** Reclaimed 100% full viewport width across all pages and added a drag-to-resize handle + 1-click **Reset Width** button to the Scout Map rail.
- **Today's Date & Built-In Appointments Calendar:** Added a live Malaysian date chip in the Top Dock and a dedicated **Calendar** page with monthly grid, daily agenda, inline scheduling, and `.ics` download.
- **8 More Malaysian Categories + Landline/Email Lane:** Added *Hardware / Reno*, *Bakery / Cafe*, *Furniture / Interior*, *IT / Computer Shop*, *Printing / Signage*, *Logistics / Courier*, *Laundry / Car Wash*, and *Pet Shop*, plus 1-click pre-written **Send Email** (`mailto:`) and a **Predictive Next-Move Strip** on Pipeline.

### Fixed
- **Zero-Flash Sound Toggle & Audible Tactile Audio:** Fixed the map flash when toggling mute by updating the icon in-place, and boosted Web Audio click feedback with `AudioContext.resume()` across primary dock/button actions.
- **Simpler Capture Workbench Language:** Simplified Capture headings and instructions into plain everyday English.

*Under the Hood:* Added `src/services/theme.ts`, `src/ui/calendar.ts`, and Wave 8 unit tests.

---

## Patch v4.0.0 (2026-12-30) - "Floating Top Dock, Warm Editorial Craft & Full-Bleed Scout HUD"

### New & Improved
- **Floating Top Pill Dock (Zero Left Sidebar):** Removed the permanent 228px left sidebar completely and replaced it with a centered frosted-glass **Floating Top Dock** (`Today` · `Scout` · `Pipeline` · `Studio`), plus a floating bottom pill dock on mobile.
- **Warm Desk Paper & Smoked Obsidian & Brass Design System:** Replaced the generic grey/slate admin look with `Fraunces` editorial serif headings, `Plus Jakarta Sans` UI, `JetBrains Mono` metrics/timers, **Warm Desk Paper** (`#F4F1EA` / `#FFFDF9` / Deep Forest Teal `#0D4A43` / Burnished Amber `#C26D1F`) in Light mode, and **Smoked Obsidian & Brass** (`#121110` / `#1B1917` / Warm Brass Gold `#E5A93C` / Jade `#34D399`) in Dark mode.
- **Today Morning Briefing Stage:** Editorial greeting header, physical **Index Card Focus Dossier** with live opening line and 3 peeking up-next cards, **Daily Rhythm** momentum & funnel column, and **Quick Drop** 3-second capture card.
- **Full-Bleed Scout Map HUD:** Edge-to-edge interactive map with a floating frosted-glass search/results rail and bottom-right legend, plus 1-click switching to the 2-column **Capture Workbench** (Smart Paste · Warm Market · CSV).
- **Studio Hub & Floating Inspector Drawer:** Unified **Playbooks**, **Printed-Manual Frameworks**, **Roleplay Dojo** (with big monospace `03:00` timer), and **Momentum** under one calm **Studio** sub-dock, paired with a floating rounded **Lead Inspector Drawer**.

*Under the Hood:* Split the v4 styling into modular `src/styles/` sheets (`v4-tokens.css`, `v4-shell.css`, `v4-views.css`), introduced `src/ui/studio.ts`, and refactored `src/app.ts` cleanly under 500 lines.

---

## Patch v3.8.0 (2026-12-30) - "Spatial Architecture Redesign, Bento Dashboard & B2C Playbooks"

### New & Improved
- **Grouped Mental-Workspace Navigation:** Reorganized the sidebar into **Daily Work** (`Dashboard`, `Territory Map`, `Capture & Import`, `Pipeline`), **Practice & Growth** (`Playbooks`, `Roleplay Dojo`, `Momentum`), and **System** (`Settings`).
- **12-Column Asymmetric Bento Dashboard:** Replaced uniform boxes with an actionable command grid featuring a live opening-script **Focus Now** hero, **Today's Pulse**, **Hot & Due Today**, **Pipeline Funnel**, and an embedded **Quick Capture** (Warm + Smart Paste) card.
- **Full-Bleed Territory Map & Unified Capture Workbench:** Promoted the map to a dedicated full-height page with a compact category dropdown so the results list gets 2x vertical space, and combined Smart Paste, 3-Second Warm Market, and CSV/Manual Import into one balanced 2-column page (zero empty tabs).
- **Upgraded Pipeline Table:** Added clickable column-header sorting with arrows, **inline stage dropdowns** per row, and a **Flat | By Area | By Stage** grouping switch while preserving the Kanban Board.
- **B2B + B2C Playbooks & Standalone Roleplay Dojo:** Added 5 Malaysian **B2C** personal Takaful playbooks (Young Professional, New Parents / Family Hibah, Homebuyer MRTT vs MLTT, Corporate Medical Top-Up, Warm Friend / Referral) in BM/English/Manglish, moved **Buddy Roleplay Dojo** to its own standalone space with new **Face-to-Face / Cafe** drills, and rebuilt **Sales Frameworks** as high-contrast editorial reading cards.

### Fixed
- **High-Contrast Reading Palette:** Upgraded both Light and Dark mode text contrast and replaced muddy colored framework boxes with clean neutral cards and crisp `3px` left accent borders.

*Under the Hood:* Refactored routing, pipeline sort/group utilities, and B2C playbook data with Wave 7 tests.

---

## Patch v3.7.0 (2026-12-30) - "Momentum Evidence Page, Marker Clustering, Tactile Sound & 30s Tour"

### New & Improved
- **Dedicated Momentum & Evidence Page:** A full proof-of-work view with an **84-day GitHub-style Activity Heatmap**, a **7-day Chart.js call volume bar chart**, Longest Streak & conversion ratios, and the behavioral psychology behind consistency (Valley of Disappointment, Evidence-Built Confidence, and Sunday Freeze).
- **Clickable 7-Day Momentum Strip on Dashboard:** Glance-and-Go agents see their week (`M T W T F S S`) in half a second; Evidence-Stackers tap it to open the full Momentum page.
- **Map Pin Clustering & Dark-Mode Tile Harmony:** Integrated open-source `leaflet.markercluster` to cluster dense KL/Selangor results into crisp numbered badges, plus Dark Mode tile harmonization so the map fits obsidian dark mode seamlessly.
- **Tactile Sound, Earned Confetti & 5-Second Undo:** Added muteable Web Audio micro-clicks, `canvas-confetti` celebrations exclusively on real revenue milestones (Appointment Booked, Closed Client, Daily Goal Hit), `motion` spring pop-ins, and a 5-second **Undo** button inside delete toasts.
- **Interactive 30-Second Guided Tour:** Powered by `driver.js`, highlighting the Focus Cockpit, 7-Day Momentum Strip, `Ctrl+K` Command Bar, Area Map, and Playbooks live on screen.

*Under the Hood:* Integrated open-source `motion`, `driver.js`, `canvas-confetti`, `leaflet.markercluster`, and tree-shaken `chart.js` with Wave 6 tests.

---

## Patch v3.6.0 (2026-12-30) - "Editorial SaaS Craft (Attio & Linear Design System)"

### New & Improved
- **True Neutral Light & Obsidian Dark Palettes:** Replaced the developer-template navy + neon cyan theme with Linear/Raycast-grade neutral obsidian (`#09090b` / `#111113`) in Dark mode and crisp `#fafafa` / `#ffffff` surfaces in Light mode, paired with alpha hairline borders and high-contrast monochrome primary buttons.
- **Recessed Segmented Controls:** All workspace and drawer tab bars now use recessed tracks with elevated floating active pills (Attio / Linear style).
- **Flat Hairline Metric Strip:** Replaced 4 separate boxed KPI cards on Dashboard with 1 unified surface divided by 1px vertical hairlines and `tabular-nums` alignment.
- **Topbar Command Search Pill & Frosted Glass:** Added a recessed `Search leads or jump...  Ctrl K` pill in a translucent blurred topbar.

### Quality of Life
- **Calm Sentence-Case Typography:** Removed ALL-CAPS label clutter across tables and sections, tightened heading letter-spacing, and added refined keyboard focus rings.

*Under the Hood:* Ground-up CSS token and surface hierarchy rewrite in `src/style.css`.

---

## Patch v3.5.0 (2026-12-30) - "Warm Market, 1-Tap Fact-Find, Referrals & Buddy Roleplay Dojo"

### New & Improved
- **3-Second Warm Market & Referral Rapid Entry:** New tab under `Find Leads` lets you pick a life-event trigger (`New Baby`, `Just Married`, `New House`, `New Business`, `Job Change`, `Parents Aging`, `Catch-Up`), type a name, hit Enter, and copy a natural Malaysian warm opener.
- **1-Tap Mid-Call Fact-Find (FNA) Tab in Lead Drawer:** Tap-first chips for Dependants, Monthly Income/Overhead to Protect, Existing Coverage, Comfort Budget, Decision Maker, and 3-Point Closing Readiness (`Gap Agreed`, `Budget Cleared`, `Decision Maker Aligned`) so you can capture discovery mid-call without typing.
- **Closed Client Stage & 14-Day Referral Loop:** Moving a lead to `Closed Client` automatically schedules a 14-day Policy Delivery & Referral check-in, tracks Submission Status (`Submitted`, `Pending Medical`, `Approved / In-Force`), includes a Warm Referral Ask script, and adds a 1-tap `+ Add Referral` form linked to `referredBy`.
- **Interactive Buddy Roleplay Dojo:** New tab inside `Playbooks` with a clear 4-step guide for 15-minute Buddy Sessions, 6 Malaysian scenarios, a live 3:00 timer, Self vs. Buddy 1-5 rubric scoring across 5 observable skills, an auto-debrief naming the #1 weakest skill to drill next, and a Senior Agent Live Coaching checklist.

*Under the Hood:* Upgraded Dexie to schema v4 (`referredBy`, `lifeEvent`, `fna`, `submissionStatus`, and `client` stage) with Wave 5 tests.

---

## Patch v3.4.0 (2026-12-30) - "Zero-Doubt Field Polish"

### New & Improved
- **Smart Landline vs. Mobile Detection:** Automatically separates Malaysian `01X` mobile numbers (WhatsApp ready) from `03/04/05/07/08/09` landlines so you never tap a broken WhatsApp link on a clinic landline.
- **First Win in 2 Minutes Strip:** First-time users with 0 leads get a clear 3-step launchpad on the Dashboard (`Set Profile` -> `Auto-Find Leads` -> `Find Missing Phones`).
- **Zero Dead-End Action Chaining:** Starting a 10-Call Sprint with 0 phone-ready leads now guides you straight into `Find Missing Phones` or `Auto-Find Local Leads` in 1 tap.
- **Sprint Mindset Cue & Quick Call Note:** Shows a calm pre-dial reminder (*"Your only goal is a 15-minute appointment, not selling a policy on the phone"*) plus a 1-line Quick Call Note saved with every outcome.
- **Mobile Direct-Paste Fallback in Find Missing Phones:** Includes an inline paste box so iPhone/Android Safari users never get blocked by browser clipboard permissions.
- **Mark Stop Visited in Today's Field Route:** Cross off completed shop-lot visits directly on each route card.
- **Pipeline Sort & Leader Conversion Ratios:** Sort Pipeline by `Newest`, `Follow-Up Due`, or `Fewest Calls`, and track `Call -> PIC %` and `PIC -> Appt %` inside the 1-tap WhatsApp Scorecard.

### Fixed
- **Fixed `"Dr. Tuan/Puan"` Script Bug:** English scripts now fall back cleanly to `"Doctor"` or `"there"` when PIC Name is empty, and never duplicate `"Dr. Dr."`.
- **Industry Challenger Hooks Across All 3 Tones:** Clinic overhead, dental hand-injury, law billable-hours, pharmacy dispensing, and F&B payroll hooks now carry through in `BM`, `English`, and `Manglish`.

### Quality of Life
- **Plain-English De-Jargon Pass:** Replaced technical jargon (`OSINT`, `Rapid Enrich Triage`, `Export/Import JSON`, `Overpass API`) with plain everyday labels (`Research This Business`, `Find Missing Phones`, `Backup / Restore`, `Area Map Search`).

*Under the Hood:* Added Wave 4 tests for landline/mobile detection, tone-safe script placeholders, industry hooks, and leader conversion ratios.

---

## Patch v3.3.0 (2026-12-30) - "Battlecard Playbooks, Field Route, Rapid Enrich & Command Bar"

### New & Improved
- **4-Card Battlecard Playbooks Hub:** Replaced the oversized single-script editor with a dense 2x2 Battlecard grid showing all 5 Malaysian field moments at once: **Physical Walk-In Direct Approach** (Voss + Sandler), **Phone Gatekeeper + PIC** (SPIN), **WhatsApp First Touch** (Challenger), and **Ghosting Revival** (Voss No-Oriented Question), with inline customization whenever you want to tweak wording.
- **Dedicated Sales Frameworks Tab:** Deep-read Malaysian Takaful field guide preserving the authentic edge of **The Challenger Sale**, **SPIN Selling**, **Sandler Selling System**, and **Tactical Empathy (Chris Voss)**.
- **1-Tap `BM` / `English` / `Manglish` Switcher:** Smart per-category defaults (`Law Firm` & `Accounting` -> `EN`; `Clinic` & `Pharmacy` -> `BM`; `Salon`, `Retail`, `Gym` -> `Manglish`) with 1-tap mid-call switching in both Playbooks and the Lead Drawer.
- **Rapid Enrich Triage (`M` / `V` / `X` / `K`):** Turns un-enriched OSM leads into a 10-second assembly line: press `M` to open Google Maps, copy the panel, press `V` to auto-paste phone/address and advance, or `X` to mark Dead.
- **Today's Field Route (`Waze` + `Google Maps`):** Pure client-side nearest-neighbour route planner for your Appointed + Follow-Up stops (with an optional `Include Cold Walk-Ins` toggle) and 1-tap Waze & Google Maps launch buttons.
- **Global `Ctrl+K` Command Palette & `J/K` Drawer Shortcuts:** Jump to any lead, launch a 10-Call Sprint, open Rapid Enrich or Field Route, or copy your WhatsApp Scorecard straight from the keyboard.
- **Sunday Streak Freeze:** Automatically protects your calling streak on Sundays without losing momentum.

*Under the Hood:* Extracted overlay launchers into `src/ui/app-overlays.ts`, added Haversine nearest-neighbour routing (`src/services/route.ts`), and added Wave 3 unit tests.

---

## Patch v3.2.0 (2026-12-30) - "Power-Hour Sprint, Leader Scorecard & Compliance Guard"

### New & Improved
- **Power-Hour 10-Call Sprint Mode:** Launch a focused calling sprint from the Dashboard that serves 1 phone-ready lead at a time with live progress, 1-tap `No Answer -> Intro WA`, live objection rebuttals, and automatic advance on outcome log.
- **Daily Call Habit Ring & Calling Streak:** Tracks today's dials against your configurable daily call goal plus your consecutive calling streak right on the Dashboard.
- **1-Tap WhatsApp Leader Scorecard:** Copies a formatted daily/weekly activity summary (`Calls Today`, `7d Calls`, `PICs Reached`, `WA Sent`, `Appointments vs Goal`, `Streak`) ready for agency WhatsApp groups.
- **Agency Leader Team Packs:** Export Playbook-Only Packs (scripts with zero personal leads) or sanitized Territory Packs (stages reset to `Cold`, personal notes and DNC leads stripped) for instant onboarding of new agents.
- **1-Click Paste & Enrich in Drawer:** Highlight and copy a Google Maps listing, click **Paste & Enrich** in the Drawer, and auto-fill any blank phone, email, address, area, or website on the active lead.
- **Live Objection Chips & SSM/Director OSINT:** Tap 4 common Malaysian Takaful objections mid-call for instant BM/EN rebuttals, plus a 1-click `Sdn Bhd / Director` Google search link.
- **Territory Sweep History & Nearby Walk-Ins (1 km):** Records swept towns on the map so you avoid re-scanning the same patch, and adds a 1-click `Walk-Ins (1km)` jump from any geocoded lead.
- **PDPA Do-Not-Call (DNC) Lock & Shared-PC Wipe:** Lock opted-out leads to disable Call/WhatsApp and exclude them from queues and territory exports, plus a 1-click **Wipe Local Data** button in Settings for shared office computers.

### Quality of Life
- **Mobile Sticky Call Bar:** Keeps `Call`, `WA`, and `Next ->` pinned in thumb reach at the bottom of the mobile Lead Drawer.
- **Backup Reminder:** Gently reminds you on the Dashboard when you have 10+ local leads without a JSON backup in the past 7 days.

*Under the Hood:* Upgraded Dexie to schema v3 (`doNotCall`, `dailyCallGoal`, `lastBackupAt`, and `sweeps` table) with Wave 2 unit and integration test coverage.

---

## Patch v3.1.0 (2026-12-30) - "Call-First Cockpit & Zero-Flicker Map"

### New & Improved
- **3-Tab Call-First Slide-Over Drawer:** Opening any lead now lands directly on **Call & Scripts** (zero scrolling past Latitude/Longitude during a live call), with dedicated **Prep Kit** and **Edit Details** tabs.
- **1-Tap Call Outcomes & Real Follow-Up Scheduling:** Log `No Answer (+2d)`, `Gatekeeper (+1d)`, `PIC Spoke (+2d)`, `WA Sent (+2d)`, `Booked Appt`, or `Not Interested` in one click. Every tap records a timestamped call entry, updates the stage, and schedules `nextFollowUpAt`.
- **Power-Dialer Prev/Next & `Esc` Shortcut:** Blitz through your call list directly from the Drawer header without clicking back to the Pipeline table, and press `Esc` anytime to close drawers or modals.
- **True 1-Click Auto-Find:** Clicking **Auto-Find Leads** on the Dashboard now automatically picks your highest-scoring unworked category and executes the OpenStreetMap search immediately.
- **Pipeline Bulk Actions & Phone Filter:** Filter by `Phone Ready` vs `Needs Phone`, tick multiple leads, and bulk-mark `Dead` or delete in one shot.
- **In-App Patch Notes & Version Badge:** Click the `v3.1.0` pill in the sidebar or top bar anytime to confirm which build is loaded and read the full patch log.

### Fixed
- **Zero Map Flicker:** Leaflet now mounts once per visit and updates only the pin/radius layer group when toggling categories or moving your pin, preserving your zoom and pan.
- **Drawer + Map Collision:** Opening the Lead Drawer on `Find Leads` now overlays cleanly and triggers `invalidateSize()` so map tiles never leave grey strips.
- **Persisted Prep Kit Checkmarks:** Checking off ranked SPIN/LAER/Challenger questions now saves directly to IndexedDB instead of resetting when you save notes or switch stages.

### Quality of Life
- **Mobile JSON Sync Buttons:** Export and Import JSON icons stay visible on mobile top bars so PC-to-phone transfers take one tap.

*Under the Hood:* Upgraded Dexie to schema v2 (automatic backward-compatible upgrade), dynamically code-split Leaflet (~150 kB trimmed from initial boot), and added end-to-end workflow + version-sync integration tests.

---

## Patch v3.0.2 (2026-12-30) - "Territory Split-Map, Focus Window & Google Maps Smart Paste"

### New & Improved
- **Full-Height Split-Pane Territory Map:** Replaced the thin landscape strip with a 2-column workspace (left controls + scrollable lead cards, right full-height Leaflet map). Clicking any card flies the map directly to its pin.
- **Do This Next Focus Window:** Dashboard now highlights your single highest-priority next action (Scheduled Follow-Up -> PIC/Gatekeeper -> Ready-to-Call Cold -> Needs-Phone Cold -> Auto-Find) with 1-click actions and Skip.
- **Playbook & Script Studio:** Expanded to 9 Malaysian industry playbooks (`clinic`, `dental`, `lawfirm`, `accounting`, `pharmacy`, `salon`, `restaurant`, `retail`, `other`) with a split-screen Live Preview rendered against your real leads.

### Fixed
- **Google Maps Raw Highlight Smart Paste:** Strips Maps UI chrome (`Overview`, `Directions`, `Share`, `Your Maps history`), ratings, hours, and Plus Codes while cleanly extracting `wa.me/60...` phone numbers, `Lor`/`Jalan`/`Wilayah Persekutuan` addresses, and exact neighbourhoods without false-matching `law` inside `Melawati`.
- **Automated Name-Based Google Maps Links:** Clicking Google Maps now searches `<Business Name> <Area>` directly instead of dropping a blank lat/lng pin.
- **Collapsed Sidebar Alignment:** Fixed the 64px collapsed icon rail so the brand mark never clips off the left edge.

---

## Patch v3.0.1 (2026-12-29) - "Responsive Offline CRM & Portable Backups"

### New & Improved
- **PC + Mobile CRM:** Light mode default + Dark mode toggle, collapsible sidebar, mobile bottom nav, `Fuse.js` typo-tolerant search, and `SortableJS` drag-and-drop Kanban board.
- **PC-to-Phone Portability:** 1-tap JSON Backup Export and Valibot-validated JSON Import/Merge, plus RFC-4180 CSV Column-Mapper Import and Export.
- **Offline Contact & Calendar Exports:** Pure client-side `.vcf` and `.ics` generators inside the Lead Drawer.

---

## Patch v3.0.0 (2026-12-29) - "Lead Machine v3 Foundation"

### New & Improved
- **Offline-First Vite + TypeScript PWA:** Built on Dexie IndexedDB, Valibot, `libphonenumber-js`, and an automated PDPA + code-hygiene verification gate.
- **Migrated Takaful Knowledge Base:** 15 Malaysian business categories with closing-probability scores, 7 pipeline stages, BM/EN scripts, and 9 SPIN/LAER/Challenger Meeting Prep Kits with zero em dashes.

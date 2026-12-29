# Lead Machine v3 - Patch Notes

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

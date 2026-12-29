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

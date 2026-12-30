import 'driver.js/dist/driver.css';
import { driver } from 'driver.js';

export function startGuidedTour(): void {
  const steps = [
    {
      element: '.focus-hero',
      popover: {
        title: '1. Zero-Decision Focus Cockpit',
        description:
          'Never wonder who to call next. Lead Machine automatically puts your highest-priority follow-up, cold call, or phone enrichment right here.',
      },
    },
    {
      element: '#dash-week-strip',
      popover: {
        title: '2. Your 7-Day Momentum Strip',
        description:
          'Glance at your week in half a second, or click it to open your dedicated Momentum & Evidence page with a 90-day heatmap and conversion proof.',
      },
    },
    {
      element: '#top-cmd-k',
      popover: {
        title: '3. Instant Command Bar (Ctrl+K)',
        description:
          'Jump to any lead, start a 10-Call Sprint, open Today\'s Field Route, or copy your WhatsApp Scorecard without hunting through menus.',
      },
    },
    {
      element: '[data-nav="find"]',
      popover: {
        title: '4. Find Leads (Map, Warm Market, Smart Paste)',
        description:
          'Pull real Malaysian businesses from the clustered Area Map, brain-dump Warm Market contacts in 3 seconds each, or paste raw Google Maps listings.',
      },
    },
    {
      element: '[data-nav="templates"]',
      popover: {
        title: '5. Playbooks, Frameworks & Buddy Roleplay',
        description:
          'Flip between Walk-In, Phone, and WhatsApp Battlecards in BM/EN/Manglish, study Challenger/SPIN/Sandler/Voss, or run a timed 15-minute Buddy Roleplay.',
      },
    },
  ].filter((step) => Boolean(document.querySelector(step.element)));

  if (steps.length === 0) return;

  const tour = driver({
    showProgress: true,
    animate: true,
    overlayOpacity: 0.55,
    steps,
  });

  tour.drive();
}

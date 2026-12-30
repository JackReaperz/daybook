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
      element: '[data-nav="map"]',
      popover: {
        title: '4. Dedicated Territory Map & Capture Workbench',
        description:
          'Sweep Malaysian areas on the full-bleed Territory Map, or jump to Capture & Import for Smart Paste, 3-second Warm Market entry, and CSV imports.',
      },
    },
    {
      element: '[data-nav="roleplay"]',
      popover: {
        title: '5. Practice & Growth (Playbooks · Dojo · Momentum)',
        description:
          'Switch between B2B and B2C Playbooks, take a mental breather in the standalone Buddy Roleplay Dojo, or inspect your 84-day Momentum heatmap.',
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

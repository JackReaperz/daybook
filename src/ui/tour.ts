export async function startGuidedTour(): Promise<void> {
  const steps = [
    {
      element: '.v4-nav-dock',
      popover: {
        title: '1. Floating Top Dock (4 Focused Workspaces)',
        description:
          'Zero cramped sidebar. Jump effortlessly between Today (Morning Briefing), Scout (Full-Screen Map & Capture), Pipeline, and Studio.',
      },
    },
    {
      element: '.dossier-card',
      popover: {
        title: '2. Next-Lead Index Card Dossier',
        description:
          'Your #1 highest-priority prospect sits front and center with a live opening line ready to dial or WhatsApp in 1 tap.',
      },
    },
    {
      element: '#dash-week-strip',
      popover: {
        title: '3. Daily Rhythm & Momentum Evidence',
        description:
          'Check your 7-day cadence at a glance, or click to jump straight into Studio > Momentum for your 84-day proof-of-work heatmap.',
      },
    },
    {
      element: '#top-cmd-k',
      popover: {
        title: '4. Instant Command Bar (Ctrl+K)',
        description:
          'Search any Malaysian lead, start a 10-Call Sprint, open Today\'s Field Route, or copy your WhatsApp Scorecard from anywhere.',
      },
    },
  ].filter((step) => Boolean(document.querySelector(step.element)));

  if (steps.length === 0) return;

  await import('driver.js/dist/driver.css');
  const { driver } = await import('driver.js');

  const tour = driver({
    showProgress: true,
    animate: true,
    overlayOpacity: 0.55,
    steps,
  });

  tour.drive();
}

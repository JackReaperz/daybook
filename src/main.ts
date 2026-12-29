import './style.css';
import { ensureSeedData, db } from './db';
import { BUSINESS_CATEGORIES, PIPELINE_STAGES } from './data';
import { esc } from './html-utils';

async function boot(): Promise<void> {
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  }

  await ensureSeedData(db);

  const [leadCount, templateCount] = await Promise.all([
    db.leads.count(),
    db.templates.count(),
  ]);

  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <main class="boot-shell">
      <h1>Lead Machine v3</h1>
      <p class="boot-meta">
        Foundation initialized · ${esc(BUSINESS_CATEGORIES.length)} categories ·
        ${esc(PIPELINE_STAGES.length)} pipeline stages ·
        ${esc(templateCount)} script templates ·
        ${esc(leadCount)} leads in IndexedDB
      </p>
    </main>
  `;
}

void boot();

import './style.css';
import './styles/v4-tokens.css';
import './styles/v4-shell.css';
import './styles/v4-views.css';
import './styles/v5-diegetic.css';
import './styles/v7-zen.css';
import { LeadMachineApp } from './app';
import { startAutoUpdateWatcher } from './services/updater';

async function start(): Promise<void> {
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  }
  startAutoUpdateWatcher();

  const root = document.getElementById('app');
  if (!root) return;

  const app = new LeadMachineApp(root);
  await app.init();
}

void start();

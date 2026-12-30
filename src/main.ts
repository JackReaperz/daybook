import './style.css';
import './styles/v4-tokens.css';
import './styles/v4-shell.css';
import './styles/v4-views.css';
import './styles/v5-diegetic.css';
import { LeadMachineApp } from './app';

async function start(): Promise<void> {
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  }

  const root = document.getElementById('app');
  if (!root) return;

  const app = new LeadMachineApp(root);
  await app.init();
}

void start();

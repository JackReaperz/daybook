import './style.css';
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

import { esc } from '../html-utils';
import { APP_VERSION } from '../version';

const CHECK_INTERVAL_MS = 5 * 60 * 1000;
let watcherStarted = false;
let bannerShownFor: string | null = null;

export function isNewerVersion(remote: string, current: string): boolean {
  const r = remote.trim().replace(/^v/i, '').split('.').map(Number);
  const c = current.trim().replace(/^v/i, '').split('.').map(Number);
  for (let i = 0; i < Math.max(r.length, c.length); i++) {
    const rv = Number.isFinite(r[i]) ? r[i]! : 0;
    const cv = Number.isFinite(c[i]) ? c[i]! : 0;
    if (rv > cv) return true;
    if (rv < cv) return false;
  }
  return false;
}

/** Clears SW & HTTP caches and hard-reloads while preserving 100% of IndexedDB & localStorage */
export async function forceRefreshApp(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    // Proceed to reload even if cache cleanup throws in restricted contexts
  }
  const url = new URL(window.location.href);
  url.searchParams.set('_v', String(Date.now()));
  window.location.replace(url.toString());
}

function showUpdateBanner(newVersion: string): void {
  if (typeof document === 'undefined' || bannerShownFor === newVersion) return;
  bannerShownFor = newVersion;

  document.getElementById('daybook-update-banner')?.remove();
  const el = document.createElement('div');
  el.id = 'daybook-update-banner';
  el.style.cssText =
    'position:fixed; left:18px; bottom:18px; z-index:95; display:flex; align-items:center; gap:10px; padding:10px 14px; background:var(--surface); border:1px solid var(--accent); border-left:4px solid var(--accent); border-radius:var(--card-radius); box-shadow:var(--shadow-lg); font-size:13px; color:var(--text);';
  el.innerHTML = `
    <div>
      <strong>Update Ready (v${esc(newVersion)})</strong>
      <div class="muted" style="font-size:11.5px;">Your leads stay safe in local storage.</div>
    </div>
    <button type="button" class="btn btn-primary btn-xs" id="db-force-refresh-btn">Refresh Now</button>
    <button type="button" class="btn btn-secondary btn-xs" id="db-dismiss-update-btn" aria-label="Dismiss">×</button>
  `;
  document.body.appendChild(el);

  el.querySelector('#db-force-refresh-btn')?.addEventListener('click', () => {
    void forceRefreshApp();
  });
  el.querySelector('#db-dismiss-update-btn')?.addEventListener('click', () => {
    el.remove();
  });
}

export async function checkForAppUpdate(): Promise<{ hasUpdate: boolean; remoteVersion: string | null }> {
  try {
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return { hasUpdate: false, remoteVersion: null };
    const data = (await res.json()) as { version?: string };
    const remote = typeof data.version === 'string' ? data.version.trim() : '';
    if (remote && isNewerVersion(remote, APP_VERSION)) {
      showUpdateBanner(remote);
      return { hasUpdate: true, remoteVersion: remote };
    }
    return { hasUpdate: false, remoteVersion: remote || null };
  } catch {
    return { hasUpdate: false, remoteVersion: null };
  }
}

export function startAutoUpdateWatcher(): void {
  if (watcherStarted || typeof window === 'undefined') return;
  watcherStarted = true;

  // Clean up cache-bust query param after a force refresh
  const cleanUrl = new URL(window.location.href);
  if (cleanUrl.searchParams.has('_v')) {
    cleanUrl.searchParams.delete('_v');
    window.history.replaceState({}, '', cleanUrl.toString());
  }

  setTimeout(() => void checkForAppUpdate(), 3000);
  setInterval(() => void checkForAppUpdate(), CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForAppUpdate();
    }
  });
}

import { esc } from '../html-utils';

let hideTimer: ReturnType<typeof setTimeout> | null = null;

export interface ToastOptions {
  undoLabel?: string;
  onUndo?: () => void | Promise<void>;
  durationMs?: number;
}

export function showToast(message: string, opts?: ToastOptions): void {
  let el = document.getElementById('lm-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'lm-toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }

  const hasUndo = Boolean(opts?.onUndo);
  el.innerHTML = hasUndo
    ? `<span style="display:inline-flex; align-items:center; gap:10px;">
        <span>${esc(message)}</span>
        <button type="button" id="lm-toast-undo" style="background:transparent; border:1px solid currentColor; color:inherit; border-radius:5px; padding:2px 8px; font-size:12px; font-weight:600; cursor:pointer;">
          ${esc(opts?.undoLabel || 'Undo')}
        </button>
      </span>`
    : esc(message);

  el.style.pointerEvents = hasUndo ? 'auto' : 'none';
  el.classList.add('show');

  if (hasUndo && opts?.onUndo) {
    const undoFn = opts.onUndo;
    el.querySelector('#lm-toast-undo')?.addEventListener('click', async () => {
      if (hideTimer) clearTimeout(hideTimer);
      el?.classList.remove('show');
      await undoFn();
    });
  }

  if (hideTimer) clearTimeout(hideTimer);
  const duration = opts?.durationMs ?? (hasUndo ? 5200 : 2800);
  hideTimer = setTimeout(() => {
    el?.classList.remove('show');
  }, duration);
}

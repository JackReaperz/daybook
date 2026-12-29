let hideTimer: ReturnType<typeof setTimeout> | null = null;

export function showToast(message: string): void {
  let el = document.getElementById('lm-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'lm-toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('show');

  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    el?.classList.remove('show');
  }, 2800);
}

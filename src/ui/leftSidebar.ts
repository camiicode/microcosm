import { openModal } from './modal';

/** Left sidebar — icon-only nav buttons with native hover
 *  tooltip text provided by a data-tooltip attribute. */
export function initLeftSidebar(): void {
  const nav = document.getElementById('left-sidebar-nav');
  if (!nav) return;
  nav.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const btn = target.closest('.nav-btn') as HTMLButtonElement | null;
    if (!btn) return;
    if (btn.disabled) return;
    const modal = btn.dataset.modal;
    if (!modal) return;
    openModal(modal);
  });
}
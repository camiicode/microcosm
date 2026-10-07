/** Left sidebar — navigation to modals. The modal system is
 *  not yet implemented; clicking a button logs for now. */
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
    console.log('[ui] modal requested:', modal);
  });
}
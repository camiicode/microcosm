// Microcosm — bootstrap entry.
// Placeholder for P004. Proves Vite + TypeScript wiring works.

console.log('Microcosm boot OK');

const marker = document.createElement('p');
marker.textContent = 'Microcosm boot OK — see console';
marker.style.color = '#6ee7b7';
marker.style.padding = '1rem';
marker.style.fontFamily = 'monospace';
document.getElementById('modal-root')?.appendChild(marker);

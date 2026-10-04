import './styles/main.css';

// Microcosm — bootstrap entry.
// Placeholder for P004. Proves Vite + TypeScript wiring works.

console.log('Microcosm boot OK');

const marker = document.createElement('p');
marker.textContent = 'Microcosm boot OK — see console';
marker.className = 'boot-marker';
document.getElementById('modal-root')?.appendChild(marker);

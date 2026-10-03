import type { ResearchSkill } from '../core/state';

export const SKILLS: ResearchSkill[] = [
  { id: 'root', name: 'Placa Base', desc: 'Terraformar básico.', cost: 0, requires: [] },
  { id: 'water', name: 'Ciclo del agua', desc: 'Terraformar agua.', cost: 40, requires: ['root'] },
  { id: 'mountain', name: 'Tectónica', desc: 'Terraformar roca.', cost: 70, requires: ['water'] },
  { id: 'life', name: 'Sopa Primordial', desc: 'Sembrar vida.', cost: 30, requires: ['root'] },
  { id: 'fire', name: 'Combustión', desc: 'Fuego.', cost: 90, requires: ['life'] },
  { id: 'rain', name: 'Atmósfera húmeda', desc: 'Lluvia fértil.', cost: 120, requires: ['water'] },
  { id: 'plague', name: 'Patógenos', desc: 'Plaga.', cost: 180, requires: ['fire'] },
  { id: 'evo', name: 'Evolución dirigida', desc: 'Aumento del 25% en la velocidad de los seres.', cost: 220, requires: ['life'], passive: 'speed' },
  { id: 'social', name: 'Dinámica social', desc: 'Los asentamientos se forman más fácil.', cost: 260, requires: ['life'], passive: 'social' },
  { id: 'tech', name: 'Sendero tecnológico', desc: 'Aumento de un 50% en la investigación global.', cost: 320, requires: ['social'], passive: 'tech' },
];

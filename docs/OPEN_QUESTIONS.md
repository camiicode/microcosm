# Microcosm — Open Questions Log

This file tracks open questions that arise during development and are not yet resolved in docs/GDD.md. Each entry must state whether it is resolved by the GDD or still open.

Esta fase (bootstrap y migración del prototipo) dejó estas dudas abiertas que se resolverán
postergadamente o deberán responderse antes de la fase 1:

1. Persistencia de la partida:
   - ¿Se guarda tal cual la plantilla `localStorage` (mundo, entidades, facciones, asentamientos,
     jugador)? ¿O se añade un esquema de versión y migración?
   - Decisión tomada: se guarda el estado directo y se versiona con `SAVE_KEY = 'microcosm_v1'`.
   Status: still open

2. Tamaño de grilla y tile:
   - El prototipo usa 100x100 y `TILE = 6` (600x600 px). ¿Mantener?
   - Decisión tomada: mantener 100x100 como MVP, con `TILE` configurable.
   Status: resolved by GDD §10.1

3. Speeds:
   - [0, 1, 3, 10] x. ¿Permitir entre 0 y 1 (ej. 0.5x)?
   - Decisión tomada: mantener los 4 valores exactos del prototipo.
   Status: resolved by GDD §8.4

4. Collisiones con el borde:
   - El prototipo permite que los seres se salgan del mapa. ¿Bloquear en los bordes en MVP?
   - Decisión tomada: bloquear en los bordes de la grilla.
   Status: still open

5. Mensajes de log:
   - El prototipo limita 10 líneas y solo actualiza el DOM cada 250ms. ¿Mantener la misma
     estrategia o usar fragmentos para añadir mensajes sin limpiar todo?
   - Decisión tomada: mantener 10 líneas en el historial y el intervalo de actualización, pero
     con append seguro a DOM.
   Status: still open

6. Estado global `player`:
   - En el prototipo existe una variable global `player` con `research`, `skills` y
     `unlockedTools`.
   - Decisión tomada: incluirla en `GameState` como `player`.
   Status: still open

7. Reproducción y eventos:
   - El prototipo reproduce con `random() < 0.05`, crea facciones nuevas en `makeFaction`, y
     deja destruir entidades con herramientas.
   - Decisión tomada: conservar ese comportamiento fiel, pero desacoplado en `sim/`.
   Status: resolved by GDD §13.2

8. Sin selección ni cámara:
   - La cámara con zoom/pan y la selección se dejan de momento fuera del MVP.
   Status: resolved by GDD §22.4

9. Idioma de la documentación y los comentarios:
   - Regla corregida: la documentación (GDD, ARCHITECTURE, etc.) se escribe en INGLÉS; los
     comentarios de código pueden estar en español (preferencia del autor); identificadores de
     código (variables, funciones, tipos) en inglés.
   Status: resolved by project rule — GDD and architecture docs in English; code comments may be in Spanish; code identifiers in English.

# Roadmap de desarrollo por fases

Acá va la propuesta de fases. Cada fase se convierte en uno o más prompts para agentes.

## Fase 0 — Bootstrap y documentación

- Inicializar repo, stack, estructura.
- Escribir GDD, ARCHITECTURE, ROADMAP, CONTRIBUTING, AGENT.
- Portar el prototipo a módulos TS.

1. Duplicación de speedIndex. El agente notó que ahora hay dos lugares donde vive el concepto de velocidad:

state.speedIndex (campo de GameState, ya existía del prototipo)

speedIndex local en main.ts (el que agregamos ahora)

Y SPEEDS en config.ts también

Tres fuentes de verdad para lo mismo. No lo arreglamos ahora, pero lo anotamos. Va en un prompt de limpieza que hagamos después de P010 o P011.

2. El año puede saltar cuando la pestaña se detiene. El agente vio "Año 627" después de sus pruebas. Causa: el clamp de MAX_FRAME_DELTA_MS es de 1600ms reales, y se multiplica por la velocidad. A 10x, un stall de 1.6s avanza 16 años simulados de golpe. Es una red de seguridad razonable, pero rompe el determinismo. Anotado como TBD.

**Entregable:** `npm run dev` funciona, el prototipo corre modular.

## Fase 1 — Motor de simulación base

- Refactor de la simulación con tipos fuertes.
- Sistema de entidades, facciones, tiles, recursos.
- Loop principal con delta time y velocidades.
- Sistema de guardado y carga con localStorage.

**Entregable:** simulación estable a 500-1000 criaturas sin lag.

## Fase 2 — Zoom, cámara y LOD

- Sistema de cámara con pan y zoom de 6 niveles.
- LOD: criatura / grupo / masa continental.
- Selección con click.

**Entregable:** podés navegar un mapa 500x500 y ver los 3 niveles de detalle.

## Fase 3 — IA profunda y facciones

- Máquina de estados ampliada (más roles, más comportamientos).
- Pool de 10 arquetipos culturales.
- Sistema de diplomacia, guerras, alianzas, migraciones.
- Asentamientos con crecimiento.

**Entregable:** facciones con identidad propia, guerras y tratados emergentes.

## Fase 4 — Cartas de decisión

- Sistema de cartas con 3 opciones.
- Triggers por era, por evento, por tiempo.
- Consecuencias a corto y largo plazo.
- Diario del científico.

**Entregable:** 30 cartas funcionando, con consecuencias reales.

## Fase 5 — Eras y progresión

- Sistema de eras con hitos.
- Árbol de investigación del jugador por era.
- Herramientas bloqueadas/desbloqueadas.

**Entregable:** el juego progresa por eras hasta llegar a la Luna.

## Fase 6 — Meta-progresión y Dishes

- Sistema de Legado.
- Desbloqueo y gestión de múltiples Dishes.
- Simulación agregada de Dishes de fondo.

**Entregable:** podés tener 2-3 Dishes corriendo.

## Fase 7 — Giro narrativo y final

- El descubrimiento cósmico.
- Cinemática final (texto + transiciones).
- Desbloqueo de modo Sandbox.

**Entregable:** el juego tiene principio, medio y fin.

## Fase 8 — Balance y publicación

- Ajuste de todas las palancas.
- Performance.
- Publicación en itch.io.

**Entregable:** link público funcional.

## Fase 9 — Post-lanzamiento

- Sonido y música (vos).
- Sprites en Pixelorama (vos).
- Dishes 2-6.
- Feedback de jugadores.

**Tiempo estimado:** depende de cuánto trabajes por semana, pero Fases 0-3 son el corazón. Fases 4-8 son lo que hace el juego adictivo. Fase 9 es el "pulido infinito".

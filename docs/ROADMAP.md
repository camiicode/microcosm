# Microcosm — Development Roadmap

| Campo                   | Valor                            |
| ----------------------- | -------------------------------- |
| **Proyecto**            | Microcosm                        |
| **Versión del roadmap** | 0.5.0                            |
| **Fecha**               | 2026-12-22                       |
| **Estado**              | Planificación de Milestone-0.5.0 |
| **Fuente de diseño**    | `docs/GDD.md`                    |
| **Responsable**         | Project Lead                     |

---

# 1. Propósito del roadmap

Este documento establece la planificación oficial de desarrollo de Microcosm.

El proyecto utilizará un sistema de milestones jerárquicos basado en versiones, inspirado en los procesos de desarrollo de software.

La planificación se organiza en tres niveles:

- **Milestone principal:** representa un objetivo importante y una versión objetivo del proyecto.
- **Sub-milestones:** representan entregas incrementales, ordenadas y verificables que permiten alcanzar el objetivo principal.
- **Tareas internas:** actividades de implementación, pruebas, documentación y correcciones necesarias para completar cada sub-milestone.

Ejemplo:

```text
Milestone-0.5.0
├── Milestone-0.5.1
├── Milestone-0.5.2
├── Milestone-0.5.3
├── Milestone-0.5.4
└── ...
```

Los sub-milestones no son versiones independientes del producto. Son etapas de desarrollo pertenecientes al milestone principal.

**Un milestone principal permanece abierto hasta que todos sus sub-milestones hayan sido completados, integrados, verificados y aprobados.**

## 1.1 Fuente de verdad

`docs/GDD.md` es la fuente de verdad para las decisiones de diseño del videojuego.

Este ROADMAP determina el orden de implementación, los objetivos técnicos y los criterios de aceptación.

Cuando exista una discrepancia:

1. El GDD prevalece sobre las decisiones de implementación.
2. Las dudas de diseño se registran en `docs/OPEN_QUESTIONS.md`.
3. No se implementan mecánicas que no estén suficientemente definidas.
4. Las modificaciones de alcance requieren aprobación humana.

---

# 2. Estado actual del proyecto

## 2.1 Punto de partida

**Milestone-0.4.0 — Foundation & Core Gameplay**

Estado: versión de referencia actual.

El trabajo histórico P001–P067 ha construido la base técnica y funcional de Microcosm.

Entre los componentes implementados se encuentran:

- Motor de simulación determinista.
- Generación de mundos mediante seeded RNG.
- Facciones, criaturas y reproducción.
- Economía de alimentos.
- Asentamientos, capitales y molinos.
- Sistema de exploración y scouts.
- Sistema de eras.
- Árbol de habilidades y ADN.
- Sistema de cartas y eventos.
- Viviendas y población.
- Cámara, zoom y navegación.
- Renderizado mediante Canvas 2D.
- Interfaz de Petri Dish.
- Menú principal y slots de guardado.
- Persistencia local.
- Skill Tree visual.
- Infraestructura de pruebas y CI.

## 2.2 Historial de desarrollo

Los identificadores históricos P001–P067 se conservan como referencia del trabajo realizado.

No deben utilizarse para planificar nuevos desarrollos.

Los commits anteriores tampoco necesitan renombrarse: el historial de Git debe permanecer intacto.

A partir de Milestone-0.5.0, toda nueva planificación, rama, reporte y documentación debe utilizar exclusivamente la nomenclatura de milestones.

---

# 3. Principios de desarrollo

## 3.1 Principios de producto

1. **Playable at every integration:** la rama de integración debe mantener una versión ejecutable del videojuego.
2. **GDD first:** ninguna mecánica nueva se implementa sin una definición de diseño suficiente.
3. **Deterministic simulation:** la simulación debe conservar su comportamiento determinista cuando corresponda.
4. **Performance matters:** los objetivos de rendimiento definidos en el GDD son criterios de aceptación.
5. **Documentation ships with code:** los cambios funcionales deben actualizar su documentación.
6. **Frozen MVP scope:** Dish 1 (Earth) es el único contenido incluido en el MVP.
7. **No unnecessary complexity:** evitar arquitecturas, dependencias y abstracciones que no aporten valor al proyecto.

## 3.2 Principios técnicos

- TDD obligatorio para código nuevo: Red → Green → Refactor.
- Pruebas de regresión antes de finalizar cualquier cambio.
- Commits atómicos y descriptivos.
- Conventional Commits obligatorio.
- No introducir dependencias runtime sin justificación y aprobación.
- No sobrescribir cambios humanos.
- No eliminar código sin comprobar sus dependencias.
- Mantener separación entre simulación, dominio, renderizado e interfaz.
- Mantener compatibilidad con el sistema de guardado existente, salvo modificación aprobada.

## 3.3 Principios de colaboración con agentes

Los agentes de desarrollo deben:

- Trabajar exclusivamente sobre el milestone asignado.
- Consultar el GDD y la documentación relevante antes de implementar.
- No ampliar el alcance por iniciativa propia.
- No marcar un milestone como completado sin evidencias.
- No realizar merges automáticos.
- No modificar `master` directamente.
- Detenerse y reportar conflictos con cambios humanos.
- Solicitar aclaraciones cuando existan decisiones de diseño pendientes.

---

# 4. Convenciones de nomenclatura

## 4.1 Milestones

La nomenclatura oficial será:

```text
Milestone-X.Y.Z
```

Ejemplos:

- `Milestone-0.5.0`
- `Milestone-0.5.1`
- `Milestone-0.5.2`
- `Milestone-0.6.0`
- `Milestone-1.0.0`

## 4.2 Interpretación

- `0.5.0`: milestone principal.
- `0.5.1`: primer sub-milestone.
- `0.5.2`: segundo sub-milestone.
- `0.6.0`: siguiente milestone principal.

Los sub-milestones se ejecutan en el orden establecido, salvo que una dependencia justifique expresamente otra secuencia.

No se utilizarán identificadores P0NN, TD1–TD8 ni nomenclaturas equivalentes para nuevas tareas de planificación.

## 4.3 Branches

Se mantienen las siguientes reglas:

| Rama                          | Propósito                     |
| ----------------------------- | ----------------------------- |
| `master`                      | Versiones estables y releases |
| `dev`                         | Integración de desarrollo     |
| `feat/nombre-descriptivo`     | Nuevas funcionalidades        |
| `fix/nombre-descriptivo`      | Correcciones                  |
| `refactor/nombre-descriptivo` | Refactorizaciones             |

Los nombres de las ramas describen el trabajo realizado. El milestone correspondiente debe quedar identificado en el PR y en su documentación.

Ejemplos:

```text
feat/camera-framing
feat/game-terminal-states
feat/era-journal
fix/offline-progression
refactor/simulation-step
```

## 4.4 Commits

Se utilizará Conventional Commits:

```text
type(area): description
```

Ejemplos:

```text
feat(camera): implement initial dish framing
feat(gameplay): add victory and defeat states
fix(save): correct offline progression calculation
test(simulation): cover step error handling
docs(roadmap): update milestone status
```

No se añadirán etiquetas P0NN a los commits nuevos.

---

# 5. Workflow de desarrollo

## 5.1 Flujo Git

```text
master
  └── dev
       ├── feat/feature-name
       ├── fix/bug-name
       └── refactor/component-name
```

Reglas:

1. `master` es exclusivamente para releases.
2. El desarrollo se integra mediante `dev`.
3. Las ramas de trabajo parten de `dev`.
4. Los agentes pueden implementar, probar y preparar PRs.
5. Los PRs requieren revisión y aprobación humana.
6. No se permiten auto-merges.
7. La integración final es responsabilidad humana.

## 5.2 Flujo de trabajo de un milestone

Cada milestone debe seguir este proceso:

1. Revisar el alcance y sus dependencias.
2. Revisar el GDD y la arquitectura existente.
3. Identificar los archivos y componentes afectados.
4. Definir los entregables.
5. Implementar mediante TDD cuando corresponda.
6. Ejecutar pruebas y verificaciones.
7. Actualizar documentación.
8. Preparar commits y PR.
9. Solicitar revisión humana.
10. Integrar y verificar el resultado.
11. Actualizar el estado del roadmap.

## 5.3 Definition of Done

Un sub-milestone solo puede marcarse como completado cuando:

- Todo su alcance está implementado.
- Sus criterios de aceptación se cumplen.
- Las pruebas correspondientes pasan.
- No existen regresiones conocidas sin documentar.
- La compilación funciona.
- La documentación está actualizada.
- Los cambios están integrados en `dev`.
- El PR ha recibido aprobación humana.

Un milestone principal solo se cierra cuando todos sus sub-milestones cumplen estas condiciones.

---

# 6. Milestone-0.5.0 — Dish 1 MVP Completion

**Estado:** Planned  
**Objetivo:** completar la experiencia jugable de Dish 1 (Earth), desde la aparición de una célula hasta el establecimiento de una colonia lunar.

Esta versión representa el primer gran objetivo de producto de Microcosm.

El resultado debe ser un videojuego funcional, con progresión comprensible, condiciones de victoria y derrota, persistencia y una experiencia completa de principio a fin.

## 6.1 Milestone-0.5.1 — Project Governance & Technical Consolidation

**Estado:** Planned  
**Prioridad:** Crítica

### Objetivo

Alinear la documentación, las reglas de los agentes y la organización del proyecto con el nuevo sistema de milestones.

Antes de continuar añadiendo funcionalidades, el proyecto debe tener un sistema de desarrollo coherente.

### Alcance

- Reescribir `AGENTS.md` para eliminar las convenciones P0NN.
- Reescribir o retirar `docs/PROMPT_CONVENTIONS.md`.
- Actualizar `docs/CONTRIBUTING.md`.
- Actualizar el ROADMAP con la nueva nomenclatura.
- Conservar P001–P067 únicamente como historial.
- Revisar y eliminar CSS obsoleto del HUD.
- Revisar inconsistencias documentales.
- Auditar la deuda técnica y las pruebas pendientes.

### Criterios de aceptación

- Ninguna instrucción activa exige identificadores P0NN.
- Los agentes conocen el nuevo sistema de milestones.
- Las convenciones Git están alineadas.
- El CSS obsoleto se ha eliminado de forma segura.
- Las pruebas existentes continúan funcionando.
- La documentación no contiene instrucciones contradictorias.

### Definition of Done

El proyecto dispone de un único sistema oficial de planificación y sus reglas técnicas están alineadas con él.

---

## 6.2 Milestone-0.5.2 — Camera & Initial Experience

**Estado:** Planned  
**Prioridad:** Alta

### Objetivo

Mejorar la experiencia inicial del jugador mediante un encuadre correcto del Petri Dish.

### Alcance

- Ajustar la cámara al iniciar una partida.
- Centrar correctamente el Petri Dish.
- Calcular el zoom inicial según las dimensiones disponibles.
- Evitar áreas vacías innecesarias.
- Mantener el comportamiento responsive dentro de las resoluciones objetivo.

### Criterios de aceptación

- El plato aparece completo y centrado al iniciar una partida.
- El encuadre funciona entre 1280×720 y 2560×1440.
- No existen recortes involuntarios.
- El zoom manual continúa funcionando correctamente.
- Los cálculos de cámara tienen pruebas unitarias.
- Se verifica visualmente el resultado.

### Definition of Done

El jugador puede comenzar una partida con una vista inicial clara y funcional, independientemente de la resolución soportada.

---

## 6.3 Milestone-0.5.3 — Game States & End Conditions

**Estado:** Planned  
**Prioridad:** Crítica

### Objetivo

Implementar las condiciones que determinan el final de una partida.

### Alcance

- Definir las condiciones de victoria.
- Definir las condiciones de derrota.
- Implementar la evaluación de estados terminales.
- Crear una presentación visual del resultado.
- Mostrar la causa del final.
- Mostrar el año o periodo alcanzado.
- Permitir regresar al menú principal.

### Condiciones previstas

**Victoria:**

Alcanzar la era lunar y establecer una colonia que cumpla las condiciones de estabilidad definidas en el GDD.

**Derrota:**

Colapso de la biosfera o desaparición de las condiciones necesarias para la continuidad de la civilización, según las reglas del GDD.

### Criterios de aceptación

- La victoria se detecta correctamente.
- La derrota se detecta correctamente.
- Los estados terminales no permiten continuar una simulación finalizada accidentalmente.
- El resultado se presenta claramente.
- El retorno al menú funciona.
- Las condiciones de evaluación cuentan con pruebas unitarias.
- Se verifica el comportamiento mediante partidas reales.

### Definition of Done

Una partida puede terminar correctamente mediante victoria o derrota, con una presentación comprensible para el jugador.

---

## 6.4 Milestone-0.5.4 — Era Progression & Journal

**Estado:** Planned  
**Prioridad:** Alta

### Objetivo

Hacer que la progresión histórica del mundo resulte más visible y significativa.

### Alcance

- Implementar el diario de eras.
- Registrar los cambios de era.
- Mostrar información relevante de cada transición.
- Aplicar paletas visuales según la era.
- Documentar las paletas y sus correspondencias.
- Mantener consistencia visual entre las diferentes etapas.

### Criterios de aceptación

- Cada cambio de era genera una entrada en el diario.
- Las entradas no se duplican accidentalmente.
- Las paletas se seleccionan correctamente.
- Las transiciones no afectan negativamente al rendimiento.
- Los datos de selección de paleta tienen pruebas.
- Las eras implementadas se verifican visualmente.

### Definition of Done

El jugador puede identificar la evolución histórica de su mundo mediante información y cambios visuales coherentes.

---

## 6.5 Milestone-0.5.5 — Offline Progression

**Estado:** Planned  
**Prioridad:** Alta

### Objetivo

Mejorar la experiencia de regreso a una partida guardada después de un periodo de inactividad.

### Alcance

- Calcular el tiempo real transcurrido.
- Determinar el progreso simulado correspondiente.
- Generar un resumen de actividad.
- Mostrar cambios relevantes durante la ausencia.
- Mostrar evolución de población y eventos.
- Mantener determinismo para un mismo intervalo de simulación.

### Criterios de aceptación

- El sistema identifica correctamente el tiempo transcurrido.
- El informe refleja los cambios relevantes.
- La simulación no produce resultados inconsistentes.
- El sistema respeta los límites de seguridad del juego.
- Se verifica la carga de partidas existentes.
- Las funciones de cálculo y resumen tienen pruebas unitarias.

### Definition of Done

Al regresar a una partida, el jugador recibe un informe comprensible de lo ocurrido durante su ausencia.

---

## 6.6 Milestone-0.5.6 — Legacy & Meta-Progression

**Estado:** Planned  
**Prioridad:** Media

### Objetivo

Introducir la progresión permanente entre partidas.

### Alcance

- Revisar y validar el diseño del GDD §20.
- Definir las condiciones de obtención de Legacy.
- Implementar el cálculo de recompensas.
- Persistir los datos del perfil independientemente de los slots.
- Preparar la estructura de desbloqueos permanentes.
- Mantener el aislamiento entre partidas.

### Criterios de aceptación

- Las recompensas siguen las reglas del GDD.
- Los datos del perfil no se confunden con los datos de una partida.
- Una nueva partida no elimina el progreso permanente.
- Los slots mantienen su independencia.
- Existen pruebas de otorgamiento y persistencia.
- Se verifican varias partidas consecutivas.

### Definition of Done

El jugador puede completar una partida y conservar el progreso permanente para futuras partidas.

---

## 6.7 Milestone-0.5.7 — MVP Art & Missing Assets

**Estado:** Planned  
**Prioridad:** Media

### Objetivo

Completar los recursos visuales imprescindibles para el MVP.

### Alcance

- Crear e integrar `house.png`.
- Sustituir los placeholders de las viviendas.
- Mantener fallbacks visuales.
- Revisar los recursos gráficos utilizados por las estructuras.
- Verificar la consistencia visual de los elementos del MVP.

### Criterios de aceptación

- Las casas utilizan un sprite propio.
- El fallback funciona si el recurso no está disponible.
- No se producen errores de carga.
- Los sprites mantienen sus proporciones.
- La simulación no cambia como consecuencia de la integración gráfica.

### Definition of Done

Las estructuras incluidas en el MVP tienen los recursos visuales necesarios y cuentan con fallbacks seguros.

---

## 6.8 Milestone-0.5.8 — Gameplay Validation & Balance

**Estado:** Planned  
**Prioridad:** Crítica

### Objetivo

Validar que Dish 1 funciona como una experiencia completa y equilibrada.

### Alcance

- Ejecutar partidas completas.
- Validar la progresión desde célula hasta colonia lunar.
- Revisar la economía.
- Revisar el crecimiento poblacional.
- Revisar la progresión de eras.
- Validar las condiciones de victoria y derrota.
- Revisar el comportamiento de la simulación.
- Resolver la deuda de pruebas pendiente.
- Documentar problemas y ajustes de balance.

### Deuda de pruebas conocida

Se deben revisar especialmente:

- Condición de fundación de asentamientos del scout y su helper compartido.
- Contrato de reporte de errores de `step`.
- Pruebas matemáticas de cámara (`zoomAt` y `screenToWorld`).
- Integridad de las tablas de habilidades y herramientas.

Las pruebas históricas ya cubiertas no deben duplicarse innecesariamente.

### Criterios de aceptación

- Una partida completa puede jugarse sin bloqueos.
- La progresión es consistente.
- Las condiciones de victoria y derrota funcionan.
- No existen errores críticos conocidos.
- Los problemas de balance están documentados.
- La deuda de pruebas está resuelta o cuenta con excepciones aprobadas.
- La suite completa pasa.
- El rendimiento cumple los objetivos del GDD.

### Definition of Done

Dish 1 ha sido validado de principio a fin y se considera funcionalmente completo.

---

## 6.9 Milestone-0.5.9 — MVP Release Preparation

**Estado:** Planned  
**Prioridad:** Crítica

### Objetivo

Preparar la primera versión completa del MVP para su lanzamiento.

### Alcance

- Actualizar el GDD.
- Actualizar el ROADMAP.
- Actualizar CHANGELOG.
- Actualizar README.
- Revisar instrucciones de instalación y ejecución.
- Ejecutar pruebas completas.
- Ejecutar build de producción.
- Revisar errores críticos.
- Preparar la versión de lanzamiento.
- Obtener aprobación humana.

### Criterios de aceptación

- Todos los sub-milestones anteriores están cerrados.
- El proyecto compila correctamente.
- La suite de pruebas pasa.
- La experiencia completa está validada.
- La documentación refleja el estado real del producto.
- No existen bloqueadores de lanzamiento.
- La versión final ha sido aprobada.

### Definition of Done

**Milestone-0.5.0 queda cerrado y Dish 1 MVP está listo para su lanzamiento.**

---

# 7. Milestone-0.6.0 — Polish & Experience

**Estado:** Planned  
**Dependencia:** Milestone-0.5.0 completado.

**Objetivo:** mejorar la presentación, accesibilidad y calidad general de la experiencia de juego.

Este milestone no debe introducir nuevas mecánicas fundamentales que comprometan la estabilidad del MVP.

## 7.1 Milestone-0.6.1 — Visual Assets Expansion

- Completar sprites pendientes de terreno.
- Completar sprites pendientes de criaturas.
- Revisar consistencia visual.
- Mantener fallbacks.
- Validar rendimiento del renderizado.

**Aceptación:** todos los elementos visuales incluidos en el alcance tienen recursos propios o fallbacks documentados.

## 7.2 Milestone-0.6.2 — Minimap Improvements

- Añadir marcadores de capitales.
- Añadir marcadores de molinos.
- Añadir marcadores de scouts.
- Diferenciar facciones.
- Mantener sincronización con la simulación.

**Aceptación:** el minimapa representa correctamente las entidades relevantes del mundo.

## 7.3 Milestone-0.6.3 — Event Log Improvements

- Incorporar filtros.
- Diferenciar categorías de eventos.
- Mejorar la presentación.
- Conservar historial cuando corresponda.
- Revisar persistencia y rendimiento.

**Aceptación:** el jugador puede consultar y filtrar los acontecimientos relevantes de su mundo.

## 7.4 Milestone-0.6.4 — Audio System

- Añadir sonidos de eventos.
- Añadir sonidos de cartas.
- Añadir sonidos de interfaz.
- Incorporar control de volumen.
- Incorporar opción de silencio.
- Persistir las preferencias.
- Evitar autoplay bloqueante.

**Aceptación:** el sistema de audio funciona de manera controlada y respeta las preferencias del jugador.

## 7.5 Milestone-0.6.5 — Accessibility & UX

- Revisar contraste.
- Incorporar indicadores de foco.
- Mejorar navegación mediante teclado.
- Revisar modales.
- Revisar controles interactivos.
- Corregir problemas de accesibilidad detectados.

**Aceptación:** los controles principales son accesibles mediante teclado y cumplen los objetivos de contraste definidos para el proyecto.

## 7.6 Milestone-0.6.6 — Polish Release Validation

- Ejecutar pruebas de regresión.
- Validar rendimiento.
- Revisar estabilidad.
- Actualizar documentación.
- Preparar release.
- Obtener aprobación humana.

**Definition of Done:** la experiencia de juego ha sido refinada sin introducir regresiones críticas.

---

# 8. Milestone-0.7.0 — Future Gameplay Expansion

**Estado:** Not Scheduled  
**Dependencia:** Milestone-0.6.0 completado.

Este milestone queda reservado para ampliar la profundidad del gameplay después de consolidar Dish 1.

Las siguientes funcionalidades son candidatas, no compromisos de implementación.

Posibles áreas:

- Nuevos recursos.
- Roles especializados de criaturas.
- Logística avanzada de colonias.
- Ciclos estacionales.
- Mayor profundidad de progresión tecnológica.
- Nuevas interacciones del jugador.
- Sistemas adicionales de gestión.

Cada propuesta deberá contar con una definición de diseño en el GDD antes de entrar en planificación.

---

# 9. Milestone-1.0.0 — First Major Release

**Estado:** Not Scheduled

**Objetivo:** consolidar una versión 1.0 estable de Microcosm.

El alcance definitivo se establecerá después de evaluar las versiones 0.5.0, 0.6.0 y 0.7.0.

Los criterios generales serán:

- Experiencia de juego estable.
- Sistemas principales completos.
- Rendimiento validado.
- Interfaz consistente.
- Accesibilidad revisada.
- Persistencia fiable.
- Documentación completa.
- Ausencia de errores críticos conocidos.
- Release aprobada.

No se asumirá que la versión 1.0 requiere implementar todas las ideas futuras.

---

# 10. Ideas y funcionalidades no planificadas

Las siguientes ideas permanecen fuera de los milestones actuales.

No deben implementarse hasta que exista una decisión explícita de planificación.

## 10.1 Expansión de Petri Dishes

El GDD contempla seis escenarios:

- Dish 1 — Earth.
- Dish 2 — Moon.
- Dish 3 — Mars.
- Dish 4 — Europa.
- Dish 5 — Titan.
- Dish 6 — Milky Way.

Dish 1 es el único escenario incluido en el MVP.

Los demás escenarios permanecen fuera del alcance hasta una planificación posterior.

## 10.2 Sistemas de gameplay futuros

- Mercado negro y Contraband Credits.
- Nuevos reactivos y herramientas.
- Nuevos tipos de Petri Dish.
- Isometric renderer.
- Inclinación visual del escenario.
- Recursos adicionales: oro, hierro, piedra y animales.
- Roles de recolector, transportista y mensajero.
- Ciclos día/noche.
- Estaciones y efectos ambientales.
- Simulación de mayor profundidad individual.
- Expansión del sistema Legacy.

## 10.3 Mejoras técnicas futuras

- Optimización mediante spatial hashing cuando el volumen de entidades lo justifique.
- Mejoras de rendimiento para poblaciones mayores.
- Optimización de renderizado.
- Refactorizaciones arquitectónicas justificadas.
- Mejoras de persistencia y recuperación de partidas.

Estas ideas no constituyen compromisos de entrega.

---

# 11. Frozen Scope — Reglas de alcance

El MVP de Microcosm está limitado a Dish 1 (Earth).

Quedan expresamente fuera del alcance actual:

- Multiplayer.
- Cloud saves.
- Cuentas de usuario.
- Backend remoto.
- Sincronización entre dispositivos.
- Aplicaciones móviles nativas.
- Funcionalidades basadas en LLM o redes neuronales para la simulación.
- Dependencias runtime innecesarias.
- Contenido de Dish 2–6.

La simulación utiliza inteligencia artificial tradicional basada en máquinas de estados y lógica determinista.

Cualquier modificación de estas restricciones requiere:

1. Una decisión explícita.
2. Registro en `docs/OPEN_QUESTIONS.md`.
3. Actualización del GDD.
4. Actualización de este ROADMAP.
5. Aprobación humana.

---

# 12. Testing & Quality Assurance

Las pruebas forman parte del desarrollo, no son una actividad opcional al final del proyecto.

## 12.1 Tipos de pruebas

| Tipo              | Objetivo                                      |
| ----------------- | --------------------------------------------- |
| Unit tests        | Validar funciones y reglas individuales       |
| Integration tests | Validar la interacción entre sistemas         |
| Simulation tests  | Verificar economía, progresión y determinismo |
| Persistence tests | Validar guardado y recuperación               |
| Rendering checks  | Detectar problemas visuales                   |
| Gameplay tests    | Verificar experiencias completas              |
| Regression tests  | Evitar romper funcionalidades existentes      |

## 12.2 Comandos principales

```bash
npx vitest run
npm run build
npm run dev
```

Los comandos adicionales definidos en `package.json` deben utilizarse cuando correspondan al área modificada.

## 12.3 Reglas

- Las nuevas funciones deben tener pruebas apropiadas.
- Los errores corregidos deben contar con pruebas de regresión cuando sea viable.
- Las pruebas deben ejecutarse después de la última modificación.
- No se aceptan pruebas ignoradas para ocultar errores.
- Las excepciones deben documentarse y aprobarse.

---

# 13. Definition of Done — Milestone principal

Un milestone principal se considera completado únicamente cuando:

- Todos sus sub-milestones están completados.
- Todos los entregables están integrados.
- Todos los criterios de aceptación se cumplen.
- Las pruebas correspondientes pasan.
- El build de producción funciona.
- No existen bloqueadores críticos conocidos.
- El GDD y la documentación están actualizados.
- Los cambios han sido revisados y aprobados.
- El ROADMAP refleja el estado real del proyecto.
- Existe una decisión humana de cierre.

El estado de un milestone principal no puede marcarse como completado únicamente porque sus funcionalidades parezcan terminadas.

---

# 14. Estado y seguimiento

Los siguientes estados serán los únicos estados oficiales:

| Estado      | Significado                                      |
| ----------- | ------------------------------------------------ |
| Planned     | Aprobado para planificación, todavía sin iniciar |
| In Progress | Desarrollo activo                                |
| Blocked     | Bloqueado por una dependencia o decisión         |
| In Review   | Implementación terminada, pendiente de revisión  |
| Completed   | Integrado, verificado y aprobado                 |
| Deferred    | Pospuesto a una planificación posterior          |
| Cancelled   | Descartado mediante decisión explícita           |

No se utilizarán estados ambiguos como casi terminado, prácticamente listo o terminado salvo detalles.

## 14.1 Reportes de agentes

Cada reporte de desarrollo debe incluir:

1. Milestone y sub-milestone correspondiente.
2. Objetivo trabajado.
3. Archivos modificados.
4. Implementación realizada.
5. Pruebas ejecutadas y resultados.
6. Verificación de criterios de aceptación.
7. Commits realizados.
8. Estado del branch y PR.
9. Bloqueadores o decisiones pendientes.
10. Estado recomendado del sub-milestone.

Los agentes no pueden declarar un milestone completado sin aprobación humana.

---

# 15. Documentación oficial del proyecto

Los siguientes documentos forman parte del sistema de gobierno de Microcosm:

| Documento                | Responsabilidad                      |
| ------------------------ | ------------------------------------ |
| `docs/GDD.md`            | Diseño y reglas del videojuego       |
| `docs/ROADMAP.md`        | Planificación y progreso             |
| `AGENTS.md`              | Instrucciones para agentes           |
| `docs/CONTRIBUTING.md`   | Convenciones de contribución         |
| `docs/TESTING_AUDIT.md`  | Auditoría de pruebas                 |
| `docs/OPEN_QUESTIONS.md` | Decisiones pendientes                |
| `CHANGELOG.md`           | Historial de cambios                 |
| `README.md`              | Presentación y documentación general |

`docs/PROMPT_CONVENTIONS.md` deja de ser parte del flujo activo y deberá retirarse o transformarse durante Milestone-0.5.1.

---

# 16. Dependency Overview

```mermaid
flowchart TD
    A["Milestone-0.4.0<br/>Foundation & Core Gameplay"]
    B["Milestone-0.5.0<br/>Dish 1 MVP Completion"]

    B1["0.5.1<br/>Project Governance"]
    B2["0.5.2<br/>Camera & Initial Experience"]
    B3["0.5.3<br/>Game States"]
    B4["0.5.4<br/>Era Progression"]
    B5["0.5.5<br/>Offline Progression"]
    B6["0.5.6<br/>Legacy System"]
    B7["0.5.7<br/>MVP Assets"]
    B8["0.5.8<br/>Gameplay Validation"]
    B9["0.5.9<br/>MVP Release"]

    C["Milestone-0.6.0<br/>Polish & Experience"]
    D["Milestone-0.7.0<br/>Future Gameplay Expansion"]
    E["Milestone-1.0.0<br/>First Major Release"]

    A --> B
    B --> B1
    B1 --> B2
    B2 --> B3
    B3 --> B4
    B4 --> B5
    B5 --> B6
    B6 --> B7
    B7 --> B8
    B8 --> B9
    B9 --> C
    C --> D
    D --> E
```

El orden mostrado representa la secuencia de ejecución prevista. Las dependencias internas de implementación podrán ajustarse únicamente cuando exista una justificación técnica documentada, sin alterar arbitrariamente el alcance aprobado.

---

# 17. Changelog del ROADMAP

| Versión | Fecha      | Descripción                                                                                                                                                                                                           |
| ------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.5.0   | 2026-12-22 | Reestructuración completa del roadmap. Se elimina el sistema activo de prompts P0NN y se adopta una jerarquía de milestones basada en versiones. Se reorganiza el MVP Dish 1, polish, expansión futura y release 1.0. |
| 0.4.0   | 2026-12-07 | Planificación basada en prompts P001–P0NN y milestones M0–M7.                                                                                                                                                         |
| 0.3.0   | 2026-10-22 | Reorganización de trabajo P001–P054 y planificación de funcionalidades posteriores.                                                                                                                                   |
| 0.2.0   | 2026-10-08 | Transición de fases generales a unidades de trabajo identificadas mediante prompts.                                                                                                                                   |
| 0.1.1   | 2026-10-03 | Corrección del estado de la fase inicial.                                                                                                                                                                             |
| 0.1.0   | 2026-10-03 | Primera versión del roadmap.                                                                                                                                                                                          |

---

# 18. Directiva de desarrollo actual

**Versión de referencia:** Milestone-0.4.0.

**Siguiente objetivo:** Milestone-0.5.0 — Dish 1 MVP Completion.

**Primer trabajo autorizado:** Milestone-0.5.1 — Project Governance & Technical Consolidation.

No se debe comenzar la implementación de Milestone-0.5.2 hasta cerrar y aprobar Milestone-0.5.1.

El desarrollo continuará de forma secuencial, respetando las dependencias, los criterios de aceptación y la Definition of Done.

**La prioridad es completar Microcosm correctamente, no acumular funcionalidades sin cerrar objetivos.**

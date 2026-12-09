# Plan de Arquitectura e Implementación: TheOffice — Fase 1
> **Fecha de Creación:** Miércoles, 9 de diciembre de 2026, 11:15 AM
> **Modelo Diseñador / Ejecutor:** Gemini 4 Neon
> **Metodología:** Iterativa e Incremental (5 Incrementos en Fase 1) + Contract-First (`AgentEventProtocol`) + TDD + Screaming Architecture.

## Incrementos de Fase 1
1. **Incremento 1 — Cimientos:** Bootstrap Vite + React 19 + TS + Tailwind v4 + PWA + Vitest, tokens Cozy Día/Noche (`color-scheme` + `light-dark()`), `CozyIcon` (`morphicons` + `lucide`), esquema IndexedDB (`Dexie`), respaldo JSON validado y `AgentEventProtocol`.
2. **Incremento 2 — Lógica de Dominio y TDD:** Módulos `agents` (cupo 1–6, slots, navegación por waypoints), `missions` (ciclo de vida, aprobaciones, ejecutor local), `boss-desk` (tareas/notas del Jefe y métricas de equipo) y `day-night.service` con suite Vitest al 100%.
3. **Incremento 3 — Escena 3D Cozy Low-Poly:** Diorama boutique de 4 zonas, cámara orbital con transiciones suaves, ciclo Día/Noche, 6 escritorios dinámicos, pizarra, zona de café y avatares con caminata, tecleo y halos silenciosos.
4. **Incremento 4 — HUD Silencioso y Drawers:** Barra superior, dock de navegación rápida, modal de contratación, Inspector de Agente en vivo, Pizarra de Misiones, Escritorio del Jefe, respaldo JSON y atajos de teclado.
5. **Incremento 5 — Validación PWA y Auditoría:** Suite completa de pruebas, build TypeScript + PWA sin errores, verificación visual y cierre de auditoría consolidada.

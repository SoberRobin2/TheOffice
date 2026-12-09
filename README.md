# TheOffice — Oficina Virtual 3D Estilizada de Agentes

Oficina virtual 3D en estilo **Cozy Low-Poly** para contratar, supervisar y observar en tiempo real cómo trabajan tus agentes digitales desde un escritorio de mando silencioso. Construida como **PWA offline-first** con `Vite`, `React 19`, `TypeScript`, `Three.js / React Three Fiber`, `Zustand`, `Dexie (IndexedDB)` y `morphicons + lucide`.

## Arquitectura en 2 Fases

- **Fase 1 (En construcción):** Diorama 3D estilizado con 4 zonas (Escritorio del Jefe, 6 puestos escalables iniciando con 1 agente, Pizarra de Misiones y Zona de Café), navegación 3D por waypoints, alertas 100% visuales sin sonido, simulador de misiones paso a paso, Escritorio del Jefe (aprobaciones, lanzador de misiones, tareas y notas), persistencia local IndexedDB + respaldo JSON y el protocolo `AgentEventProtocol`.
- **Fase 2 (Siguiente iteración):** Micro-servidor local `TheOffice Bridge` (WebSocket + Webhooks + observador de sesiones locales/CLI/Antigravity) y conectores opcionales con API Keys locales (Gemini / OpenAI / Claude).

## Documentación del Proyecto

- [Requerimientos Funcionales y No Funcionales (PRD)](docs/requirements.md)
- [Plan de Arquitectura e Implementación (Fase 1)](docs/implementation_plan.md)

## Comandos

```bash
npm install
npm run dev
npm run test:run
npm run typecheck
npm run build
```

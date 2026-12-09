# Documento de Requerimientos (PRD): TheOffice
> **Fecha de Creación:** Miércoles, 9 de diciembre de 2026, 11:15 AM
> **Autor:** Gemini 4 Neon (en co-diseño con el Jefe)
> **Repositorio:** `https://github.com/SoberRobin2/TheOffice.git`

---

## 1. Visión del Producto
**TheOffice** es una aplicación web instalable (PWA) con un entorno **3D estilizado (Cozy Low-Poly)** donde el Jefe visualiza, supervisa y dirige a su equipo de agentes digitales como si fueran especialistas trabajando dentro de una oficina boutique viva.

La oficina opera bajo un modelo **Híbrido en 2 Fases**: funciona desde el día 1 de forma local (contratación de agentes, misiones, simulador de ejecución paso a paso, bandeja de aprobaciones y productividad del Jefe) y está diseñada sobre un protocolo de eventos estándar (`AgentEventProtocol`) para conectar en Fase 2 agentes reales corriendo en la PC (Antigravity, CLI, webhooks) y ejecución directa opcional mediante API Keys (Gemini / OpenAI / Claude).

---

## 2. Principios de Diseño y Experiencia
1. **Dirección Artística Cozy Low-Poly:** Geometrías suaves y redondeadas, iluminación cálida con ciclo Día/Noche (automático por hora local o manual), sombras suaves y rendimiento fluido (60 FPS en equipos estándar sin descargar modelos pesados).
2. **Iconografía Armoniosa (`morphicons` + `lucide`):** Trazos redondeados (`strokeLinecap="round"`) con transiciones orgánicas por física de resorte (Sol↔Luna, Play↔Pausa, Menú↔Cerrar). **Cero emojis** en botones o controles interactivos.
3. **Entorno Silencioso (Cero Ruido):** Todas las alertas y estados se comunican **exclusivamente de forma visual en el entorno 3D y el HUD**. Sin sonidos ni notificaciones intrusivas de Windows.
4. **Control Sin Fricción:** Navegación orbital fluida en 3D con enfoque suave de cámara hacia cualquier agente o estación, más atajos de teclado para supervisión rápida.

---

## 3. Mapa Espacial de la Oficina Boutique (4 Zonas 3D)
1. **Escritorio del Jefe (Centro de Mando):** Puesto principal con monitor panorámico y bandeja de aprobaciones visual.
2. **Puestos de Agentes (Capacidad 1 a 6):** Inicia con **1 agente activo** y **5 espacios preparados** que se habilitan y amueblan dinámicamente al contratar nuevos agentes.
3. **Pizarra de Misiones:** Zona compartida a la que caminan los agentes al recibir/planear una misión o al entregar resultados.
4. **Zona de Café / Descanso:** Espacio acogedor donde los agentes caminan y descansan cuando no tienen tareas activas (`idle`).

---

## 4. Requerimientos Funcionales (RF)
- **RF-01 a RF-03 (Contratación Escalable):** Inicio con 1 agente, contratación hasta 6 (nombre, rol, color, especialidad, fuente), edición y baja segura liberando escritorio 3D.
- **RF-04 a RF-06 (Simulación 3D Viva):** Navegación por waypoints sin colisiones entre zonas, inspección en vivo (logs, misión activa, entregables y acciones) y ciclo Día/Noche automático o manual.
- **RF-07 a RF-09 (Misiones y Aprobaciones):** Lanzador de misiones, Bandeja de Aprobaciones centralizada (`waiting_approval` → aprobar/rechazar) y motor local paso a paso para Fase 1.
- **RF-10 a RF-11 (Escritorio del Jefe y Persistencia):** Tareas/notas personales del Jefe, persistencia local en IndexedDB (`Dexie`) y respaldo/restauración JSON validada.
- **RF-12 a RF-13 (Fase 2 — Conexión Híbrida Real):** Micro-servidor local `TheOffice Bridge` (WebSocket + Webhooks + Watcher local) y adaptadores opcionales para API Keys locales.

---

## 5. Requerimientos No Funcionales (RNF)
- **RNF-01:** 60 FPS en navegadores modernos con hasta 6 agentes activos caminando.
- **RNF-02:** Offline-First PWA instalable en Windows.
- **RNF-03:** Cero audio y cero notificaciones push del sistema operativo.
- **RNF-04:** *Screaming Architecture* por dominio, archivos <300 líneas (límite duro 400).
- **RNF-05:** Resiliencia ante pérdida de contexto WebGL con `WebGLErrorBoundary`.
- **RNF-06:** Navegación por teclado (`H`, `M`, `1`–`6`, `Esc`) y soporte `prefers-reduced-motion`.
- **RNF-07:** Validación estricta de importaciones JSON y aislamiento local de secretos en Fase 2.

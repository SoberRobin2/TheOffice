import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgentProtocolEvent } from '../agent-protocol/agent-event.types';
import { AgentEventBus } from '../agent-protocol/event-bus.service';
import { LocalMissionRunner } from './local-runner.service';
import {
  advanceMissionStep,
  createMissionEntity,
  startMissionExecution,
  startMissionPlanning,
} from './missions.service';

describe('LocalMissionRunner', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('emite el flujo completo de AgentEventProtocol hasta waiting_approval y luego regresa a cafe', () => {
    vi.useFakeTimers();

    const bus = new AgentEventBus();
    const events: AgentProtocolEvent[] = [];
    bus.subscribe((event) => events.push(event));

    const runner = new LocalMissionRunner(bus, {
      planningDelayMs: 500,
      stepDurationMs: 500,
      completionCooldownMs: 500,
    });

    const mission = createMissionEntity({
      title: 'Investigacion de mercado',
      objective: 'Comparar opciones',
      assignedAgentId: 'agent-1',
      requiresApproval: true,
      stepLabels: ['Buscar datos', 'Sintetizar hallazgos'],
    });

    let latestMission = mission;
    runner.start(mission, {
      onMissionUpdated: (updated) => {
        latestMission = updated;
      },
    });

    expect(latestMission.status).toBe('planning');
    expect(events.some((e) => e.type === 'agent.status_changed' && e.nextStatus === 'planning')).toBe(
      true,
    );

    vi.advanceTimersByTime(500);
    expect(latestMission.status).toBe('in_progress');
    vi.advanceTimersByTime(500);
    expect(latestMission.status).toBe('in_progress');
    vi.advanceTimersByTime(500);
    expect(latestMission.status).toBe('waiting_approval');
    expect(events.some((e) => e.type === 'mission.approval_requested')).toBe(true);

    runner.finishAndReturnToCoffee(latestMission, 'waiting_approval');
    expect(events.some((e) => e.type === 'mission.completed')).toBe(true);

    vi.advanceTimersByTime(500);
    expect(events.some((e) => e.type === 'agent.zone_changed' && e.targetZone === 'coffee_lounge')).toBe(
      true,
    );

    runner.cancelAll();
  });

  it('reanuda limpiamente una mision persistida en in_progress tras recargar la pagina', () => {
    vi.useFakeTimers();

    const bus = new AgentEventBus();
    const runner = new LocalMissionRunner(bus, {
      planningDelayMs: 300,
      stepDurationMs: 300,
      completionCooldownMs: 300,
    });

    const base = createMissionEntity({
      title: 'Migracion local',
      objective: 'Continuar desde paso 2',
      assignedAgentId: 'agent-1',
      requiresApproval: false,
      stepLabels: ['Paso 1', 'Paso 2'],
    });

    const persistedMidway = advanceMissionStep(
      startMissionExecution(startMissionPlanning(base)),
    ).updated;
    expect(persistedMidway.status).toBe('in_progress');
    expect(persistedMidway.currentStepIndex).toBe(1);

    let latest = persistedMidway;
    expect(() =>
      runner.start(persistedMidway, {
        onMissionUpdated: (updated) => {
          latest = updated;
        },
      }),
    ).not.toThrow();

    vi.advanceTimersByTime(300);
    expect(latest.status).toBe('completed');
    runner.cancelAll();
  });

  it('cancela el cooldown a zona de cafe si el mismo agente recibe una nueva mision inmediatamente', () => {
    vi.useFakeTimers();

    const bus = new AgentEventBus();
    const events: AgentProtocolEvent[] = [];
    bus.subscribe((e) => events.push(e));

    const runner = new LocalMissionRunner(bus, {
      planningDelayMs: 400,
      stepDurationMs: 400,
      completionCooldownMs: 1000,
    });

    const m1 = createMissionEntity({
      title: 'Mision 1',
      objective: 'Rapida',
      assignedAgentId: 'agent-1',
      requiresApproval: false,
      stepLabels: ['Unico paso'],
    });
    runner.finishAndReturnToCoffee(m1, 'working');

    // A los 300ms (antes de que venza el cooldown de 1000ms) arranca Mision 2
    vi.advanceTimersByTime(300);
    const m2 = createMissionEntity({
      title: 'Mision 2',
      objective: 'No debe ser interrumpida por cooldown viejo',
      assignedAgentId: 'agent-1',
      requiresApproval: true,
      stepLabels: ['Paso nuevo'],
    });

    let latestM2 = m2;
    runner.start(m2, {
      onMissionUpdated: (u) => {
        latestM2 = u;
      },
    });

    events.length = 0;
    // Avanzamos 800ms (el viejo cooldown de 1000ms ya habria disparado a los 700ms si no se cancelo)
    vi.advanceTimersByTime(800);

    const sentBackToIdle = events.some(
      (e) => e.type === 'agent.status_changed' && e.nextStatus === 'idle',
    );
    expect(sentBackToIdle).toBe(false);
    expect(latestM2.status).toBe('waiting_approval');
    runner.cancelAll();
  });
});

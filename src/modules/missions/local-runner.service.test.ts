import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgentProtocolEvent } from '../agent-protocol/agent-event.types';
import { AgentEventBus } from '../agent-protocol/event-bus.service';
import { LocalMissionRunner } from './local-runner.service';
import { createMissionEntity } from './missions.service';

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

    // Inicia en planning
    expect(latestMission.status).toBe('planning');
    expect(events.some((e) => e.type === 'agent.status_changed' && e.nextStatus === 'planning')).toBe(
      true,
    );

    // Avanza a working + 2 pasos -> waiting_approval
    vi.advanceTimersByTime(500);
    expect(latestMission.status).toBe('in_progress');
    vi.advanceTimersByTime(500);
    expect(latestMission.status).toBe('in_progress');
    vi.advanceTimersByTime(500);
    expect(latestMission.status).toBe('waiting_approval');
    expect(events.some((e) => e.type === 'mission.approval_requested')).toBe(true);

    // El Jefe aprueba y el agente cierra entrega y regresa a zona de cafe
    runner.finishAndReturnToCoffee(latestMission, 'waiting_approval');
    expect(events.some((e) => e.type === 'mission.completed')).toBe(true);

    vi.advanceTimersByTime(500);
    expect(events.some((e) => e.type === 'agent.zone_changed' && e.targetZone === 'coffee_lounge')).toBe(
      true,
    );

    runner.cancelAll();
  });
});

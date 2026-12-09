import { describe, expect, it, vi } from 'vitest';
import {
  AGENT_PROTOCOL_VERSION,
  type AgentProtocolEvent,
  type AgentStatusChangedEvent,
} from './agent-event.types';
import { AgentEventBus } from './event-bus.service';

function createStatusEvent(overrides: Partial<AgentStatusChangedEvent> = {}): AgentStatusChangedEvent {
  return {
    protocolVersion: AGENT_PROTOCOL_VERSION,
    eventId: 'evt-1',
    agentId: 'agent-1',
    timestamp: '2026-12-09T12:00:00.000Z',
    source: 'local',
    type: 'agent.status_changed',
    previousStatus: 'idle',
    nextStatus: 'working',
    missionId: 'mission-1',
    ...overrides,
  };
}

describe('AgentEventBus', () => {
  it('publica eventos validos hacia suscriptores generales y tipados', () => {
    const bus = new AgentEventBus();
    const receivedAll: AgentProtocolEvent[] = [];
    const receivedStatus: AgentStatusChangedEvent[] = [];

    const unsubAll = bus.subscribe((event) => receivedAll.push(event));
    const unsubType = bus.subscribeType('agent.status_changed', (event) =>
      receivedStatus.push(event),
    );

    const event = createStatusEvent();
    bus.publish(event);

    expect(receivedAll).toHaveLength(1);
    expect(receivedStatus).toHaveLength(1);
    expect(receivedStatus[0]?.nextStatus).toBe('working');
    expect(bus.getHistory()).toHaveLength(1);

    unsubAll();
    unsubType();
    bus.publish(createStatusEvent({ eventId: 'evt-2', nextStatus: 'completed' }));
    expect(receivedAll).toHaveLength(1);
    expect(receivedStatus).toHaveLength(1);
  });

  it('rechaza de forma fail-fast eventos sin agentId o con version invalida', () => {
    const bus = new AgentEventBus();

    expect(() => bus.publish(createStatusEvent({ agentId: '   ' }))).toThrow(/agentId/i);

    const invalidVersion = {
      ...createStatusEvent(),
      protocolVersion: '9.9.9',
    } as unknown as AgentProtocolEvent;

    expect(() => bus.publish(invalidVersion)).toThrow(/protocolo/i);
  });

  it('aisla fallos de un suscriptor sin detener el resto y reporta via onError', () => {
    const onError = vi.fn();
    const bus = new AgentEventBus(onError);
    const healthyHandler = vi.fn();

    bus.subscribe(() => {
      throw new Error('fallo en panel visual');
    });
    bus.subscribe(healthyHandler);

    const event = createStatusEvent();
    bus.publish(event);

    expect(onError).toHaveBeenCalledTimes(1);
    expect(healthyHandler).toHaveBeenCalledWith(event);
  });
});

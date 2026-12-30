import { describe, expect, it } from 'vitest';
import { AGENT_PROTOCOL_VERSION } from '../agent-protocol/agent-event.types';
import { parseBridgeServerMessage } from './bridge-client.service';

describe('bridge-client.service', () => {
  it('parsea mensajes validos del servidor Bridge incluyendo hello y protocol_event', () => {
    const hello = parseBridgeServerMessage(
      JSON.stringify({
        type: 'bridge.hello',
        protocolVersion: AGENT_PROTOCOL_VERSION,
        workers: ['axa'],
        axaMode: 'dry-run',
        axaConfigured: true,
      }),
    );
    expect(hello.type).toBe('bridge.hello');

    const evt = parseBridgeServerMessage(
      JSON.stringify({
        type: 'bridge.protocol_event',
        event: {
          protocolVersion: AGENT_PROTOCOL_VERSION,
          eventId: 'evt-1',
          agentId: 'axa-1',
          timestamp: '2026-12-30T13:00:00.000Z',
          source: 'bridge',
          type: 'agent.status_changed',
          previousStatus: 'idle',
          nextStatus: 'working',
          missionId: 'm-1',
        },
      }),
    );
    expect(evt.type).toBe('bridge.protocol_event');
  });

  it('rechaza de forma fail-fast JSON roto, tipos desconocidos o version incompatible', () => {
    expect(() => parseBridgeServerMessage('{ roto')).toThrow(/JSON valido/i);
    expect(() => parseBridgeServerMessage(JSON.stringify({ type: 'desconocido' }))).toThrow(
      /no soportado/i,
    );
    expect(() =>
      parseBridgeServerMessage(
        JSON.stringify({
          type: 'bridge.hello',
          protocolVersion: '9.9.9',
          workers: ['axa'],
          axaMode: 'dry-run',
          axaConfigured: false,
        }),
      ),
    ).toThrow(/incompatible/i);
  });
});

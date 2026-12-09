import {
  AGENT_PROTOCOL_VERSION,
  type AgentProtocolEvent,
  type AgentProtocolEventType,
} from './agent-event.types';

export type AgentEventHandler<E extends AgentProtocolEvent = AgentProtocolEvent> = (
  event: E,
) => void;

export type AgentBusErrorHandler = (error: unknown, event: AgentProtocolEvent) => void;

const MAX_EVENT_HISTORY = 250;

const KNOWN_EVENT_TYPES: ReadonlySet<AgentProtocolEventType> = new Set([
  'agent.status_changed',
  'agent.zone_changed',
  'agent.log_appended',
  'mission.approval_requested',
  'mission.approval_resolved',
  'mission.completed',
]);

function assertValidProtocolEvent(event: AgentProtocolEvent): void {
  if (!event || typeof event !== 'object') {
    throw new Error('Evento de protocolo invalido: se esperaba un objeto.');
  }
  if (event.protocolVersion !== AGENT_PROTOCOL_VERSION) {
    throw new Error(
      `Version de protocolo no soportada: ${String(event.protocolVersion)}. Se esperaba ${AGENT_PROTOCOL_VERSION}.`,
    );
  }
  if (!event.agentId || !event.agentId.trim()) {
    throw new Error('Evento de protocolo invalido: agentId es obligatorio.');
  }
  if (!event.eventId || !event.eventId.trim()) {
    throw new Error('Evento de protocolo invalido: eventId es obligatorio.');
  }
  if (!KNOWN_EVENT_TYPES.has(event.type)) {
    throw new Error(`Tipo de evento desconocido: ${String(event.type)}.`);
  }
}

export class AgentEventBus {
  private readonly listeners = new Set<AgentEventHandler>();
  private readonly history: AgentProtocolEvent[] = [];
  private readonly onSubscriberError: AgentBusErrorHandler;

  constructor(onSubscriberError?: AgentBusErrorHandler) {
    this.onSubscriberError =
      onSubscriberError ??
      ((error, event) => {
        console.error(`[AgentEventBus] Error procesando ${event.type}:`, error);
      });
  }

  publish(event: AgentProtocolEvent): void {
    assertValidProtocolEvent(event);

    this.history.push(event);
    if (this.history.length > MAX_EVENT_HISTORY) {
      this.history.shift();
    }

    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (error) {
        this.onSubscriberError(error, event);
      }
    }
  }

  subscribe(handler: AgentEventHandler): () => void {
    this.listeners.add(handler);
    return () => {
      this.listeners.delete(handler);
    };
  }

  subscribeType<T extends AgentProtocolEventType>(
    type: T,
    handler: AgentEventHandler<Extract<AgentProtocolEvent, { type: T }>>,
  ): () => void {
    const wrapped: AgentEventHandler = (event) => {
      if (event.type === type) {
        handler(event as Extract<AgentProtocolEvent, { type: T }>);
      }
    };
    return this.subscribe(wrapped);
  }

  getHistory(): readonly AgentProtocolEvent[] {
    return [...this.history];
  }

  clearHistory(): void {
    this.history.length = 0;
  }
}

export const agentEventBus = new AgentEventBus();

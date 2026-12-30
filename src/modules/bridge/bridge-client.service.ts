import {
  AGENT_PROTOCOL_VERSION,
  type AgentProtocolEvent,
} from '../agent-protocol/agent-event.types';
import type {
  BridgeClientCommand,
  BridgeConnectionStatus,
  BridgeHelloMessage,
  BridgeQuoteResultMessage,
  BridgeServerMessage,
} from './bridge.types';

export const DEFAULT_BRIDGE_WS_URL = 'ws://127.0.0.1:4173';

const KNOWN_SERVER_TYPES = new Set<BridgeServerMessage['type']>([
  'bridge.hello',
  'bridge.pong',
  'bridge.protocol_event',
  'quote.result',
  'bridge.error',
]);

export function parseBridgeServerMessage(rawData: string): BridgeServerMessage {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawData);
  } catch {
    throw new Error('Mensaje del Bridge no contiene JSON valido.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Mensaje del Bridge invalido: se esperaba un objeto.');
  }

  const record = parsed as Record<string, unknown>;
  const msgType = record.type as BridgeServerMessage['type'];
  if (!KNOWN_SERVER_TYPES.has(msgType)) {
    throw new Error(`Tipo de mensaje del Bridge no soportado: ${String(record.type)}.`);
  }

  if (msgType === 'bridge.hello' && record.protocolVersion !== AGENT_PROTOCOL_VERSION) {
    throw new Error(
      `Version de protocolo Bridge incompatible: ${String(record.protocolVersion)}.`,
    );
  }

  if (msgType === 'bridge.protocol_event') {
    const event = record.event as Record<string, unknown> | undefined;
    if (!event || event.protocolVersion !== AGENT_PROTOCOL_VERSION) {
      throw new Error('Evento de protocolo Bridge invalido o version incompatible.');
    }
  }

  return parsed as BridgeServerMessage;
}

export interface BridgeClientCallbacks {
  onStatusChange: (status: BridgeConnectionStatus) => void;
  onHello: (hello: BridgeHelloMessage) => void;
  onProtocolEvent: (event: AgentProtocolEvent) => void;
  onQuoteResult: (message: BridgeQuoteResultMessage) => void;
  onError: (message: string, missionId?: string) => void;
}

export class BridgeWebSocketClient {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private intentionallyClosed = false;
  private reconnectDelayMs = 3000;
  private readonly url: string;
  private readonly callbacks: BridgeClientCallbacks;

  constructor(callbacks: BridgeClientCallbacks, url: string = DEFAULT_BRIDGE_WS_URL) {
    this.url = url;
    this.callbacks = callbacks;
  }

  connect(): void {
    if (typeof WebSocket === 'undefined') return;
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.intentionallyClosed = false;
    this.clearReconnect();
    this.callbacks.onStatusChange('connecting');

    try {
      const ws = new WebSocket(this.url);
      this.socket = ws;

      ws.onopen = () => {
        this.reconnectDelayMs = 3000;
        this.callbacks.onStatusChange('connected');
      };

      ws.onmessage = (event) => {
        if (typeof event.data !== 'string') return;
        let message: BridgeServerMessage;
        try {
          message = parseBridgeServerMessage(event.data);
        } catch (error) {
          this.callbacks.onError(
            error instanceof Error ? error.message : 'Error leyendo mensaje del Bridge.',
          );
          return;
        }

        if (message.type === 'bridge.hello') {
          this.callbacks.onHello(message);
        } else if (message.type === 'bridge.protocol_event') {
          this.callbacks.onProtocolEvent(message.event);
        } else if (message.type === 'quote.result') {
          this.callbacks.onQuoteResult(message);
        } else if (message.type === 'bridge.error') {
          this.callbacks.onError(message.message, message.missionId);
        }
      };

      ws.onerror = () => {
        // Silencioso: onclose gestiona el reintento con backoff
      };

      ws.onclose = () => {
        this.socket = null;
        this.callbacks.onStatusChange('disconnected');
        if (!this.intentionallyClosed) {
          this.scheduleReconnect();
        }
      };
    } catch {
      this.callbacks.onStatusChange('disconnected');
      if (!this.intentionallyClosed) {
        this.scheduleReconnect();
      }
    }
  }

  send(command: BridgeClientCommand): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.socket.send(JSON.stringify(command));
    return true;
  }

  disconnect(): void {
    this.intentionallyClosed = true;
    this.clearReconnect();
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.callbacks.onStatusChange('disconnected');
  }

  private scheduleReconnect(): void {
    this.clearReconnect();
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, this.reconnectDelayMs);
    this.reconnectDelayMs = Math.min(10000, this.reconnectDelayMs + 2000);
  }

  private clearReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}

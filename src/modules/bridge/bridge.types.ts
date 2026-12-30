import {
  AGENT_PROTOCOL_VERSION,
  type AgentProtocolEvent,
} from '../agent-protocol/agent-event.types';
import type { InsurerCode } from '../agents/agents.types';
import type { VehicleIntakeData } from '../quotes/quotes.types';

export type BridgeConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface BridgeQuoteResultPayload {
  readonly annualPremium: number | null;
  readonly monthlyPremium: number | null;
  readonly deductibleDamage: string;
  readonly deductibleTheft: string;
  readonly folio: string;
  readonly sourceLabel: string;
  readonly notes: string;
  readonly screenshotPath?: string;
}

export interface BridgeQuoteResultMessage {
  readonly type: 'quote.result';
  readonly jobId: string;
  readonly missionId: string;
  readonly agentId: string;
  readonly insurerCode: InsurerCode;
  readonly result: BridgeQuoteResultPayload;
}

export interface BridgeHelloMessage {
  readonly type: 'bridge.hello';
  readonly protocolVersion: typeof AGENT_PROTOCOL_VERSION;
  readonly workers: readonly InsurerCode[];
  readonly axaMode: 'dry-run' | 'live';
  readonly axaConfigured: boolean;
}

export type BridgeServerMessage =
  | BridgeHelloMessage
  | { readonly type: 'bridge.pong'; readonly timestamp: string }
  | { readonly type: 'bridge.protocol_event'; readonly event: AgentProtocolEvent }
  | BridgeQuoteResultMessage
  | { readonly type: 'bridge.error'; readonly message: string; readonly missionId?: string };

export type BridgeClientCommand =
  | { readonly type: 'bridge.ping' }
  | {
      readonly type: 'quote.start';
      readonly jobId: string;
      readonly missionId: string;
      readonly agentId: string;
      readonly insurerCode: 'axa';
      readonly vehicle: VehicleIntakeData;
      readonly mode?: 'dry-run' | 'live';
    }
  | {
      readonly type: 'quote.resume_human_gate';
      readonly missionId: string;
      readonly decision: 'approved' | 'rejected';
      readonly feedback?: string;
    }
  | { readonly type: 'quote.cancel'; readonly missionId: string };

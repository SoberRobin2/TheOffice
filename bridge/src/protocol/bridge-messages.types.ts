export const AGENT_PROTOCOL_VERSION = '1.0.0' as const;

export type AgentStatus =
  | 'idle'
  | 'planning'
  | 'working'
  | 'waiting_approval'
  | 'error'
  | 'completed';

export type OfficeZone = 'boss_desk' | 'agent_desk' | 'mission_wall' | 'coffee_lounge';
export type AgentSourceMode = 'local' | 'bridge' | 'api';
export type AgentLogLevel = 'info' | 'progress' | 'approval' | 'error' | 'deliverable';
export type InsurerCode = 'axa' | 'chubb' | 'gnp' | 'qualitas' | 'hdi' | 'mapfre';

export interface VehicleIntakeData {
  brand: string;
  model: string;
  year: number | null;
  version: string;
  vin: string;
  plates: string;
  postalCode: string;
  usage: 'particular' | 'plataforma' | 'comercial';
  coverage: 'amplia' | 'limitada' | 'rc';
  paymentFrequency: 'anual' | 'semestral' | 'trimestral' | 'mensual';
  ownerName: string;
  notes: string;
}

export interface AgentEventBase {
  readonly protocolVersion: typeof AGENT_PROTOCOL_VERSION;
  readonly eventId: string;
  readonly agentId: string;
  readonly timestamp: string;
  readonly source: AgentSourceMode;
}

export type AgentProtocolEvent =
  | (AgentEventBase & {
      readonly type: 'agent.status_changed';
      readonly previousStatus: AgentStatus;
      readonly nextStatus: AgentStatus;
      readonly missionId: string | null;
    })
  | (AgentEventBase & {
      readonly type: 'agent.zone_changed';
      readonly targetZone: OfficeZone;
    })
  | (AgentEventBase & {
      readonly type: 'agent.log_appended';
      readonly missionId: string | null;
      readonly level: AgentLogLevel;
      readonly message: string;
    })
  | (AgentEventBase & {
      readonly type: 'mission.approval_requested';
      readonly missionId: string;
      readonly summary: string;
    })
  | (AgentEventBase & {
      readonly type: 'mission.approval_resolved';
      readonly missionId: string;
      readonly decision: 'approved' | 'rejected';
      readonly feedback?: string;
    })
  | (AgentEventBase & {
      readonly type: 'mission.completed';
      readonly missionId: string;
      readonly deliverableSummary: string;
    });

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

export interface QuoteStartCommand {
  readonly type: 'quote.start';
  readonly jobId: string;
  readonly missionId: string;
  readonly agentId: string;
  readonly insurerCode: 'axa';
  readonly vehicle: VehicleIntakeData;
  readonly mode?: 'dry-run' | 'live';
}

export interface QuoteResumeHumanGateCommand {
  readonly type: 'quote.resume_human_gate';
  readonly missionId: string;
  readonly decision: 'approved' | 'rejected';
  readonly feedback?: string;
}

export interface QuoteCancelCommand {
  readonly type: 'quote.cancel';
  readonly missionId: string;
}

export type BridgeClientCommand =
  | { readonly type: 'bridge.ping' }
  | QuoteStartCommand
  | QuoteResumeHumanGateCommand
  | QuoteCancelCommand;

export type BridgeServerMessage =
  | {
      readonly type: 'bridge.hello';
      readonly protocolVersion: typeof AGENT_PROTOCOL_VERSION;
      readonly workers: readonly ['axa'];
      readonly axaMode: 'dry-run' | 'live';
      readonly axaConfigured: boolean;
    }
  | {
      readonly type: 'bridge.pong';
      readonly timestamp: string;
    }
  | {
      readonly type: 'bridge.protocol_event';
      readonly event: AgentProtocolEvent;
    }
  | {
      readonly type: 'quote.result';
      readonly jobId: string;
      readonly missionId: string;
      readonly agentId: string;
      readonly insurerCode: 'axa';
      readonly result: BridgeQuoteResultPayload;
    }
  | {
      readonly type: 'bridge.error';
      readonly message: string;
      readonly missionId?: string;
    };

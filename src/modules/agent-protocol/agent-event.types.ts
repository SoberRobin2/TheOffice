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

export interface AgentEventBase {
  readonly protocolVersion: typeof AGENT_PROTOCOL_VERSION;
  readonly eventId: string;
  readonly agentId: string;
  readonly timestamp: string;
  readonly source: AgentSourceMode;
}

export interface AgentStatusChangedEvent extends AgentEventBase {
  readonly type: 'agent.status_changed';
  readonly previousStatus: AgentStatus;
  readonly nextStatus: AgentStatus;
  readonly missionId: string | null;
}

export interface AgentZoneChangedEvent extends AgentEventBase {
  readonly type: 'agent.zone_changed';
  readonly targetZone: OfficeZone;
}

export interface AgentLogAppendedEvent extends AgentEventBase {
  readonly type: 'agent.log_appended';
  readonly missionId: string | null;
  readonly level: AgentLogLevel;
  readonly message: string;
}

export interface MissionApprovalRequestedEvent extends AgentEventBase {
  readonly type: 'mission.approval_requested';
  readonly missionId: string;
  readonly summary: string;
}

export interface MissionApprovalResolvedEvent extends AgentEventBase {
  readonly type: 'mission.approval_resolved';
  readonly missionId: string;
  readonly decision: 'approved' | 'rejected';
  readonly feedback?: string;
}

export interface MissionCompletedEvent extends AgentEventBase {
  readonly type: 'mission.completed';
  readonly missionId: string;
  readonly deliverableSummary: string;
}

export type AgentProtocolEvent =
  | AgentStatusChangedEvent
  | AgentZoneChangedEvent
  | AgentLogAppendedEvent
  | MissionApprovalRequestedEvent
  | MissionApprovalResolvedEvent
  | MissionCompletedEvent;

export type AgentProtocolEventType = AgentProtocolEvent['type'];

export const VALID_AGENT_STATUSES: readonly AgentStatus[] = [
  'idle',
  'planning',
  'working',
  'waiting_approval',
  'error',
  'completed',
];

export const VALID_OFFICE_ZONES: readonly OfficeZone[] = [
  'boss_desk',
  'agent_desk',
  'mission_wall',
  'coffee_lounge',
];

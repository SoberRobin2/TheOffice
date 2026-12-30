import Dexie, { type EntityTable } from 'dexie';
import type {
  AgentLogLevel,
  AgentSourceMode,
  AgentStatus,
  OfficeZone,
} from '../../modules/agent-protocol/agent-event.types';
import type { AgentKind, InsurerCode } from '../../modules/agents/agents.types';
import type {
  DocumentKind,
  QuoteJobStatus,
  SubAgentQuoteTask,
  VehicleIntakeData,
} from '../../modules/quotes/quotes.types';

export interface AgentRecord {
  id: string;
  slotIndex: number; // 0..5 (6 puestos escalables en la oficina boutique)
  name: string;
  role: string;
  specialty: string;
  accentColor: string;
  sourceMode: AgentSourceMode;
  agentKind?: AgentKind;
  insurerCode?: InsurerCode | null;
  status: AgentStatus;
  currentZone: OfficeZone;
  currentMissionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export type MissionLifecycleStatus =
  | 'queued'
  | 'planning'
  | 'in_progress'
  | 'waiting_approval'
  | 'completed'
  | 'error';

export interface MissionStepRecord {
  id: string;
  label: string;
  completed: boolean;
}

export interface MissionRecord {
  id: string;
  title: string;
  objective: string;
  assignedAgentId: string;
  status: MissionLifecycleStatus;
  requiresApproval: boolean;
  steps: MissionStepRecord[];
  currentStepIndex: number;
  deliverableSummary: string;
  approvalFeedback: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AgentLogRecord {
  id: string;
  agentId: string;
  missionId: string | null;
  level: AgentLogLevel;
  message: string;
  timestamp: string;
}

export type BossTaskPriority = 'low' | 'medium' | 'high';

export interface BossTaskRecord {
  id: string;
  title: string;
  completed: boolean;
  priority: BossTaskPriority;
  createdAt: string;
  updatedAt: string;
}

export interface BossNoteRecord {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuoteJobRecord {
  id: string;
  directorAgentId: string;
  documentKind: DocumentKind;
  sourceDocumentName: string;
  rawExtractedText: string;
  vehicle: VehicleIntakeData;
  status: QuoteJobStatus;
  subQuotes: SubAgentQuoteTask[];
  createdAt: string;
  updatedAt: string;
}

export class TheOfficeDatabase extends Dexie {
  agents!: EntityTable<AgentRecord, 'id'>;
  missions!: EntityTable<MissionRecord, 'id'>;
  agentLogs!: EntityTable<AgentLogRecord, 'id'>;
  bossTasks!: EntityTable<BossTaskRecord, 'id'>;
  bossNotes!: EntityTable<BossNoteRecord, 'id'>;
  quoteJobs!: EntityTable<QuoteJobRecord, 'id'>;

  constructor(databaseName = 'theoffice-db') {
    super(databaseName);
    this.version(1).stores({
      agents: 'id, slotIndex, status, updatedAt',
      missions: 'id, assignedAgentId, status, updatedAt',
      agentLogs: 'id, agentId, missionId, timestamp',
      bossTasks: 'id, completed, priority, updatedAt',
      bossNotes: 'id, pinned, updatedAt',
    });
    this.version(2).stores({
      agents: 'id, slotIndex, status, updatedAt',
      missions: 'id, assignedAgentId, status, updatedAt',
      agentLogs: 'id, agentId, missionId, timestamp',
      bossTasks: 'id, completed, priority, updatedAt',
      bossNotes: 'id, pinned, updatedAt',
      quoteJobs: 'id, directorAgentId, status, updatedAt',
    });
  }
}

export function createOfficeDatabase(databaseName?: string): TheOfficeDatabase {
  return new TheOfficeDatabase(databaseName);
}

export const officeDb = createOfficeDatabase();

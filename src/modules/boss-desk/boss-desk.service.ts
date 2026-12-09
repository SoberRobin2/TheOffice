import type {
  AgentRecord,
  BossNoteRecord,
  BossTaskPriority,
  BossTaskRecord,
  MissionRecord,
} from '../../shared/storage/db';
import { MAX_AGENTS } from '../agents/agents.types';

export interface TeamOverviewMetrics {
  readonly totalAgents: number;
  readonly availableSlots: number;
  readonly working: number;
  readonly planning: number;
  readonly waitingApproval: number;
  readonly error: number;
  readonly idle: number;
  readonly pendingApprovalsCount: number;
}

export function createBossTaskEntity(
  title: string,
  priority: BossTaskPriority = 'medium',
  nowIso: string = new Date().toISOString(),
  id: string = crypto.randomUUID(),
): BossTaskRecord {
  const cleaned = title.trim();
  if (!cleaned) {
    throw new Error('La tarea del Jefe necesita un titulo.');
  }

  return {
    id,
    title: cleaned,
    completed: false,
    priority,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function toggleBossTaskEntity(
  task: BossTaskRecord,
  nowIso: string = new Date().toISOString(),
): BossTaskRecord {
  return {
    ...task,
    completed: !task.completed,
    updatedAt: nowIso,
  };
}

export function createBossNoteEntity(
  title: string,
  content: string,
  pinned = false,
  nowIso: string = new Date().toISOString(),
  id: string = crypto.randomUUID(),
): BossNoteRecord {
  const cleanedTitle = title.trim();
  const cleanedContent = content.trim();
  if (!cleanedTitle && !cleanedContent) {
    throw new Error('La nota necesita al menos un titulo o contenido.');
  }

  return {
    id,
    title: cleanedTitle || 'Nota rapida',
    content: cleanedContent,
    pinned,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function toggleBossNotePinEntity(
  note: BossNoteRecord,
  nowIso: string = new Date().toISOString(),
): BossNoteRecord {
  return {
    ...note,
    pinned: !note.pinned,
    updatedAt: nowIso,
  };
}

export function sortBossNotes(notes: readonly BossNoteRecord[]): BossNoteRecord[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function computeTeamOverview(
  agents: readonly AgentRecord[],
  missions: readonly MissionRecord[],
): TeamOverviewMetrics {
  let working = 0;
  let planning = 0;
  let waitingApproval = 0;
  let error = 0;
  let idle = 0;

  for (const agent of agents) {
    switch (agent.status) {
      case 'working':
        working++;
        break;
      case 'planning':
      case 'completed':
        planning++;
        break;
      case 'waiting_approval':
        waitingApproval++;
        break;
      case 'error':
        error++;
        break;
      case 'idle':
        idle++;
        break;
    }
  }

  const pendingApprovalsCount = missions.filter(
    (mission) => mission.status === 'waiting_approval',
  ).length;

  return {
    totalAgents: agents.length,
    availableSlots: Math.max(0, MAX_AGENTS - agents.length),
    working,
    planning,
    waitingApproval,
    error,
    idle,
    pendingApprovalsCount,
  };
}

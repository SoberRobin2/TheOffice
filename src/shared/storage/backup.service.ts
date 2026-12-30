import {
  VALID_AGENT_STATUSES,
  VALID_OFFICE_ZONES,
} from '../../modules/agent-protocol/agent-event.types';
import {
  officeDb,
  type AgentLogRecord,
  type AgentRecord,
  type BossNoteRecord,
  type BossTaskRecord,
  type MissionRecord,
  type QuoteJobRecord,
  type TheOfficeDatabase,
} from './db';

export const BACKUP_SCHEMA_VERSION = 1 as const;
export const BACKUP_APP_NAME = 'TheOffice' as const;
export const MAX_OFFICE_AGENTS = 6;

export interface OfficeBackupData {
  agents: AgentRecord[];
  missions: MissionRecord[];
  agentLogs: AgentLogRecord[];
  bossTasks: BossTaskRecord[];
  bossNotes: BossNoteRecord[];
  quoteJobs?: QuoteJobRecord[];
}

export interface OfficeBackupPayload {
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  appName: typeof BACKUP_APP_NAME;
  exportedAt: string;
  data: OfficeBackupData;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNonEmptyString(value: unknown, fieldPath: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Respaldo invalido: el campo "${fieldPath}" debe ser texto no vacio.`);
  }
  return value;
}

function validateAgents(rawAgents: unknown): AgentRecord[] {
  if (!Array.isArray(rawAgents)) {
    throw new Error('Respaldo invalido: "data.agents" debe ser una lista.');
  }
  if (rawAgents.length > MAX_OFFICE_AGENTS) {
    throw new Error(
      `Respaldo invalido: se excede el cupo maximo de ${MAX_OFFICE_AGENTS} agentes.`,
    );
  }

  const usedSlots = new Set<number>();
  for (let index = 0; index < rawAgents.length; index++) {
    const item = rawAgents[index];
    if (!isPlainRecord(item)) {
      throw new Error(`Respaldo invalido: agents[${index}] no es un objeto.`);
    }
    assertNonEmptyString(item.id, `agents[${index}].id`);
    assertNonEmptyString(item.name, `agents[${index}].name`);
    assertNonEmptyString(item.role, `agents[${index}].role`);

    const slot = item.slotIndex;
    if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < 0 || slot >= MAX_OFFICE_AGENTS) {
      throw new Error(
        `Respaldo invalido: agents[${index}].slotIndex debe ser un entero entre 0 y ${MAX_OFFICE_AGENTS - 1}.`,
      );
    }
    if (usedSlots.has(slot)) {
      throw new Error(`Respaldo invalido: el escritorio ${slot} esta duplicado.`);
    }
    usedSlots.add(slot);

    if (!VALID_AGENT_STATUSES.includes(item.status as AgentRecord['status'])) {
      throw new Error(`Respaldo invalido: estado de agente no reconocido en agents[${index}].`);
    }
    if (!VALID_OFFICE_ZONES.includes(item.currentZone as AgentRecord['currentZone'])) {
      throw new Error(`Respaldo invalido: zona de oficina no reconocida en agents[${index}].`);
    }
  }

  return rawAgents as AgentRecord[];
}

function validateArrayField<T>(raw: unknown, fieldName: string): T[] {
  if (!Array.isArray(raw)) {
    throw new Error(`Respaldo invalido: "data.${fieldName}" debe ser una lista.`);
  }
  return raw as T[];
}

export function parseAndValidateBackup(rawJson: string): OfficeBackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('El archivo de respaldo no contiene JSON valido.');
  }

  if (!isPlainRecord(parsed)) {
    throw new Error('Respaldo invalido: la raiz debe ser un objeto JSON.');
  }
  if (parsed.appName !== BACKUP_APP_NAME) {
    throw new Error(`Respaldo invalido: el archivo no pertenece a ${BACKUP_APP_NAME}.`);
  }
  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    throw new Error(
      `Respaldo invalido: version de esquema ${String(parsed.schemaVersion)} no soportada.`,
    );
  }
  if (!isPlainRecord(parsed.data)) {
    throw new Error('Respaldo invalido: falta la seccion "data".');
  }

  const agents = validateAgents(parsed.data.agents);
  const missions = validateArrayField<MissionRecord>(parsed.data.missions, 'missions');
  const agentLogs = validateArrayField<AgentLogRecord>(parsed.data.agentLogs, 'agentLogs');
  const bossTasks = validateArrayField<BossTaskRecord>(parsed.data.bossTasks, 'bossTasks');
  const bossNotes = validateArrayField<BossNoteRecord>(parsed.data.bossNotes, 'bossNotes');
  const quoteJobs =
    parsed.data.quoteJobs === undefined
      ? []
      : validateArrayField<QuoteJobRecord>(parsed.data.quoteJobs, 'quoteJobs');

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appName: BACKUP_APP_NAME,
    exportedAt:
      typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    data: {
      agents,
      missions,
      agentLogs,
      bossTasks,
      bossNotes,
      quoteJobs,
    },
  };
}

export async function exportOfficeBackup(
  db: TheOfficeDatabase = officeDb,
): Promise<OfficeBackupPayload> {
  const data = await db.transaction(
    'r',
    [db.agents, db.missions, db.agentLogs, db.bossTasks, db.bossNotes, db.quoteJobs],
    async () => {
      const [agents, missions, agentLogs, bossTasks, bossNotes, quoteJobs] = await Promise.all([
        db.agents.toArray(),
        db.missions.toArray(),
        db.agentLogs.toArray(),
        db.bossTasks.toArray(),
        db.bossNotes.toArray(),
        db.quoteJobs.toArray(),
      ]);
      return { agents, missions, agentLogs, bossTasks, bossNotes, quoteJobs };
    },
  );

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appName: BACKUP_APP_NAME,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export async function importOfficeBackup(
  rawJson: string,
  db: TheOfficeDatabase = officeDb,
): Promise<OfficeBackupPayload> {
  // Valida completamente antes de tocar la base actual (fail-fast atomico)
  const payload = parseAndValidateBackup(rawJson);
  const quoteJobs = payload.data.quoteJobs ?? [];

  await db.transaction(
    'rw',
    [db.agents, db.missions, db.agentLogs, db.bossTasks, db.bossNotes, db.quoteJobs],
    async () => {
      await Promise.all([
        db.agents.clear(),
        db.missions.clear(),
        db.agentLogs.clear(),
        db.bossTasks.clear(),
        db.bossNotes.clear(),
        db.quoteJobs.clear(),
      ]);

      await Promise.all([
        payload.data.agents.length > 0 ? db.agents.bulkPut(payload.data.agents) : Promise.resolve(),
        payload.data.missions.length > 0
          ? db.missions.bulkPut(payload.data.missions)
          : Promise.resolve(),
        payload.data.agentLogs.length > 0
          ? db.agentLogs.bulkPut(payload.data.agentLogs)
          : Promise.resolve(),
        payload.data.bossTasks.length > 0
          ? db.bossTasks.bulkPut(payload.data.bossTasks)
          : Promise.resolve(),
        payload.data.bossNotes.length > 0
          ? db.bossNotes.bulkPut(payload.data.bossNotes)
          : Promise.resolve(),
        quoteJobs.length > 0 ? db.quoteJobs.bulkPut(quoteJobs) : Promise.resolve(),
      ]);
    },
  );

  return payload;
}

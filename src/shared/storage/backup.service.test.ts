import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  BACKUP_APP_NAME,
  BACKUP_SCHEMA_VERSION,
  exportOfficeBackup,
  importOfficeBackup,
  parseAndValidateBackup,
} from './backup.service';
import { createOfficeDatabase, type AgentRecord, type TheOfficeDatabase } from './db';

function createSampleAgent(overrides: Partial<AgentRecord> = {}): AgentRecord {
  return {
    id: 'agent-alpha',
    slotIndex: 0,
    name: 'Atlas',
    role: 'Arquitecto',
    specialty: 'Diseno de sistemas',
    accentColor: '#D97757',
    sourceMode: 'local',
    status: 'idle',
    currentZone: 'coffee_lounge',
    currentMissionId: null,
    createdAt: '2026-12-09T12:00:00.000Z',
    updatedAt: '2026-12-09T12:00:00.000Z',
    ...overrides,
  };
}

describe('backup.service', () => {
  let db: TheOfficeDatabase;

  beforeEach(() => {
    db = createOfficeDatabase(`theoffice-test-${crypto.randomUUID()}`);
  });

  afterEach(async () => {
    await db.delete();
  });

  it('exporta e importa de forma integra todas las tablas en IndexedDB', async () => {
    const agent = createSampleAgent();
    await db.agents.put(agent);
    await db.bossTasks.put({
      id: 'task-1',
      title: 'Revisar entrega de Atlas',
      completed: false,
      priority: 'high',
      createdAt: '2026-12-09T12:00:00.000Z',
      updatedAt: '2026-12-09T12:00:00.000Z',
    });

    await db.quoteJobs.put({
      id: 'quote-1',
      directorAgentId: 'dir-1',
      documentKind: 'tarjeta_circulacion',
      sourceDocumentName: 'tarjeta.jpg',
      rawExtractedText: 'NISSAN VERSA 2022',
      vehicle: {
        brand: 'NISSAN',
        model: 'VERSA',
        year: 2022,
        version: 'Advance',
        vin: '3N1CN8AE1NL801234',
        plates: 'ABC-123-D',
        postalCode: '06700',
        usage: 'particular',
        coverage: 'amplia',
        paymentFrequency: 'anual',
        ownerName: 'Juan Perez',
        notes: '',
      },
      status: 'completed',
      subQuotes: [],
      createdAt: '2026-12-30T12:00:00.000Z',
      updatedAt: '2026-12-30T12:00:00.000Z',
    });

    const exported = await exportOfficeBackup(db);
    expect(exported.appName).toBe(BACKUP_APP_NAME);
    expect(exported.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(exported.data.agents).toHaveLength(1);
    expect(exported.data.bossTasks).toHaveLength(1);
    expect(exported.data.quoteJobs).toHaveLength(1);

    const restoredDb = createOfficeDatabase(`theoffice-restore-${crypto.randomUUID()}`);
    try {
      await importOfficeBackup(JSON.stringify(exported), restoredDb);
      const restoredAgents = await restoredDb.agents.toArray();
      const restoredTasks = await restoredDb.bossTasks.toArray();
      const restoredQuotes = await restoredDb.quoteJobs.toArray();
      expect(restoredAgents).toEqual([agent]);
      expect(restoredTasks).toHaveLength(1);
      expect(restoredTasks[0]?.title).toBe('Revisar entrega de Atlas');
      expect(restoredQuotes).toHaveLength(1);
      expect(restoredQuotes[0]?.vehicle.model).toBe('VERSA');
    } finally {
      await restoredDb.delete();
    }
  });

  it('mantiene compatibilidad con respaldos v1 que no incluyen quoteJobs', () => {
    const legacyV1Payload = JSON.stringify({
      schemaVersion: BACKUP_SCHEMA_VERSION,
      appName: BACKUP_APP_NAME,
      exportedAt: '2026-12-09T12:00:00.000Z',
      data: {
        agents: [createSampleAgent()],
        missions: [],
        agentLogs: [],
        bossTasks: [],
        bossNotes: [],
      },
    });

    const parsed = parseAndValidateBackup(legacyV1Payload);
    expect(parsed.data.quoteJobs).toEqual([]);
  });

  it('rechaza payloads corruptos sin borrar los datos existentes', async () => {
    const existing = createSampleAgent();
    await db.agents.put(existing);

    await expect(importOfficeBackup('{ json roto', db)).rejects.toThrow(/JSON valido/i);
    expect(await db.agents.toArray()).toEqual([existing]);
  });

  it('rechaza respaldos con escritorios duplicados o mas de 6 agentes', () => {
    const duplicateSlotPayload = JSON.stringify({
      schemaVersion: BACKUP_SCHEMA_VERSION,
      appName: BACKUP_APP_NAME,
      exportedAt: '2026-12-09T12:00:00.000Z',
      data: {
        agents: [
          createSampleAgent({ id: 'a1', slotIndex: 2 }),
          createSampleAgent({ id: 'a2', slotIndex: 2 }),
        ],
        missions: [],
        agentLogs: [],
        bossTasks: [],
        bossNotes: [],
      },
    });

    expect(() => parseAndValidateBackup(duplicateSlotPayload)).toThrow(/duplicado/i);

    const tooManyAgentsPayload = JSON.stringify({
      schemaVersion: BACKUP_SCHEMA_VERSION,
      appName: BACKUP_APP_NAME,
      exportedAt: '2026-12-09T12:00:00.000Z',
      data: {
        agents: Array.from({ length: 7 }, (_, idx) =>
          createSampleAgent({ id: `a-${idx}`, slotIndex: idx % 6 }),
        ),
        missions: [],
        agentLogs: [],
        bossTasks: [],
        bossNotes: [],
      },
    });

    expect(() => parseAndValidateBackup(tooManyAgentsPayload)).toThrow(/cupo maximo/i);
  });
});

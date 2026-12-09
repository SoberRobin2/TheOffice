import { officeDb, type AgentRecord, type TheOfficeDatabase } from '../../shared/storage/db';
import { createAgentEntity } from './agents.service';
import { DEFAULT_STARTER_AGENT_INPUT } from './agents.types';

export async function listAgents(db: TheOfficeDatabase = officeDb): Promise<AgentRecord[]> {
  return db.agents.orderBy('slotIndex').toArray();
}

export async function saveAgent(
  agent: AgentRecord,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.agents.put(agent);
}

export async function removeAgent(
  agentId: string,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.agents.delete(agentId);
}

export async function seedStarterAgentIfEmpty(
  db: TheOfficeDatabase = officeDb,
): Promise<AgentRecord[]> {
  const current = await listAgents(db);
  if (current.length > 0) {
    return current;
  }

  const starter = createAgentEntity([], DEFAULT_STARTER_AGENT_INPUT);
  await saveAgent(starter, db);
  return [starter];
}

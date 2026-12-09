import {
  officeDb,
  type AgentLogRecord,
  type MissionRecord,
  type TheOfficeDatabase,
} from '../../shared/storage/db';

const MAX_LOGS_LOADED = 200;

export async function listMissions(db: TheOfficeDatabase = officeDb): Promise<MissionRecord[]> {
  return db.missions.orderBy('updatedAt').reverse().toArray();
}

export async function saveMission(
  mission: MissionRecord,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.missions.put(mission);
}

export async function listRecentAgentLogs(
  db: TheOfficeDatabase = officeDb,
): Promise<AgentLogRecord[]> {
  return db.agentLogs.orderBy('timestamp').reverse().limit(MAX_LOGS_LOADED).toArray();
}

export async function saveAgentLog(
  log: AgentLogRecord,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.agentLogs.put(log);
}

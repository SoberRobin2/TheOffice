import {
  officeDb,
  type BossNoteRecord,
  type BossTaskRecord,
  type TheOfficeDatabase,
} from '../../shared/storage/db';

export async function listBossTasks(db: TheOfficeDatabase = officeDb): Promise<BossTaskRecord[]> {
  return db.bossTasks.orderBy('updatedAt').reverse().toArray();
}

export async function saveBossTask(
  task: BossTaskRecord,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.bossTasks.put(task);
}

export async function removeBossTask(
  taskId: string,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.bossTasks.delete(taskId);
}

export async function listBossNotes(db: TheOfficeDatabase = officeDb): Promise<BossNoteRecord[]> {
  return db.bossNotes.orderBy('updatedAt').reverse().toArray();
}

export async function saveBossNote(
  note: BossNoteRecord,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.bossNotes.put(note);
}

export async function removeBossNote(
  noteId: string,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.bossNotes.delete(noteId);
}

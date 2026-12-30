import {
  officeDb,
  type QuoteJobRecord,
  type TheOfficeDatabase,
} from '../../shared/storage/db';

export async function listQuoteJobs(
  db: TheOfficeDatabase = officeDb,
): Promise<QuoteJobRecord[]> {
  return db.quoteJobs.orderBy('updatedAt').reverse().toArray();
}

export async function saveQuoteJob(
  job: QuoteJobRecord,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.quoteJobs.put(job);
}

export async function deleteQuoteJob(
  jobId: string,
  db: TheOfficeDatabase = officeDb,
): Promise<void> {
  await db.quoteJobs.delete(jobId);
}

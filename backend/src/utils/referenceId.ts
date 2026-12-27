import { ClientSession } from 'mongoose';
import { Counter } from '../models/Counter';

/**
 * Atomically generates a sequential human-readable lead reference ID
 * formatted as `CF-YYYY-NNNN` (e.g. `CF-2026-0042`).
 */
export async function generateLeadReferenceId(session?: ClientSession): Promise<string> {
  const year = new Date().getFullYear();
  const counterId = `lead_ref_${year}`;

  const counter = await Counter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, session },
  );

  const paddedSeq = String(counter.seq).padStart(4, '0');
  return `CF-${year}-${paddedSeq}`;
}

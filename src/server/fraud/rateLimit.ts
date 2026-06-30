import { lte, sql } from 'drizzle-orm';

import { getDb } from '../db/client.ts';
import { rateLimits } from '../db/schema.ts';

export const checkRateLimit = async (
  key: string,
  maximum: number,
  windowMs: number,
) => {
  if (
    !key ||
    !Number.isInteger(maximum) ||
    maximum <= 0 ||
    !Number.isInteger(windowMs) ||
    windowMs <= 0
  ) {
    throw new Error('Invalid rate limit');
  }

  const db = getDb();
  await db.delete(rateLimits).where(lte(rateLimits.resetsAt, sql`now()`));
  const [entry] = await db
    .insert(rateLimits)
    .values({
      key,
      resetsAt: sql`now() + (${windowMs} * interval '1 millisecond')`,
    })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });

  return Boolean(entry && entry.count <= maximum);
};

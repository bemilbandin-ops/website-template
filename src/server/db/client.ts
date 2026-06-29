import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema.ts';

const createDatabase = () => {
  const url = import.meta.env?.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');

  return drizzle(postgres(url, { prepare: false }), { schema });
};

let database: ReturnType<typeof createDatabase> | undefined;

export const getDb = () => (database ??= createDatabase());

export type Database = ReturnType<typeof createDatabase>;

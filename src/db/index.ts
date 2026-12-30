import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & { __draftDb?: NodePgDatabase };

/** Conexão única com o PostgreSQL. Só é usada quando DATABASE_URL está definida. */
export function getDb(): NodePgDatabase {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não definida.");
  return (globalForDb.__draftDb ??= drizzle(new Pool({ connectionString: process.env.DATABASE_URL })));
}

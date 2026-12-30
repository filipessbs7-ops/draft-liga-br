import { getDb } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!process.env.DATABASE_URL) return Response.json({ ok: true, storage: "arquivo" });
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ ok: true, storage: "postgresql" });
  } catch {
    return Response.json({ ok: false, storage: "postgresql" }, { status: 500 });
  }
}

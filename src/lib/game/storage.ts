import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { rooms } from "@/db/schema";
import type { GameState } from "./types";

export interface RoomRecord {
  id: string;
  code: string;
  state: GameState;
  version: number;
}

/** Onde as salas ficam guardadas. `save` só grava se ninguém alterou a sala antes. */
export interface RoomStorage {
  load(code: string): Promise<RoomRecord | null>;
  /** Retorna null se o código já existir. */
  create(code: string, state: GameState): Promise<RoomRecord | null>;
  save(record: RoomRecord, state: GameState): Promise<RoomRecord | null>;
}

/* ------------------------------ PostgreSQL ------------------------------ */

const postgresStorage: RoomStorage = {
  async load(code) {
    const [r] = await getDb().select().from(rooms).where(eq(rooms.code, code)).limit(1);
    return r ? { id: r.id, code: r.code, state: r.state, version: r.version } : null;
  },
  async create(code, state) {
    const [r] = await getDb()
      .insert(rooms)
      .values({ code, state, version: 1 })
      .onConflictDoNothing()
      .returning({ id: rooms.id });
    return r ? { id: r.id, code, state, version: 1 } : null;
  },
  async save(record, state) {
    const version = record.version + 1;
    const updated = await getDb()
      .update(rooms)
      .set({ state, version, updatedAt: new Date() })
      .where(and(eq(rooms.id, record.id), eq(rooms.version, record.version)))
      .returning({ id: rooms.id });
    return updated.length ? { ...record, state, version } : null;
  },
};

/* ---------------- Sem banco: memória + um arquivo por sala ---------------- */

const DATA_DIR = path.join(process.cwd(), ".data", "rooms");
const globalStore = globalThis as unknown as { __draftRooms?: Map<string, RoomRecord> };
const memory = (globalStore.__draftRooms ??= new Map<string, RoomRecord>());

const fileOf = (code: string) => path.join(DATA_DIR, `${code}.json`);

async function persist(record: RoomRecord): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  // Grava em outro arquivo e troca, para nunca deixar a sala pela metade.
  const tmp = `${fileOf(record.code)}.${crypto.randomUUID()}.tmp`;
  await writeFile(tmp, JSON.stringify(record));
  await rename(tmp, fileOf(record.code));
}

const fileStorage: RoomStorage = {
  async load(code) {
    const cached = memory.get(code);
    if (cached) return cached;
    try {
      const record = JSON.parse(await readFile(fileOf(code), "utf8")) as RoomRecord;
      const newer = memory.get(code);
      if (newer) return newer;
      memory.set(code, record);
      return record;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  },
  async create(code, state) {
    if (await this.load(code)) return null;
    const record = { id: crypto.randomUUID(), code, state, version: 1 };
    memory.set(code, record);
    await persist(record);
    return record;
  },
  async save(record, state) {
    if (memory.get(record.code)?.version !== record.version) return null;
    const next = { ...record, state, version: record.version + 1 };
    memory.set(record.code, next);
    queueWrite(next.code);
    return next;
  },
};

// Uma gravação por vez em cada sala; sempre grava a versão mais nova.
const writing = new Map<string, Promise<void>>();
function queueWrite(code: string): void {
  const previous = writing.get(code) ?? Promise.resolve();
  const job = previous
    .then(() => persist(memory.get(code)!))
    .catch((e) => console.error(`[salas] não foi possível gravar ${code}:`, e))
    .finally(() => {
      if (writing.get(code) === job) writing.delete(code);
    });
  writing.set(code, job);
}

export const storage: RoomStorage = process.env.DATABASE_URL ? postgresStorage : fileStorage;

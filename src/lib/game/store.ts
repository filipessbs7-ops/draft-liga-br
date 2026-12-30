import { applyAction, type ActionPayload } from "./actions";
import { advance, createGameState, needsAdvance } from "./engine";
import { storage, type RoomRecord } from "./storage";
import type { GameState, Seat } from "./types";

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 5;
const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);
const MAX_ATTEMPTS = 5;

export interface SanitizedRoom {
  id: string;
  code: string;
  state: GameState;
  version: number;
}

function genCode(): string {
  let s = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    s += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return s;
}

/** Remove segredos antes de trafegar pela rede */
export function sanitizeState(state: GameState): GameState {
  const { secrets, ...rest } = state;
  return rest;
}

const sanitize = (r: RoomRecord): SanitizedRoom => ({ ...r, state: sanitizeState(r.state) });

async function loadRoom(code: string): Promise<RoomRecord | null> {
  const upper = code.trim().toUpperCase();
  return CODE_PATTERN.test(upper) ? storage.load(upper) : null;
}

/**
 * Altera a sala sobre uma cópia: se a mudança falhar, nada é gravado; se outro
 * jogador gravou antes, relê e tenta de novo.
 */
async function updateRoom(code: string, change: (state: GameState) => void): Promise<RoomRecord> {
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const record = await loadRoom(code);
    if (!record) throw new Error("Sala não encontrada. Confira o código.");
    const state = structuredClone(record.state);
    change(state);
    const saved = await storage.save(record, state);
    if (saved) return saved;
  }
  throw new Error("Muitas jogadas ao mesmo tempo. Tente novamente.");
}

export async function getRoom(code: string): Promise<SanitizedRoom | null> {
  const now = Date.now();
  let record = await loadRoom(code);
  if (!record) return null;
  if (needsAdvance(record.state, now)) {
    record = await updateRoom(code, (state) => {
      if (needsAdvance(state, now)) advance(state, now);
    });
  }
  return sanitize(record);
}

export async function createRoom(
  hostName: string
): Promise<{ room: SanitizedRoom; seatId: string; secret: string }> {
  const seatId = crypto.randomUUID();
  const secret = crypto.randomUUID();
  const hostSeat: Seat = {
    id: seatId,
    name: hostName || "Técnico 1",
    isCpu: false,
    clubId: null,
    ready: false,
  };

  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const code = genCode();
    const state = createGameState(code, hostSeat);
    state.secrets = { [seatId]: secret };
    const record = await storage.create(code, state);
    if (record) return { room: sanitize(record), seatId, secret };
  }
  throw new Error("Não foi possível criar a sala. Tente novamente.");
}

export async function joinRoom(
  code: string,
  name: string
): Promise<{ room: SanitizedRoom; seatId: string; secret: string }> {
  const seatId = crypto.randomUUID();
  const secret = crypto.randomUUID();
  const record = await updateRoom(code, (state) => {
    if (state.status !== "lobby") throw new Error("Esta partida já começou.");
    if (state.seats.length >= state.settings.maxPlayers) throw new Error("Esta sala já está cheia.");
    state.seats.push({
      id: seatId,
      name: name || `Técnico ${state.seats.length + 1}`,
      isCpu: false,
      clubId: null,
      ready: false,
    });
    state.secrets = { ...state.secrets, [seatId]: secret };
  });
  return { room: sanitize(record), seatId, secret };
}

export async function performAction(
  code: string,
  seatId: string,
  secret: string,
  action: string,
  payload: ActionPayload
): Promise<SanitizedRoom> {
  const now = Date.now();
  const record = await updateRoom(code, (state) => {
    const expected = state.secrets?.[seatId];
    if (!expected || expected !== secret) throw new Error("Autenticação inválida do jogador.");
    advance(state, now);
    applyAction(state, seatId, action, payload, now);
    advance(state, now);
  });
  return sanitize(record);
}

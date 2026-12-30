export type Pos = "G" | "D" | "M" | "F";
export type Division = "A" | "B";
export type Status = "lobby" | "teams" | "draft" | "season" | "seasonEnd";

export type Formation = "4-3-3" | "4-4-2" | "3-5-2" | "4-5-1" | "5-3-2" | "3-4-3";
export type Style = "defensivo" | "equilibrado" | "ofensivo";

export interface PlayerAttributes {
  fin: number; // Finalização / Chute (1-99)
  pas: number; // Passe / Visão de jogo (1-99)
  dri: number; // Drible / Velocidade / Agilidade (1-99)
  def: number; // Marcação / Desarme (1-99)
  phy: number; // Físico / Força / Resistência (1-99)
}

export interface Player {
  id: string;
  name: string;
  pos: Pos;
  ovr: number; // overall base (catálogo)
  age: number; // idade na 1ª temporada
  from: string; // clube de origem
  attrs: PlayerAttributes; // Atributos detalhados
}

/** Participante da sala (humano ou CPU). `id` é público; o segredo fica em `secrets`. */
export interface Seat {
  id: string;
  name: string;
  isCpu: boolean;
  clubId: string | null;
  ready: boolean;
}

export interface Settings {
  maxPlayers: number; // 2..8
  poolScope: "A" | "AB"; // draft só com jogadores da Série A ou A+B
  pickSeconds: number; // 0 = sem limite
  lotSize: number; // jogadores visíveis por lote
  picksPerLot: number; // escolhas até sortear novo lote
  draftOrder: "alternate" | "snake";
  maxSwaps: number; // trocas no mercado por temporada
}

export interface DraftPickLog {
  seatId: string;
  playerId: string;
  phasePos: Pos;
  n: number;
  auto?: boolean; // escolha automática (tempo esgotado)
}

export interface DraftState {
  order: string[]; // seat ids na ordem sorteada
  phaseIdx: number;
  sequence: string[]; // ordem completa de escolhas da fase atual
  pickIdx: number; // índice em sequence
  pool: string[];
  remaining: Record<Pos, string[]>;
  sinceRefresh: number;
  lot: number; // contador de lotes (para animação no cliente)
  log: DraftPickLog[];
  deadline: number | null; // epoch ms
  done: boolean;
}

export type MatchEventType = "goal" | "yellow" | "red" | "injury" | "chance";

export interface MatchEvent {
  min: number;
  side: "h" | "a";
  type: MatchEventType;
  player: string;
  assist?: string;
  out?: number; // rodadas fora (lesão)
  text?: string; // Narração lance a lance
}

export interface Match {
  id?: string;
  home: string;
  away: string;
  hs: number | null;
  as: number | null;
  events: MatchEvent[];
  pensH?: number | null;
  pensA?: number | null;
}

export interface SetPieceTakers {
  penalty?: string; // ID do cobrador de pênalti
  freeKick?: string; // ID do cobrador de falta
  corner?: string; // ID do cobrador de escanteio
}

export interface Tactic {
  formation: Formation;
  style: Style;
  starters?: string[]; // IDs dos 11 titulares escolhidos manualmente
  setPieces?: SetPieceTakers;
}

/* =========================== COPA DO BRASIL =========================== */

export type CupRoundName = "16avos" | "oitavas" | "quartas" | "semifinal" | "final";

export interface CupMatch {
  id: string;
  round: CupRoundName;
  roundIndex: number; // 0, 1, 2, 3, 4
  home: string;
  away: string;
  hs: number | null;
  as: number | null;
  events: MatchEvent[];
  pensH?: number | null;
  pensA?: number | null;
  winner?: string | null;
}

export interface CupState {
  matches: CupMatch[];
  currentRoundIndex: number;
  champion: string | null;
}

/* ======================= MERCADO ENTRE JOGADORES ======================= */

export interface TradeOffer {
  id: string;
  fromSeatId: string;
  toSeatId: string;
  fromPlayerId: string;
  toPlayerId: string;
  status: "pending" | "accepted" | "rejected" | "cancelled";
  createdAt: number;
}

export interface SeasonState {
  number: number; // 1, 2, 3...
  year: number;
  fixtures: Record<Division, Match[][]>;
  roundsPlayed: number;
  injuries: Record<string, number>; // playerId -> rodadas restantes
  suspensions: Record<string, number>;
  yellows: Record<string, number>; // acumulado de amarelos
  swapsUsed: Record<string, number>; // seatId -> trocas com agentes livres
  cup: CupState; // Copa do Brasil paralela
  trades: TradeOffer[]; // Propostas de trocas entre humanos
}

export interface SeasonSummary {
  number: number;
  year: number;
  championA: string;
  championB: string;
  championCup: string;
  promoted: string[];
  relegated: string[];
  topScorerA: { playerId: string; goals: number } | null;
  topScorerB: { playerId: string; goals: number } | null;
  humans: { seatId: string; name: string; clubId: string; division: Division; pos: number; cupRound?: string }[];
}

export interface ChatMessage {
  id: number;
  seatId: string | null; // null = sistema
  name: string;
  text: string;
  at: number;
}

export interface GameState {
  code: string;
  status: Status;
  hostId: string;
  seats: Seat[];
  settings: Settings;
  divisions: Record<string, Division>; // clubId -> divisão atual
  squads: Record<string, string[]>; // clubId -> playerIds
  tactics: Record<string, Tactic>; // clubId -> tática
  freeAgents: string[];
  draft: DraftState | null;
  season: SeasonState | null;
  history: SeasonSummary[];
  ovrMod: Record<string, number>; // evolução de overall entre temporadas
  extraPlayers: Record<string, Player>; // jogadores gerados (base / regens)
  retired: string[];
  chat: ChatMessage[];
  /** Somente no servidor. Removido antes de enviar ao cliente. */
  secrets?: Record<string, string>;
}

export const PHASES: { pos: Pos; need: number; label: string }[] = [
  { pos: "G", need: 2, label: "Goleiros" },
  { pos: "D", need: 7, label: "Defensores" },
  { pos: "M", need: 7, label: "Meio-campos" },
  { pos: "F", need: 7, label: "Atacantes" },
];

export const SQUAD_QUOTA: Record<Pos, number> = { G: 2, D: 7, M: 7, F: 7 };

export const POS_LABEL: Record<Pos, string> = {
  G: "GOL",
  D: "DEF",
  M: "MEI",
  F: "ATA",
};

export const POS_NAME: Record<Pos, string> = {
  G: "Goleiro",
  D: "Defensor",
  M: "Meia",
  F: "Atacante",
};

export const FORMATIONS: Record<Formation, Record<Exclude<Pos, "G">, number>> = {
  "4-3-3": { D: 4, M: 3, F: 3 },
  "4-4-2": { D: 4, M: 4, F: 2 },
  "3-5-2": { D: 3, M: 5, F: 2 },
  "4-5-1": { D: 4, M: 5, F: 1 },
  "5-3-2": { D: 5, M: 3, F: 2 },
  "3-4-3": { D: 3, M: 4, F: 3 },
};

export const STYLES: Style[] = ["defensivo", "equilibrado", "ofensivo"];

export const DEFAULT_SETTINGS: Settings = {
  maxPlayers: 2,
  poolScope: "AB",
  pickSeconds: 60,
  lotSize: 10,
  picksPerLot: 3,
  draftOrder: "alternate",
  maxSwaps: 5,
};

export const PROMOTION_SPOTS = 4;

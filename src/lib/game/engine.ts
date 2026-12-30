import { generateAttrs, generateName, getCatalog, hashStr, randInt } from "./players";
import { CLUB_MAP, CLUBS } from "./teams";
import type {
  CupMatch,
  CupRoundName,
  CupState,
  Division,
  DraftState,
  Formation,
  GameState,
  Match,
  MatchEvent,
  Player,
  PlayerAttributes,
  Pos,
  Seat,
  SeasonSummary,
  Style,
  Tactic,
  TradeOffer,
} from "./types";
import {
  DEFAULT_SETTINGS,
  FORMATIONS,
  PHASES,
  POS_NAME,
  PROMOTION_SPOTS,
  SQUAD_QUOTA,
} from "./types";

export const START_YEAR = 2026;
const POSITIONS: Pos[] = ["G", "D", "M", "F"];

/* ================================ UTIL ================================ */

export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

function weightedPick<T>(items: T[], weight: (t: T) => number): T {
  const ws = items.map(weight);
  const total = ws.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function poisson(lambda: number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

/* ============================== ACESSO ============================== */

/** Jogador com overall e idade atualizados pela carreira. */
export function getPlayer(state: GameState, id: string): Player | null {
  const base = getCatalog().players[id] ?? state.extraPlayers[id];
  if (!base) return null;
  const seasonsPassed = (state.season?.number ?? 1) - 1;
  const mod = state.ovrMod[id] ?? 0;
  const currentOvr = clamp(base.ovr + mod, 40, 95);

  // Evolui também os atributos na proporção do delta
  const scale = (attr: number) => clamp(Math.round(attr + mod * 0.9), 20, 99);
  const currentAttrs: PlayerAttributes = {
    fin: scale(base.attrs.fin),
    pas: scale(base.attrs.pas),
    dri: scale(base.attrs.dri),
    def: scale(base.attrs.def),
    phy: scale(base.attrs.phy),
  };

  return {
    ...base,
    ovr: currentOvr,
    age: base.age + seasonsPassed,
    attrs: currentAttrs,
  };
}

export function squadOf(state: GameState, clubId: string): Player[] {
  return (state.squads[clubId] ?? [])
    .map((id) => getPlayer(state, id))
    .filter((p): p is Player => !!p);
}

export function seatById(state: GameState, seatId: string): Seat | undefined {
  return state.seats.find((s) => s.id === seatId);
}

export function humanSeats(state: GameState): Seat[] {
  return state.seats.filter((s) => !s.isCpu);
}

export function seatOfClub(state: GameState, clubId: string): Seat | undefined {
  return state.seats.find((s) => s.clubId === clubId);
}

export function isUnavailable(state: GameState, pid: string): "injury" | "suspension" | null {
  const s = state.season;
  if (!s) return null;
  if ((s.injuries[pid] ?? 0) > 0) return "injury";
  if ((s.suspensions[pid] ?? 0) > 0) return "suspension";
  return null;
}

export function addChat(state: GameState, seatId: string | null, name: string, text: string) {
  const last = state.chat[state.chat.length - 1];
  state.chat.push({ id: (last?.id ?? 0) + 1, seatId, name, text, at: Date.now() });
  if (state.chat.length > 80) state.chat = state.chat.slice(-80);
}

/* ============================ CRIAÇÃO ============================ */

export function createGameState(code: string, host: Seat): GameState {
  return {
    code,
    status: "lobby",
    hostId: host.id,
    seats: [host],
    settings: { ...DEFAULT_SETTINGS },
    divisions: Object.fromEntries(CLUBS.map((c) => [c.id, c.division])),
    squads: {},
    tactics: {},
    freeAgents: [],
    draft: null,
    season: null,
    history: [],
    ovrMod: {},
    extraPlayers: {},
    retired: [],
    chat: [],
    secrets: {},
  };
}

export function resetCareer(state: GameState): void {
  state.status = "teams";
  state.seats.forEach((s) => {
    s.clubId = null;
    s.ready = false;
  });
  state.divisions = Object.fromEntries(CLUBS.map((c) => [c.id, c.division]));
  state.squads = {};
  state.tactics = {};
  state.freeAgents = [];
  state.draft = null;
  state.season = null;
  state.history = [];
  state.ovrMod = {};
  state.extraPlayers = {};
  state.retired = [];
}

/* ================================ DRAFT ================================ */

export function buildSequence(
  order: string[],
  phaseIdx: number,
  need: number,
  mode: "alternate" | "snake"
): string[] {
  const shift = phaseIdx % order.length;
  const base = [...order.slice(shift), ...order.slice(0, shift)];
  const seq: string[] = [];
  for (let r = 0; r < need; r++) {
    const round = mode === "snake" && r % 2 === 1 ? [...base].reverse() : base;
    seq.push(...round);
  }
  return seq;
}

function drawPool(state: GameState): void {
  const d = state.draft!;
  const pos = PHASES[d.phaseIdx].pos;
  d.remaining[pos] = shuffle(d.remaining[pos]);
  d.pool = d.remaining[pos].slice(0, state.settings.lotSize);
  d.sinceRefresh = 0;
  d.lot += 1;
}

export function currentSeatId(state: GameState): string | null {
  const d = state.draft;
  if (!d || d.done) return null;
  return d.sequence[d.pickIdx] ?? null;
}

function setDeadline(state: GameState, now: number): void {
  const d = state.draft!;
  const seat = seatById(state, currentSeatId(state) ?? "");
  d.deadline =
    seat && !seat.isCpu && state.settings.pickSeconds > 0
      ? now + state.settings.pickSeconds * 1000
      : null;
}

export function assignCpuClubs(state: GameState): void {
  const taken = new Set(state.seats.map((s) => s.clubId).filter(Boolean));
  for (const seat of state.seats) {
    if (!seat.isCpu || seat.clubId) continue;
    const free = shuffle(CLUBS.filter((c) => !taken.has(c.id)).map((c) => c.id));
    const pick = free.find((id) => CLUB_MAP[id].division === "A") ?? free[0];
    seat.clubId = pick;
    taken.add(pick);
  }
}

export function initDraft(state: GameState, now: number): void {
  assignCpuClubs(state);
  const cat = getCatalog();
  const scope = state.settings.poolScope;
  const remaining = {} as Record<Pos, string[]>;
  for (const pos of POSITIONS) {
    remaining[pos] = shuffle(scope === "A" ? cat.byDivPos.A[pos] : cat.byPos[pos]);
  }
  const order = shuffle(state.seats.map((s) => s.id));
  const draft: DraftState = {
    order,
    phaseIdx: 0,
    sequence: buildSequence(order, 0, PHASES[0].need, state.settings.draftOrder),
    pickIdx: 0,
    pool: [],
    remaining,
    sinceRefresh: 0,
    lot: 0,
    log: [],
    deadline: null,
    done: false,
  };
  state.draft = draft;
  state.squads = {};
  for (const s of state.seats) if (s.clubId) state.squads[s.clubId] = [];
  drawPool(state);
  setDeadline(state, now);
  state.status = "draft";
  const first = seatById(state, order[0]);
  addChat(state, null, "Sistema", `🎲 Sorteio feito! ${first?.name ?? "?"} abre o draft.`);
}

export function applyPick(
  state: GameState,
  seatId: string,
  playerId: string,
  now: number,
  auto = false
): void {
  const d = state.draft;
  if (!d || d.done) throw new Error("O draft já terminou.");
  if (currentSeatId(state) !== seatId) throw new Error("Não é a sua vez de escolher.");
  if (!d.pool.includes(playerId)) throw new Error("Jogador não está mais disponível.");
  const seat = seatById(state, seatId);
  if (!seat?.clubId) throw new Error("Clube não definido.");

  const phase = PHASES[d.phaseIdx];
  d.pool = d.pool.filter((id) => id !== playerId);
  d.remaining[phase.pos] = d.remaining[phase.pos].filter((id) => id !== playerId);
  state.squads[seat.clubId].push(playerId);
  d.log.push({ seatId, playerId, phasePos: phase.pos, n: d.log.length + 1, auto });
  d.pickIdx += 1;
  d.sinceRefresh += 1;

  if (d.pickIdx >= d.sequence.length) {
    d.phaseIdx += 1;
    if (d.phaseIdx >= PHASES.length) {
      finishDraft(state, now);
      return;
    }
    const next = PHASES[d.phaseIdx];
    d.sequence = buildSequence(d.order, d.phaseIdx, next.need, state.settings.draftOrder);
    d.pickIdx = 0;
    drawPool(state);
  } else if (d.sinceRefresh >= state.settings.picksPerLot || d.pool.length === 0) {
    drawPool(state);
  }
  setDeadline(state, now);
}

function autoPick(state: GameState, seatId: string, now: number, isCpu: boolean): void {
  const d = state.draft!;
  const pool = d.pool
    .map((id) => getPlayer(state, id))
    .filter((p): p is Player => !!p)
    .sort((a, b) => b.ovr - a.ovr);
  if (!pool.length) {
    drawPool(state);
    return;
  }
  let pick = pool[0];
  if (isCpu && Math.random() < 0.2) {
    pick = pool[Math.floor(Math.random() * Math.min(4, pool.length))];
  }
  applyPick(state, seatId, pick.id, now, !isCpu);
}

export function advance(state: GameState, now: number): boolean {
  let changed = false;
  let guard = 0;
  while (state.status === "draft" && state.draft && !state.draft.done && guard++ < 400) {
    const seatId = currentSeatId(state);
    const seat = seatId ? seatById(state, seatId) : undefined;
    if (!seat) break;
    if (seat.isCpu) {
      autoPick(state, seat.id, now, true);
      changed = true;
      continue;
    }
    if (state.draft.deadline && now >= state.draft.deadline) {
      autoPick(state, seat.id, now, false);
      changed = true;
      continue;
    }
    break;
  }
  return changed;
}

export function needsAdvance(state: GameState, now: number): boolean {
  if (state.status !== "draft" || !state.draft || state.draft.done) return false;
  const seat = seatById(state, currentSeatId(state) ?? "");
  if (!seat) return false;
  if (seat.isCpu) return true;
  return !!state.draft.deadline && now >= state.draft.deadline;
}

/**
 * SIMULAÇÃO DO DRAFT COMPLETO DOS OUTROS CLUBES (BOTS):
 * Em vez de receberem apenas sobras aleatórias, os 38 clubes restantes realizam
 * rodadas completas de escolhas (snake draft por overall e necessidades táticas).
 * Assim os outros times mantêm elencos fortes, competitivos e equilibrados!
 */
function finishDraft(state: GameState, now: number): void {
  const d = state.draft!;
  d.done = true;
  d.pool = [];
  d.deadline = null;

  const drafted = new Set(Object.values(state.squads).flat());
  const humanClubs = new Set(state.seats.map((s) => s.clubId).filter(Boolean) as string[]);
  const bots = CLUBS.map((c) => c.id).filter((id) => !humanClubs.has(id));
  for (const b of bots) state.squads[b] = [];

  const botsA = shuffle(bots.filter((id) => state.divisions[id] === "A"));
  const botsB = shuffle(bots.filter((id) => state.divisions[id] === "B"));
  const cat = getCatalog();
  state.freeAgents = [];

  // Draft inteligente dos bots por posição
  for (const pos of POSITIONS) {
    const q = SQUAD_QUOTA[pos];
    // Jogadores disponíveis ordenados com leve ruído para os bots variarem as escolhas
    const poolLeft = cat.byPos[pos]
      .filter((id) => !drafted.has(id))
      .map((id) => ({
        id,
        ovr: cat.players[id].ovr,
        score: cat.players[id].ovr + Math.random() * 4.5,
      }))
      .sort((a, b) => b.score - a.score);

    let idx = 0;

    // Clubes da Série A escolhem primeiro em formato snake para alta competitividade
    for (let r = 0; r < q; r++) {
      const orderA = r % 2 === 0 ? botsA : [...botsA].reverse();
      for (const club of orderA) {
        const item = poolLeft[idx++];
        if (item) {
          state.squads[club].push(item.id);
          drafted.add(item.id);
        }
      }
    }

    // Clubes da Série B escolhem os atletas da sua faixa de divisão
    for (let r = 0; r < q; r++) {
      const orderB = r % 2 === 0 ? botsB : [...botsB].reverse();
      for (const club of orderB) {
        const item = poolLeft[idx++];
        if (item) {
          state.squads[club].push(item.id);
          drafted.add(item.id);
        }
      }
    }

    // O que sobrar entra para o mercado de agentes livres
    while (idx < poolLeft.length) {
      state.freeAgents.push(poolLeft[idx++].id);
    }
  }

  for (const c of CLUBS) {
    state.tactics[c.id] = humanClubs.has(c.id)
      ? { formation: "4-3-3", style: "equilibrado" }
      : bestTacticFor(state, c.id);
  }

  addChat(state, null, "Sistema", "✅ Draft dos outros clubes finalizado de forma consistente e equilibrada!");
  startSeason(state, 1);
  void now;
}

/* =============================== TEMPORADA =============================== */

export function generateFixtures(teamIds: string[]): Match[][] {
  const teams = shuffle(teamIds);
  if (teams.length % 2 === 1) teams.push("__bye__");
  const n = teams.length;
  const rounds: Match[][] = [];
  const list = [...teams];
  for (let r = 0; r < n - 1; r++) {
    const round: Match[] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a === "__bye__" || b === "__bye__") continue;
      const homeFirst = (r + i) % 2 === 0;
      round.push({ home: homeFirst ? a : b, away: homeFirst ? b : a, hs: null, as: null, events: [] });
    }
    rounds.push(round);
    list.splice(1, 0, list.pop()!);
  }
  const secondLeg = rounds.map((round) =>
    round.map((m) => ({ home: m.away, away: m.home, hs: null, as: null, events: [] }))
  );
  return [...rounds, ...secondLeg];
}

export function clubsIn(state: GameState, div: Division): string[] {
  return CLUBS.map((c) => c.id).filter((id) => state.divisions[id] === div);
}

/* =========================== COPA DO BRASIL =========================== */

export const CUP_ROUNDS: CupRoundName[] = ["16avos", "oitavas", "quartas", "semifinal", "final"];
export const CUP_ROUND_TRIGGERS: Record<number, number> = { 6: 0, 14: 1, 22: 2, 30: 3, 36: 4 };

export function initCup(state: GameState): CupState {
  const serieA = clubsIn(state, "A");
  const serieB = clubsIn(state, "B");
  // 32 times: 20 da Série A + 12 melhores/sorteados da Série B
  const shuffledB = shuffle(serieB);
  const cupTeams = shuffle([...serieA, ...shuffledB.slice(0, 12)]);

  const matches: CupMatch[] = [];
  for (let i = 0; i < cupTeams.length; i += 2) {
    matches.push({
      id: `cup-0-${i / 2}`,
      round: "16avos",
      roundIndex: 0,
      home: cupTeams[i],
      away: cupTeams[i + 1],
      hs: null,
      as: null,
      events: [],
      winner: null,
    });
  }

  return {
    matches,
    currentRoundIndex: 0,
    champion: null,
  };
}

export function simCupMatch(state: GameState, m: CupMatch): void {
  const tempMatch: Match = {
    home: m.home,
    away: m.away,
    hs: null,
    as: null,
    events: [],
  };
  simMatch(state, tempMatch);
  m.hs = tempMatch.hs;
  m.as = tempMatch.as;
  m.events = tempMatch.events;

  // Se empatar, pênaltis!
  if (m.hs === m.as) {
    let pH = 0;
    let pA = 0;
    for (let k = 0; k < 5; k++) {
      if (Math.random() < 0.78) pH++;
      if (Math.random() < 0.78) pA++;
    }
    while (pH === pA) {
      if (Math.random() < 0.72) pH++;
      if (Math.random() < 0.72) pA++;
    }
    m.pensH = pH;
    m.pensA = pA;
    m.winner = pH > pA ? m.home : m.away;
    m.events.push({
      min: 120,
      side: m.winner === m.home ? "h" : "a",
      type: "chance",
      player: "",
      text: `🎯 DECISÃO POR PÊNALTIS: ${CLUB_MAP[m.home]?.short} ${pH} x ${pA} ${CLUB_MAP[m.away]?.short}. ${CLUB_MAP[m.winner]?.short} classificado!`
    });
  } else {
    m.winner = m.hs! > m.as! ? m.home : m.away;
  }
}

export function advanceCupRound(state: GameState, currentRoundIdx: number): void {
  const cup = state.season?.cup;
  if (!cup) return;

  const currentMatches = cup.matches.filter((m) => m.roundIndex === currentRoundIdx);
  for (const m of currentMatches) {
    if (m.hs === null) {
      simCupMatch(state, m);
    }
  }

  // Se finalizou a final
  if (currentRoundIdx === CUP_ROUNDS.length - 1) {
    const finalMatch = currentMatches[0];
    cup.champion = finalMatch?.winner ?? null;
    if (cup.champion) {
      addChat(
        state,
        null,
        "Copa do Brasil",
        `🏆 É CAMPEÃO! O ${CLUB_MAP[cup.champion]?.name} conquistou a Copa do Brasil!`
      );
    }
    return;
  }

  // Gera os confrontos da próxima fase com os vencedores
  const nextRoundIdx = currentRoundIdx + 1;
  const nextRoundName = CUP_ROUNDS[nextRoundIdx];
  const winners = currentMatches.map((m) => m.winner!).filter(Boolean);

  const nextMatches: CupMatch[] = [];
  for (let i = 0; i < winners.length; i += 2) {
    if (i + 1 < winners.length) {
      nextMatches.push({
        id: `cup-${nextRoundIdx}-${i / 2}`,
        round: nextRoundName,
        roundIndex: nextRoundIdx,
        home: winners[i],
        away: winners[i + 1],
        hs: null,
        as: null,
        events: [],
        winner: null,
      });
    }
  }

  cup.matches.push(...nextMatches);
  cup.currentRoundIndex = nextRoundIdx;

  addChat(
    state,
    null,
    "Copa do Brasil",
    `⚔️ Confrontos definidos para as ${nextRoundName.toUpperCase()} da Copa do Brasil!`
  );
}

function startSeason(state: GameState, number: number): void {
  state.season = {
    number,
    year: START_YEAR + number - 1,
    fixtures: {
      A: generateFixtures(clubsIn(state, "A")),
      B: generateFixtures(clubsIn(state, "B")),
    },
    roundsPlayed: 0,
    injuries: {},
    suspensions: {},
    yellows: {},
    swapsUsed: {},
    cup: initCup(state),
    trades: [],
  };
  state.seats.forEach((s) => (s.ready = false));
  state.status = "season";
}

export function totalRounds(state: GameState): number {
  return state.season?.fixtures.A.length ?? 38;
}

/* ------------------------------ ESCALAÇÃO ------------------------------ */

export interface XiEntry {
  player: Player;
  slot: Pos;
  eff: number;
}

export function pickXi(state: GameState, clubId: string, tactic?: Tactic): XiEntry[] {
  const t = tactic ?? state.tactics[clubId] ?? { formation: "4-3-3", style: "equilibrado" };
  const need: Record<Pos, number> = { G: 1, ...FORMATIONS[t.formation] };
  const allSquad = squadOf(state, clubId);
  const avail = allSquad
    .filter((p) => !isUnavailable(state, p.id))
    .sort((a, b) => b.ovr - a.ovr);
  const availMap = new Map<string, Player>(avail.map((p) => [p.id, p]));

  const used = new Set<string>();
  const xi: XiEntry[] = [];

  // Se o usuário definiu titulares manuais
  if (t.starters && Array.isArray(t.starters) && t.starters.length > 0) {
    // 1. Goleiro titular
    const chosenGkId = t.starters.find((id) => availMap.get(id)?.pos === "G");
    if (chosenGkId && availMap.has(chosenGkId)) {
      const p = availMap.get(chosenGkId)!;
      used.add(p.id);
      xi.push({ player: p, slot: "G", eff: p.ovr });
    }

    // 2. Outras posições dos titulares
    for (const pos of ["D", "M", "F"] as Pos[]) {
      const maxSlots = need[pos];
      const matchingChosen = t.starters
        .filter((id) => !used.has(id) && availMap.has(id) && availMap.get(id)!.pos === pos)
        .slice(0, maxSlots);

      matchingChosen.forEach((id) => {
        const p = availMap.get(id)!;
        used.add(p.id);
        xi.push({ player: p, slot: pos, eff: p.ovr });
      });
    }

    // Titulares escalados fora de sua posição primária caso falte alguém
    for (const pos of POSITIONS) {
      const currentInSlot = xi.filter((e) => e.slot === pos).length;
      const needed = need[pos] - currentInSlot;
      if (needed > 0) {
        const otherStarters = t.starters
          .filter((id) => !used.has(id) && availMap.has(id) && (pos === "G" || availMap.get(id)!.pos !== "G"))
          .slice(0, needed);
        otherStarters.forEach((id) => {
          const p = availMap.get(id)!;
          used.add(p.id);
          xi.push({ player: p, slot: pos, eff: p.ovr - (pos === "G" ? 25 : 10) });
        });
      }
    }
  }

  // Preenche quaisquer posições em aberto com os melhores disponíveis
  for (const pos of POSITIONS) {
    const currentInSlot = xi.filter((e) => e.slot === pos).length;
    const needed = need[pos] - currentInSlot;
    if (needed > 0) {
      const bestForPos = avail.filter((p) => p.pos === pos && !used.has(p.id)).slice(0, needed);
      bestForPos.forEach((p) => {
        used.add(p.id);
        xi.push({ player: p, slot: pos, eff: p.ovr });
      });
      for (let k = bestForPos.length; k < needed; k++) {
        const sub = avail.find((p) => !used.has(p.id) && (pos === "G" || p.pos !== "G"));
        if (!sub) break;
        used.add(sub.id);
        xi.push({ player: sub, slot: pos, eff: sub.ovr - (pos === "G" ? 25 : 10) });
      }
    }
  }

  return xi;
}

export interface Ratings {
  att: number;
  def: number;
  mid: number;
  overall: number;
}

/**
 * Cálculo de força usando atributos reais dos jogadores:
 * FIN (finalização), PAS (passe), DRI (drible), DEF (marcação), PHY (físico)
 */
export function ratingsOf(xi: XiEntry[], style: Style = "equilibrado"): Ratings {
  if (!xi.length) return { att: 55, def: 55, mid: 55, overall: 55 };

  // Médias dos atributos do time
  const attPlayers = xi.filter((e) => e.slot === "F");
  const midPlayers = xi.filter((e) => e.slot === "M");
  const defPlayers = xi.filter((e) => e.slot === "D");
  const gkPlayers = xi.filter((e) => e.slot === "G");

  const overall = avg(xi.map((e) => e.eff));

  const attFin = attPlayers.length ? avg(attPlayers.map((e) => e.player.attrs.fin)) : overall - 10;
  const attDri = attPlayers.length ? avg(attPlayers.map((e) => e.player.attrs.dri)) : overall - 8;
  const midPas = midPlayers.length ? avg(midPlayers.map((e) => e.player.attrs.pas)) : overall - 6;
  const midDri = midPlayers.length ? avg(midPlayers.map((e) => e.player.attrs.dri)) : overall - 6;
  const defMark = defPlayers.length ? avg(defPlayers.map((e) => e.player.attrs.def)) : overall - 8;
  const defPhy = defPlayers.length ? avg(defPlayers.map((e) => e.player.attrs.phy)) : overall - 8;
  const gkDef = gkPlayers.length ? avg(gkPlayers.map((e) => e.player.attrs.def)) : overall - 10;

  // Ataque depende de Finalização + Drible + Passe do meio
  let att = attFin * 0.45 + attDri * 0.25 + midPas * 0.2 + (attPlayers.length - 2.5) * 0.6;
  // Meio de campo depende de Passe + Drible + Físico
  let mid = midPas * 0.5 + midDri * 0.25 + (midPlayers.length - 3.5) * 0.5;
  // Defesa depende de Marcação + Físico da zaga + Goleiro
  let def = defMark * 0.45 + defPhy * 0.25 + gkDef * 0.25 + (defPlayers.length - 3.5) * 0.6;

  // Impacto do estilo tático
  if (style === "ofensivo") {
    att += 2.5;
    def -= 2.0;
  } else if (style === "defensivo") {
    def += 3.0;
    att -= 2.0;
  }

  const missing = 11 - xi.length;
  att -= missing * 3;
  def -= missing * 3;
  mid -= missing * 3;

  return { att, def, mid, overall };
}

export function teamStrength(state: GameState, clubId: string): number {
  const tactic = state.tactics[clubId];
  return ratingsOf(pickXi(state, clubId), tactic?.style).overall;
}

export function squadStrength(players: Player[]): number {
  const need: Record<Pos, number> = { G: 1, D: 4, M: 3, F: 3 };
  const xi: number[] = [];
  for (const pos of POSITIONS) {
    players
      .filter((p) => p.pos === pos)
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, need[pos])
      .forEach((p) => xi.push(p.ovr));
  }
  return xi.length ? avg(xi) : 0;
}

export function bestTacticFor(state: GameState, clubId: string): Tactic {
  let best: Tactic = { formation: "4-3-3", style: "equilibrado" };
  let bestScore = -Infinity;
  for (const f of Object.keys(FORMATIONS) as Formation[]) {
    const r = ratingsOf(pickXi(state, clubId, { formation: f, style: "equilibrado" }));
    const score = r.att + r.def + r.mid;
    if (score > bestScore) {
      bestScore = score;
      best = { formation: f, style: "equilibrado" };
    }
  }
  const r = teamStrength(state, clubId);
  const divAvg = state.divisions[clubId] === "A" ? 77 : 71;
  best.style = r > divAvg + 2 ? "ofensivo" : r < divAvg - 2 ? "defensivo" : "equilibrado";
  return best;
}

/* ------------------------------ SIMULAÇÃO ------------------------------ */

function randomMinute(): number {
  return 1 + Math.floor(Math.random() * 90);
}

function simMatch(state: GameState, m: Match): void {
  const tacticH = state.tactics[m.home];
  const tacticA = state.tactics[m.away];
  const styleH = tacticH?.style ?? "equilibrado";
  const styleA = tacticA?.style ?? "equilibrado";
  const xiH = pickXi(state, m.home);
  const xiA = pickXi(state, m.away);
  const rH = ratingsOf(xiH, styleH);
  const rA = ratingsOf(xiA, styleA);

  // Confronto de meio-campo determina controle de jogo
  const midDiff = (rH.mid - rA.mid) * 0.04;

  const lh = clamp(1.35 + 0.08 * (rH.att - rA.def) + 0.2 + midDiff, 0.15, 4.0);
  const la = clamp(1.10 + 0.08 * (rA.att - rH.def) - midDiff, 0.12, 3.8);

  m.hs = poisson(lh);
  m.as = poisson(la);

  const events: MatchEvent[] = [];

  const goalDescriptions = [
    (scorer: string, assist?: string) =>
      assist
        ? `⚽ GOL! ${assist} enfia passe milimétrico entre os zagueiros e ${scorer} toca com categoria no cantinho!`
        : `⚽ GOLAÇO! ${scorer} dribla o marcador na entrada da área e chuta colocado na gaveta!`,
    (scorer: string, assist?: string) =>
      assist
        ? `⚽ DE CABEÇA! Belo cruzamento de ${assist} e ${scorer} sobe no terceiro andar para cabecear firme!`
        : `⚽ GOL! Jogada individual espetacular de ${scorer}, passando por dois e finalizando na saída do goleiro!`,
    (scorer: string, assist?: string) =>
      assist
        ? `⚽ GOL! Tabela perfeita na grande área: ${assist} rola de calcanhar e ${scorer} enche o pé pro fundo da rede!`
        : `⚽ GOL! Rebote na área e ${scorer} é oportunista, fuzilando para o gol!`,
  ];

  const gen = (side: "h" | "a", xi: XiEntry[], goals: number, tactic?: Tactic) => {
    if (!xi.length) return;
    const setPieces = tactic?.setPieces;
    const penTaker = setPieces?.penalty ? xi.find((e) => e.player.id === setPieces.penalty) : undefined;
    const fkTaker = setPieces?.freeKick ? xi.find((e) => e.player.id === setPieces.freeKick) : undefined;
    const crnTaker = setPieces?.corner ? xi.find((e) => e.player.id === setPieces.corner) : undefined;

    for (let g = 0; g < goals; g++) {
      const isPenalty = Math.random() < 0.16;
      const isFreeKick = !isPenalty && Math.random() < 0.1;

      let scorer: XiEntry;
      if (isPenalty && penTaker) {
        scorer = penTaker;
      } else if (isFreeKick && fkTaker) {
        scorer = fkTaker;
      } else {
        scorer = weightedPick(xi, (e) => {
          const base = e.slot === "F" ? 4.5 : e.slot === "M" ? 1.8 : e.slot === "D" ? 0.35 : 0.02;
          return base * (e.player.attrs.fin * 0.7 + e.eff * 0.3);
        });
      }

      let assist: string | undefined;
      let assistName: string | undefined;

      if (!isPenalty && !isFreeKick && Math.random() < 0.75) {
        const others = xi.filter((e) => e.player.id !== scorer.player.id);
        if (others.length) {
          const isCorner = Math.random() < 0.28 && crnTaker && crnTaker.player.id !== scorer.player.id;
          const assistEntry = isCorner
            ? crnTaker
            : weightedPick(others, (e) => {
                const base = e.slot === "M" ? 3.5 : e.slot === "F" ? 1.8 : e.slot === "D" ? 1.0 : 0.05;
                return base * (e.player.attrs.pas * 0.8 + e.player.attrs.dri * 0.2);
              });
          assist = assistEntry.player.id;
          assistName = assistEntry.player.name;
        }
      }

      let text = "";
      if (isPenalty) {
        text = `⚽ PÊNALTI CONVERTIDO! ${scorer.player.name} vai para a bola com calma e bate firme no canto oposto do goleiro!`;
      } else if (isFreeKick) {
        text = `⚽ GOLAÇO DE FALTA! ${scorer.player.name} bate com curva magistral por cima da barreira! Indefensável!`;
      } else {
        const descFn = goalDescriptions[Math.floor(Math.random() * goalDescriptions.length)];
        text = descFn(scorer.player.name, assistName);
      }

      events.push({
        min: randomMinute(),
        side,
        type: "goal",
        player: scorer.player.id,
        assist,
        text,
      });
    }

    // Lances perigosos (chances de gol salvas)
    const dangerousChances = Math.random() < 0.75 ? 1 : 0;
    for (let c = 0; c < dangerousChances; c++) {
      const shooter = weightedPick(xi, (e) => (e.slot === "F" ? 3 : e.slot === "M" ? 2 : 0.5));
      const chanceTexts = [
        `🧤 GRANDE DEFESA! ${shooter.player.name} chuta forte de média distância e o goleiro salva espalmando!`,
        `💥 NA TRAVE! ${shooter.player.name} arrisca colocado e a bola explode no poste! Quase o gol!`,
        `😱 TIROU TINTA! ${shooter.player.name} ganha da zaga e bate cruzado, a bola passa raspando a trave!`,
      ];
      events.push({
        min: randomMinute(),
        side,
        type: "chance",
        player: shooter.player.id,
        text: chanceTexts[Math.floor(Math.random() * chanceTexts.length)],
      });
    }

    // Cartões Amarelos
    const yellows = poisson(1.8);
    for (let y = 0; y < yellows; y++) {
      const p = weightedPick(xi, (e) => (e.slot === "D" ? 3 : e.slot === "M" ? 2.5 : e.slot === "F" ? 1.2 : 0.2));
      const yellowTexts = [
        `🟨 Cartão amarelo para ${p.player.name} após carrinho na intermediária.`,
        `🟨 ${p.player.name} para contragolpe perigoso com puxão de camisa e recebe amarelo.`,
        `🟨 Amarelo para ${p.player.name} por reclamação acintosa com o árbitro.`,
      ];
      events.push({
        min: randomMinute(),
        side,
        type: "yellow",
        player: p.player.id,
        text: yellowTexts[Math.floor(Math.random() * yellowTexts.length)],
      });
    }

    // Cartões Vermelhos
    if (Math.random() < 0.05) {
      const p = weightedPick(xi, (e) => (e.slot === "G" ? 0.2 : 1));
      events.push({
        min: randomMinute(),
        side,
        type: "red",
        player: p.player.id,
        text: `🟥 EXPULSÃO! Cartão vermelho direto para ${p.player.name} por falta violenta!`,
      });
    }

    // Lesões
    if (Math.random() < 0.11) {
      const p = xi[Math.floor(Math.random() * xi.length)];
      const out = Math.random() < 0.12 ? randInt(Math.random, 5, 8) : randInt(Math.random, 1, 3);
      events.push({
        min: randomMinute(),
        side,
        type: "injury",
        player: p.player.id,
        out,
        text: `🚑 PREOCUPAÇÃO! ${p.player.name} sente dores agudas e precisa sair de maca (fora por ${out} rodadas).`,
      });
    }
  };

  gen("h", xiH, m.hs, tacticH);
  gen("a", xiA, m.as, tacticA);
  m.events = events.sort((a, b) => a.min - b.min);
}

export function simulateRound(state: GameState): boolean {
  const s = state.season;
  if (state.status !== "season" || !s) return false;
  if (s.roundsPlayed >= totalRounds(state)) return false;
  const r = s.roundsPlayed;
  const played: Match[] = [];
  for (const div of ["A", "B"] as Division[]) {
    for (const m of s.fixtures[div][r] ?? []) {
      simMatch(state, m);
      played.push(m);
    }
  }

  for (const map of [s.injuries, s.suspensions]) {
    for (const pid of Object.keys(map)) {
      map[pid] -= 1;
      if (map[pid] <= 0) delete map[pid];
    }
  }

  for (const m of played) {
    for (const e of m.events) {
      if (e.type === "red") s.suspensions[e.player] = Math.random() < 0.2 ? 2 : 1;
      if (e.type === "yellow") {
        s.yellows[e.player] = (s.yellows[e.player] ?? 0) + 1;
        if (s.yellows[e.player] % 3 === 0) s.suspensions[e.player] = (s.suspensions[e.player] ?? 0) + 1;
      }
      if (e.type === "injury" && e.out) s.injuries[e.player] = Math.max(s.injuries[e.player] ?? 0, e.out);
    }
  }
  s.roundsPlayed += 1;
  state.seats.forEach((seat) => (seat.ready = false));

  // Simulação paralela da Copa do Brasil nos marcos de rodada
  if (s.cup && !s.cup.champion) {
    const cupRoundToPlay = CUP_ROUND_TRIGGERS[s.roundsPlayed];
    if (cupRoundToPlay !== undefined && cupRoundToPlay === s.cup.currentRoundIndex) {
      advanceCupRound(state, cupRoundToPlay);
    }
  }

  for (const c of CLUBS) {
    if (!seatOfClub(state, c.id) && s.roundsPlayed % 5 === 0) state.tactics[c.id] = bestTacticFor(state, c.id);
  }

  if (s.roundsPlayed >= totalRounds(state)) endSeason(state);
  return true;
}

/* ------------------------------- TABELA ------------------------------- */

export interface TableRow {
  clubId: string;
  j: number;
  v: number;
  e: number;
  d: number;
  gp: number;
  gc: number;
  sg: number;
  pts: number;
  last5: ("V" | "E" | "D")[];
}

export function computeTable(state: GameState, div: Division): TableRow[] {
  const rows = new Map<string, TableRow>();
  for (const id of clubsIn(state, div)) {
    rows.set(id, { clubId: id, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, sg: 0, pts: 0, last5: [] });
  }
  const s = state.season;
  if (s) {
    for (let r = 0; r < s.roundsPlayed; r++) {
      for (const m of s.fixtures[div][r] ?? []) {
        if (m.hs === null || m.as === null) continue;
        const h = rows.get(m.home);
        const a = rows.get(m.away);
        if (!h || !a) continue;
        h.j++;
        a.j++;
        h.gp += m.hs;
        h.gc += m.as;
        a.gp += m.as;
        a.gc += m.hs;
        if (m.hs > m.as) {
          h.v++; a.d++; h.pts += 3;
          h.last5.push("V"); a.last5.push("D");
        } else if (m.hs < m.as) {
          a.v++; h.d++; a.pts += 3;
          a.last5.push("V"); h.last5.push("D");
        } else {
          h.e++; a.e++; h.pts++; a.pts++;
          h.last5.push("E"); a.last5.push("E");
        }
      }
    }
  }
  const year = s?.year ?? 0;
  const table = [...rows.values()];
  table.forEach((t) => {
    t.sg = t.gp - t.gc;
    t.last5 = t.last5.slice(-5);
  });
  table.sort(
    (x, y) =>
      y.pts - x.pts ||
      y.v - x.v ||
      y.sg - x.sg ||
      y.gp - x.gp ||
      hashStr(`${x.clubId}${year}`) - hashStr(`${y.clubId}${year}`)
  );
  return table;
}

/* ----------------------------- ESTATÍSTICAS ----------------------------- */

export interface PlayerStats {
  goals: number;
  assists: number;
  yellows: number;
  reds: number;
}

export function seasonStats(state: GameState): Map<string, PlayerStats> {
  const map = new Map<string, PlayerStats>();
  const get = (id: string) => {
    let s = map.get(id);
    if (!s) {
      s = { goals: 0, assists: 0, yellows: 0, reds: 0 };
      map.set(id, s);
    }
    return s;
  };
  const s = state.season;
  if (!s) return map;
  for (const div of ["A", "B"] as Division[]) {
    for (let r = 0; r < s.roundsPlayed; r++) {
      for (const m of s.fixtures[div][r] ?? []) {
        for (const e of m.events) {
          if (e.type === "goal") {
            get(e.player).goals++;
            if (e.assist) get(e.assist).assists++;
          } else if (e.type === "yellow") get(e.player).yellows++;
          else if (e.type === "red") get(e.player).reds++;
        }
      }
    }
  }
  return map;
}

export function clubOfPlayerMap(state: GameState): Map<string, string> {
  const map = new Map<string, string>();
  for (const [club, ids] of Object.entries(state.squads)) ids.forEach((id) => map.set(id, club));
  return map;
}

export function leaders(
  state: GameState,
  div: Division,
  key: "goals" | "assists",
  limit = 15
): { player: Player; clubId: string; value: number }[] {
  const stats = seasonStats(state);
  const clubOf = clubOfPlayerMap(state);
  const out: { player: Player; clubId: string; value: number }[] = [];
  for (const [pid, st] of stats) {
    const clubId = clubOf.get(pid);
    if (!clubId || state.divisions[clubId] !== div || st[key] === 0) continue;
    const player = getPlayer(state, pid);
    if (player) out.push({ player, clubId, value: st[key] });
  }
  return out.sort((a, b) => b.value - a.value || b.player.ovr - a.player.ovr).slice(0, limit);
}

/* ------------------------------ FIM DE TEMPORADA ------------------------------ */

function endSeason(state: GameState): void {
  const s = state.season!;
  const tA = computeTable(state, "A");
  const tB = computeTable(state, "B");
  const topA = leaders(state, "A", "goals", 1)[0];
  const topB = leaders(state, "B", "goals", 1)[0];
  const summary: SeasonSummary = {
    number: s.number,
    year: s.year,
    championA: tA[0]?.clubId ?? "",
    championB: tB[0]?.clubId ?? "",
    championCup: s.cup?.champion ?? "",
    relegated: tA.slice(-PROMOTION_SPOTS).map((r) => r.clubId),
    promoted: tB.slice(0, PROMOTION_SPOTS).map((r) => r.clubId),
    topScorerA: topA ? { playerId: topA.player.id, goals: topA.value } : null,
    topScorerB: topB ? { playerId: topB.player.id, goals: topB.value } : null,
    humans: humanSeats(state)
      .filter((h) => h.clubId)
      .map((h) => {
        const div = state.divisions[h.clubId!];
        const table = div === "A" ? tA : tB;
        return {
          seatId: h.id,
          name: h.name,
          clubId: h.clubId!,
          division: div,
          pos: table.findIndex((r) => r.clubId === h.clubId) + 1,
        };
      }),
  };
  state.history.push(summary);
  state.status = "seasonEnd";
  addChat(
    state,
    null,
    "Sistema",
    `🏆 Fim da temporada ${s.year}! ${CLUB_MAP[summary.championA]?.name} é campeão da Série A.`
  );
  if (summary.championCup) {
    addChat(
      state,
      null,
      "Sistema",
      `🏆 ${CLUB_MAP[summary.championCup]?.name} levantou a taça da Copa do Brasil!`
    );
  }
}

function evolutionDelta(age: number): number {
  if (age <= 21) return randInt(Math.random, 1, 4);
  if (age <= 24) return randInt(Math.random, 0, 3);
  if (age <= 29) return randInt(Math.random, -1, 1);
  if (age <= 32) return randInt(Math.random, -3, 0);
  return randInt(Math.random, -4, -1);
}

export function nextSeason(state: GameState): void {
  const s = state.season;
  const last = state.history[state.history.length - 1];
  if (!s || !last || state.status !== "seasonEnd") throw new Error("A temporada ainda não acabou.");

  last.relegated.forEach((id) => (state.divisions[id] = "B"));
  last.promoted.forEach((id) => (state.divisions[id] = "A"));

  const nextNumber = s.number + 1;
  let regenCount = 0;
  const retiredNow: string[] = [];

  const processList = (ids: string[], clubId: string | null): string[] => {
    const out: string[] = [];
    for (const pid of ids) {
      const p = getPlayer(state, pid);
      if (!p) continue;
      const retire = p.age >= 37 || (p.age >= 35 && Math.random() < 0.45);
      if (retire) {
        state.retired.push(pid);
        if (clubId && seatOfClub(state, clubId)) retiredNow.push(p.name);
        if (clubId) {
          const id = `regen-${nextNumber}-${clubId}-${regenCount++}`;
          const age = randInt(Math.random, 17, 19);
          const div = state.divisions[clubId];
          const ovr = div === "A" ? randInt(Math.random, 60, 71) : randInt(Math.random, 56, 67);
          state.extraPlayers[id] = {
            id,
            name: generateName(Math.random),
            pos: p.pos,
            ovr,
            age: age - (nextNumber - 1),
            from: clubId,
            attrs: generateAttrs(p.pos, ovr),
          };
          out.push(id);
        }
        continue;
      }
      state.ovrMod[pid] = (state.ovrMod[pid] ?? 0) + evolutionDelta(p.age);
      out.push(pid);
    }
    return out;
  };

  for (const clubId of Object.keys(state.squads)) {
    state.squads[clubId] = processList(state.squads[clubId], clubId);
  }
  state.freeAgents = processList(state.freeAgents, null);

  startSeason(state, nextNumber);
  for (const c of CLUBS) {
    if (!seatOfClub(state, c.id)) state.tactics[c.id] = bestTacticFor(state, c.id);
  }
  addChat(
    state,
    null,
    "Sistema",
    `📅 Começa a temporada ${state.season!.year}! Subiram: ${last.promoted
      .map((id) => CLUB_MAP[id]?.short)
      .join(", ")}. Caíram: ${last.relegated.map((id) => CLUB_MAP[id]?.short).join(", ")}.`
  );
  if (retiredNow.length) {
    addChat(state, null, "Sistema", `👋 Aposentaram-se: ${retiredNow.join(", ")}. Jovens da base subiram.`);
  }
}

/* -------------------------------- MERCADO -------------------------------- */

export function swapFreeAgent(state: GameState, seat: Seat, outId: string, inId: string): void {
  const s = state.season;
  if (!s || !seat.clubId) throw new Error("Mercado indisponível.");
  const used = s.swapsUsed[seat.id] ?? 0;
  if (used >= state.settings.maxSwaps) throw new Error("Limite de trocas desta temporada atingido.");
  const squad = state.squads[seat.clubId];
  if (!squad.includes(outId)) throw new Error("Esse jogador não é do seu elenco.");
  if (!state.freeAgents.includes(inId)) throw new Error("Jogador não está mais livre no mercado.");
  const pOut = getPlayer(state, outId);
  const pIn = getPlayer(state, inId);
  if (!pOut || !pIn) throw new Error("Jogador inválido.");
  if (pOut.pos !== pIn.pos) throw new Error(`Troque por um jogador da mesma posição (${POS_NAME[pOut.pos]}).`);
  state.squads[seat.clubId] = squad.map((id) => (id === outId ? inId : id));
  state.freeAgents = state.freeAgents.filter((id) => id !== inId);
  state.freeAgents.push(outId);
  s.swapsUsed[seat.id] = used + 1;
  addChat(
    state,
    null,
    "Mercado",
    `🔁 ${CLUB_MAP[seat.clubId]?.short}: contratou ${pIn.name} (${pIn.ovr}) e liberou ${pOut.name} (${pOut.ovr}).`
  );
}

export function proposeTrade(
  state: GameState,
  fromSeatId: string,
  toSeatId: string,
  fromPlayerId: string,
  toPlayerId: string
): TradeOffer {
  const s = state.season;
  if (!s || state.status !== "season") throw new Error("Mercado aberto somente durante a temporada.");

  const fromSeat = seatById(state, fromSeatId);
  const toSeat = seatById(state, toSeatId);
  if (!fromSeat || !toSeat || !fromSeat.clubId || !toSeat.clubId) {
    throw new Error("Participantes ou clubes inválidos.");
  }
  if (fromSeatId === toSeatId) throw new Error("Não pode propor troca para você mesmo.");
  if (toSeat.isCpu) throw new Error("Trocas diretas estão disponíveis apenas entre técnicos humanos.");

  const fromSquad = state.squads[fromSeat.clubId] ?? [];
  const toSquad = state.squads[toSeat.clubId] ?? [];

  if (!fromSquad.includes(fromPlayerId)) throw new Error("O jogador oferecido não pertence ao seu elenco.");
  if (!toSquad.includes(toPlayerId)) throw new Error("O jogador desejado não pertence ao elenco adversário.");

  const pFrom = getPlayer(state, fromPlayerId);
  const pTo = getPlayer(state, toPlayerId);
  if (!pFrom || !pTo) throw new Error("Jogador não encontrado.");

  const existing = s.trades.find(
    (t) =>
      t.status === "pending" &&
      t.fromSeatId === fromSeatId &&
      t.toSeatId === toSeatId &&
      t.fromPlayerId === fromPlayerId &&
      t.toPlayerId === toPlayerId
  );
  if (existing) throw new Error("Já existe uma proposta idêntica pendente.");

  const trade: TradeOffer = {
    id: `trade-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fromSeatId,
    toSeatId,
    fromPlayerId,
    toPlayerId,
    status: "pending",
    createdAt: Date.now(),
  };

  s.trades.push(trade);

  addChat(
    state,
    null,
    "Mercado",
    `💼 ${fromSeat.name} (${CLUB_MAP[fromSeat.clubId]?.short}) propôs trocar ${pFrom.name} (${pFrom.ovr}) por ${pTo.name} (${pTo.ovr}) do ${CLUB_MAP[toSeat.clubId]?.short}!`
  );

  return trade;
}

export function respondTrade(
  state: GameState,
  seatId: string,
  tradeId: string,
  accept: boolean
): void {
  const s = state.season;
  if (!s || state.status !== "season") throw new Error("Mercado indisponível.");

  const trade = s.trades.find((t) => t.id === tradeId);
  if (!trade) throw new Error("Proposta não encontrada.");
  if (trade.status !== "pending") throw new Error("Esta proposta não está mais pendente.");
  if (trade.toSeatId !== seatId) throw new Error("Você não é o destinatário desta proposta.");

  const fromSeat = seatById(state, trade.fromSeatId);
  const toSeat = seatById(state, trade.toSeatId);
  if (!fromSeat || !toSeat || !fromSeat.clubId || !toSeat.clubId) {
    throw new Error("Participantes não encontrados.");
  }

  const pFrom = getPlayer(state, trade.fromPlayerId);
  const pTo = getPlayer(state, trade.toPlayerId);

  if (!accept) {
    trade.status = "rejected";
    addChat(
      state,
      null,
      "Mercado",
      `❌ ${toSeat.name} recusou a proposta de troca por ${pTo?.name ?? "jogador"}.`
    );
    return;
  }

  const fromSquad = state.squads[fromSeat.clubId];
  const toSquad = state.squads[toSeat.clubId];
  if (!fromSquad.includes(trade.fromPlayerId) || !toSquad.includes(trade.toPlayerId)) {
    trade.status = "cancelled";
    throw new Error("Um dos jogadores não está mais disponível no clube original.");
  }

  // Realiza a troca nos elencos
  state.squads[fromSeat.clubId] = fromSquad.map((id) => (id === trade.fromPlayerId ? trade.toPlayerId : id));
  state.squads[toSeat.clubId] = toSquad.map((id) => (id === trade.toPlayerId ? trade.fromPlayerId : id));

  // Remove dos titulares se necessário
  if (state.tactics[fromSeat.clubId]?.starters) {
    state.tactics[fromSeat.clubId].starters = state.tactics[fromSeat.clubId].starters!.filter(
      (id) => id !== trade.fromPlayerId
    );
  }
  if (state.tactics[toSeat.clubId]?.starters) {
    state.tactics[toSeat.clubId].starters = state.tactics[toSeat.clubId].starters!.filter(
      (id) => id !== trade.toPlayerId
    );
  }

  trade.status = "accepted";

  // Cancela outras propostas concorrentes envolvendo qualquer um dos dois atletas
  for (const other of s.trades) {
    if (other.status === "pending" && other.id !== trade.id) {
      if (
        other.fromPlayerId === trade.fromPlayerId ||
        other.toPlayerId === trade.fromPlayerId ||
        other.fromPlayerId === trade.toPlayerId ||
        other.toPlayerId === trade.toPlayerId
      ) {
        other.status = "cancelled";
      }
    }
  }

  addChat(
    state,
    null,
    "Mercado",
    `🤝 NEGÓCIO FECHADO! ${CLUB_MAP[fromSeat.clubId]?.short} e ${CLUB_MAP[toSeat.clubId]?.short} confirmaram a troca: ${pFrom?.name} ⇄ ${pTo?.name}!`
  );
}

export function cancelTrade(state: GameState, seatId: string, tradeId: string): void {
  const s = state.season;
  if (!s) return;
  const trade = s.trades.find((t) => t.id === tradeId);
  if (!trade || trade.status !== "pending") return;
  if (trade.fromSeatId !== seatId) throw new Error("Apenas quem enviou pode cancelar a proposta.");
  trade.status = "cancelled";
}

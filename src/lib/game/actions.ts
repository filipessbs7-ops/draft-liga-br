import {
  addChat,
  applyPick,
  cancelTrade,
  humanSeats,
  initDraft,
  nextSeason,
  proposeTrade,
  resetCareer,
  respondTrade,
  seatById,
  simulateRound,
  swapFreeAgent,
} from "./engine";
import { CLUB_MAP, CLUBS } from "./teams";
import { FORMATIONS, STYLES } from "./types";
import type { Formation, GameState, Seat, Settings, Style } from "./types";

export type ActionPayload = Record<string, unknown>;

function requireSeat(state: GameState, seatId: string): Seat {
  const seat = seatById(state, seatId);
  if (!seat) throw new Error("Você não faz parte desta sala.");
  return seat;
}

function requireHost(state: GameState, seatId: string): void {
  if (state.hostId !== seatId) {
    throw new Error("Apenas o dono da sala pode fazer isso.");
  }
}

export function applyAction(
  state: GameState,
  seatId: string,
  action: string,
  payload: ActionPayload,
  now: number = Date.now()
): GameState {
  // CPUs não podem disparar ações via API
  const seat = seatById(state, seatId);
  if (seat?.isCpu) {
    throw new Error("Ação não permitida para bots.");
  }

  switch (action) {
    /* ------------------------------ LOBBY ------------------------------ */
    case "updateSettings": {
      requireHost(state, seatId);
      if (state.status !== "lobby") throw new Error("Configurações só podem ser alteradas no lobby.");
      const s = payload.settings as Partial<Settings> | undefined;
      if (s) {
        if (typeof s.maxPlayers === "number") state.settings.maxPlayers = Math.max(2, Math.min(8, s.maxPlayers));
        if (s.poolScope === "A" || s.poolScope === "AB") state.settings.poolScope = s.poolScope;
        if (typeof s.pickSeconds === "number") state.settings.pickSeconds = Math.max(0, Math.min(180, s.pickSeconds));
        if (typeof s.lotSize === "number") state.settings.lotSize = Math.max(5, Math.min(20, s.lotSize));
        if (typeof s.picksPerLot === "number") state.settings.picksPerLot = Math.max(1, Math.min(5, s.picksPerLot));
        if (s.draftOrder === "alternate" || s.draftOrder === "snake") state.settings.draftOrder = s.draftOrder;
        if (typeof s.maxSwaps === "number") state.settings.maxSwaps = Math.max(0, Math.min(20, s.maxSwaps));
      }
      return state;
    }

    case "addCpu": {
      requireHost(state, seatId);
      if (state.status !== "lobby") throw new Error("A partida já começou.");
      if (state.seats.length >= state.settings.maxPlayers) throw new Error("A sala já está cheia.");
      const cpuNum = state.seats.filter((s) => s.isCpu).length + 1;
      const cpuSeat: Seat = {
        id: `cpu-${crypto.randomUUID().slice(0, 8)}`,
        name: `Técnico CPU ${cpuNum}`,
        isCpu: true,
        clubId: null,
        ready: true,
      };
      state.seats.push(cpuSeat);
      addChat(state, null, "Sistema", `🤖 ${cpuSeat.name} entrou na sala.`);
      return state;
    }

    case "kickSeat": {
      requireHost(state, seatId);
      if (state.status !== "lobby") throw new Error("Não é possível expulsar após o início.");
      const targetId = String(payload.targetId ?? "");
      if (targetId === state.hostId) throw new Error("Não pode expulsar o dono da sala.");
      const idx = state.seats.findIndex((s) => s.id === targetId);
      if (idx !== -1) {
        const removed = state.seats.splice(idx, 1)[0];
        if (state.secrets && state.secrets[targetId]) delete state.secrets[targetId];
        addChat(state, null, "Sistema", `❌ ${removed.name} foi removido da sala.`);
      }
      return state;
    }

    case "toTeams": {
      requireHost(state, seatId);
      if (state.status !== "lobby") throw new Error("Fase inválida.");
      if (state.seats.length < 1) throw new Error("A sala precisa de pelo menos 1 participante.");
      state.status = "teams";
      state.seats.forEach((s) => {
        s.ready = s.isCpu; // CPU já fica pronta
      });
      addChat(state, null, "Sistema", "🏁 Escolha de clubes liberada!");
      return state;
    }

    /* ------------------------------ ESCOLHA DE CLUBES ------------------------------ */
    case "selectTeam": {
      const actor = requireSeat(state, seatId);
      if (state.status !== "teams") throw new Error("Fase de escolha de times encerrada.");
      const clubId = String(payload.clubId ?? "");
      const club = CLUB_MAP[clubId];
      if (!club) throw new Error("Clube inválido.");
      const takenBy = state.seats.find((s) => s.id !== actor.id && s.clubId === clubId);
      if (takenBy) throw new Error(`Este clube já foi escolhido por ${takenBy.name}.`);
      actor.clubId = clubId;
      actor.ready = true;
      addChat(state, null, "Sistema", `👕 ${actor.name} escolheu comandar o ${club.name}.`);
      return state;
    }

    case "startDraft": {
      requireHost(state, seatId);
      if (state.status !== "teams") throw new Error("Ainda não é hora do draft.");
      const unpicked = humanSeats(state).filter((s) => !s.clubId);
      if (unpicked.length > 0) {
        throw new Error(`Aguardando os técnicos escolherem seus clubes (${unpicked.map((u) => u.name).join(", ")}).`);
      }
      initDraft(state, now);
      return state;
    }

    /* ------------------------------ DRAFT ------------------------------ */
    case "pick": {
      requireSeat(state, seatId);
      if (state.status !== "draft") throw new Error("O draft não está acontecendo.");
      applyPick(state, seatId, String(payload.playerId ?? ""), now, false);
      return state;
    }

    /* ------------------------------ TEMPORADA ------------------------------ */
    case "setTactic": {
      const actor = requireSeat(state, seatId);
      if (!actor.clubId) throw new Error("Você não possui um clube.");
      const form = payload.formation as Formation | undefined;
      const st = payload.style as Style | undefined;
      if (form && !(form in FORMATIONS)) throw new Error("Formação inválida.");
      if (st && !STYLES.includes(st)) throw new Error("Estilo de jogo inválido.");
      const current = state.tactics[actor.clubId] ?? { formation: "4-3-3", style: "equilibrado" };
      state.tactics[actor.clubId] = {
        ...current,
        formation: form ?? current.formation,
        style: st ?? current.style,
      };
      return state;
    }

    case "setLineup": {
      const actor = requireSeat(state, seatId);
      if (!actor.clubId) throw new Error("Você não possui um clube.");
      const starters = (payload.starters as string[]) || [];
      const squad = state.squads[actor.clubId] ?? [];
      const validStarters = starters.filter((id) => squad.includes(id));
      if (validStarters.length !== 11) {
        throw new Error("Você deve selecionar exatamente 11 titulares do seu elenco.");
      }
      const current = state.tactics[actor.clubId] ?? { formation: "4-3-3", style: "equilibrado" };
      state.tactics[actor.clubId] = {
        ...current,
        starters: validStarters,
      };
      return state;
    }

    case "setSetPieces": {
      const actor = requireSeat(state, seatId);
      if (!actor.clubId) throw new Error("Você não possui um clube.");
      const squad = state.squads[actor.clubId] ?? [];
      const penalty = typeof payload.penalty === "string" && squad.includes(payload.penalty) ? payload.penalty : undefined;
      const freeKick = typeof payload.freeKick === "string" && squad.includes(payload.freeKick) ? payload.freeKick : undefined;
      const corner = typeof payload.corner === "string" && squad.includes(payload.corner) ? payload.corner : undefined;
      const current = state.tactics[actor.clubId] ?? { formation: "4-3-3", style: "equilibrado" };
      state.tactics[actor.clubId] = {
        ...current,
        setPieces: { penalty, freeKick, corner },
      };
      return state;
    }

    case "swapMarket": {
      const actor = requireSeat(state, seatId);
      if (state.status !== "season") throw new Error("Mercado aberto somente durante a temporada.");
      const outId = String(payload.outId ?? "");
      const inId = String(payload.inId ?? "");
      swapFreeAgent(state, actor, outId, inId);
      return state;
    }

    case "proposeTrade": {
      const actor = requireSeat(state, seatId);
      const toSeatId = String(payload.toSeatId ?? "");
      const fromPlayerId = String(payload.fromPlayerId ?? "");
      const toPlayerId = String(payload.toPlayerId ?? "");
      proposeTrade(state, actor.id, toSeatId, fromPlayerId, toPlayerId);
      return state;
    }

    case "respondTrade": {
      const actor = requireSeat(state, seatId);
      const tradeId = String(payload.tradeId ?? "");
      const accept = Boolean(payload.accept);
      respondTrade(state, actor.id, tradeId, accept);
      return state;
    }

    case "cancelTrade": {
      const actor = requireSeat(state, seatId);
      const tradeId = String(payload.tradeId ?? "");
      cancelTrade(state, actor.id, tradeId);
      return state;
    }

    case "toggleReady": {
      const actor = requireSeat(state, seatId);
      if (state.status !== "season") throw new Error("Apenas na temporada.");
      actor.ready = !actor.ready;
      // Se todos os humanos estiverem prontos, simula a rodada automaticamente!
      const humans = humanSeats(state);
      if (humans.every((h) => h.ready)) {
        simulateRound(state);
      }
      return state;
    }

    case "nextRound": {
      requireHost(state, seatId);
      if (state.status !== "season") throw new Error("A temporada não está em andamento.");
      simulateRound(state);
      return state;
    }

    case "simAll": {
      requireHost(state, seatId);
      if (state.status !== "season") throw new Error("A temporada não está em andamento.");
      let guard = 0;
      while (state.status === "season" && guard++ < 50) {
        simulateRound(state);
      }
      return state;
    }

    /* ------------------------------ FIM DE TEMPORADA / CARREIRA ------------------------------ */
    case "nextSeason": {
      requireHost(state, seatId);
      if (state.status !== "seasonEnd") throw new Error("Temporada ainda em andamento.");
      nextSeason(state);
      return state;
    }

    case "resetCareer": {
      requireHost(state, seatId);
      resetCareer(state);
      addChat(state, null, "Sistema", "🔄 O modo carreira foi reiniciado para uma nova dinastia!");
      return state;
    }

    /* ------------------------------ CHAT ------------------------------ */
    case "chat": {
      const actor = requireSeat(state, seatId);
      const text = String(payload.text ?? "").trim().slice(0, 140);
      if (text) {
        addChat(state, actor.id, actor.name, text);
      }
      return state;
    }

    default:
      throw new Error(`Ação '${action}' desconhecida.`);
  }
}

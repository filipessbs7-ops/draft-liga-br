"use client";

import {
  computeTable,
  getPlayer,
  isUnavailable,
  leaders,
  pickXi,
  ratingsOf,
  teamStrength,
  totalRounds,
} from "@/lib/game/engine";
import { CLUB_MAP } from "@/lib/game/teams";
import type { CupMatch, Division, Formation, GameState, Match, Player, Pos, Seat, Style } from "@/lib/game/types";
import { FORMATIONS, STYLES } from "@/lib/game/types";
import {
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crosshair,
  FastForward,
  Goal,
  ListOrdered,
  Play,
  Shield,
  Shirt,
  Sliders,
  Trophy,
  UserCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { cn, ClubShield, DivBadge, LastFive, PosTag, Spinner, ovrColor } from "./bits";
import { LiveMatchModal } from "./live-match-modal";

interface Props {
  state: GameState;
  mySeat: Seat;
  isHost: boolean;
  busy: boolean;
  act: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

type Tab = "tabela" | "calendario" | "resultados" | "copa" | "elenco" | "tatica" | "mercado" | "artilharia";

const CUP_STAGE_NAMES: Record<number, string> = {
  6: "16avos de Final",
  14: "Oitavas de Final",
  22: "Quartas de Final",
  30: "Semifinais",
  36: "Grande Final",
};

function zoneClass(pos: number, div: Division): string {
  if (div === "A") {
    if (pos <= 6) return "border-lime/80"; // Libertadores
    if (pos <= 12) return "border-sky-400/70"; // Sul-Americana
    if (pos >= 17) return "border-red-500/80"; // Rebaixamento
  } else {
    if (pos <= 4) return "border-lime/80"; // Acesso Série A
    if (pos >= 17) return "border-red-500/80"; // Z4 Série B
  }
  return "border-transparent";
}

function Pitch({
  state,
  clubId,
}: {
  state: GameState;
  clubId: string;
}) {
  const xi = pickXi(state, clubId);
  const rows: { pos: Pos; label: string }[] = [
    { pos: "F", label: "ATAQUE" },
    { pos: "M", label: "MEIO" },
    { pos: "D", label: "DEFESA" },
    { pos: "G", label: "GOL" },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-lime/20 bg-[#07281a] p-4">
      <div className="absolute inset-0 pitch-lines" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-14 w-48 -translate-x-1/2 border border-t-0 border-white/15" />
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-14 w-48 -translate-x-1/2 border border-b-0 border-white/15" />

      <div className="relative space-y-5 py-3">
        {rows.map((row) => {
          const list = xi.filter((e) => e.slot === row.pos);
          return (
            <div key={row.pos} className="flex items-center justify-center gap-3 sm:gap-6">
              {list.map((e) => {
                const p = e.player;
                return (
                  <div key={p.id} className="flex w-16 flex-col items-center gap-1">
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full border-2 bg-ink font-display text-sm shadow-lg",
                        ovrColor(e.eff)
                      )}
                      title={`Efetivo: ${e.eff} (Base: ${p.ovr})`}
                    >
                      {e.eff}
                    </span>
                    <span className="w-full truncate rounded bg-ink/80 px-1 text-center text-[9px] font-semibold text-white">
                      {p.name.split(" ").pop()}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Season({ state, mySeat, isHost, busy, act }: Props) {
  const [tab, setTab] = useState<Tab>("tabela");
  const [selectedDiv, setSelectedDiv] = useState<Division>("A");

  const s = state.season!;
  const [round, setRound] = useState<number>(s.roundsPlayed);

  useEffect(() => {
    setRound(s.roundsPlayed);
  }, [s.roundsPlayed]);

  const myTeamId = mySeat.clubId ?? "";
  const myDiv = state.divisions[myTeamId] ?? "A";

  useEffect(() => {
    setSelectedDiv(myDiv);
  }, [myDiv]);

  const maxRounds = totalRounds(state);
  const table = computeTable(state, selectedDiv);

  const myPos = table.findIndex((t) => t.clubId === myTeamId) + 1;
  const shownRound = Math.max(1, Math.min(round, s.roundsPlayed));
  const matches = s.fixtures[selectedDiv] && s.roundsPlayed > 0 ? s.fixtures[selectedDiv][shownRound - 1] : [];

  const myXi = pickXi(state, myTeamId);
  const myRatings = ratingsOf(myXi);
  const myTactic = state.tactics[myTeamId] ?? { formation: "4-3-3", style: "equilibrado" };

  const squadPlayers = (state.squads[myTeamId] ?? [])
    .map((id) => getPlayer(state, id))
    .filter((p): p is Player => !!p);

  const scorers = leaders(state, selectedDiv, "goals", 15);
  const assists = leaders(state, selectedDiv, "assists", 15);

  const tabs: { id: Tab; label: string; icon: typeof ListOrdered }[] = [
    { id: "tabela", label: "TABELA", icon: ListOrdered },
    { id: "calendario", label: "AGENDA & CALENDÁRIO", icon: CalendarDays },
    { id: "resultados", label: "RESULTADOS", icon: Goal },
    { id: "copa", label: "COPA DO BRASIL", icon: Trophy },
    { id: "elenco", label: "ELENCO", icon: Shirt },
    { id: "tatica", label: "TÁTICA", icon: Sliders },
    { id: "mercado", label: "MERCADO", icon: ArrowRightLeft },
    { id: "artilharia", label: "ESTATÍSTICAS", icon: Crosshair },
  ];

  // Partida selecionada para assistir ao vivo / replay
  const [selectedMatch, setSelectedMatch] = useState<(Match & { pensH?: number | null; pensA?: number | null; winner?: string | null }) | null>(null);

  // Calendário / Agenda
  const [calendarView, setCalendarView] = useState<"myTeam" | "league">("myTeam");
  const [calendarRound, setCalendarRound] = useState<number>(Math.min(maxRounds, Math.max(1, s.roundsPlayed + 1)));
  const [scheduleFilter, setScheduleFilter] = useState<"all" | "upcoming" | "played">("all");

  useEffect(() => {
    setCalendarRound(Math.min(maxRounds, Math.max(1, s.roundsPlayed + 1)));
  }, [s.roundsPlayed, maxRounds]);

  // Cronograma completo do meu clube
  const myTeamSchedule = (s.fixtures[myDiv] ?? []).map((roundMatches, idx) => {
    const roundNum = idx + 1;
    const match = roundMatches.find((m) => m.home === myTeamId || m.away === myTeamId);
    const isHome = match?.home === myTeamId;
    const opponentId = match ? (isHome ? match.away : match.home) : "";
    const isPlayed = match?.hs !== null && match?.as !== null;
    const isNext = roundNum === s.roundsPlayed + 1;

    let result: "V" | "E" | "D" | null = null;
    if (isPlayed && match && match.hs !== null && match.as !== null) {
      const myScore = isHome ? match.hs : match.as;
      const oppScore = isHome ? match.as : match.hs;
      if (myScore > oppScore) result = "V";
      else if (myScore < oppScore) result = "D";
      else result = "E";
    }

    return {
      roundNum,
      match,
      isHome,
      opponentId,
      isPlayed,
      isNext,
      result,
      cupStage: CUP_STAGE_NAMES[roundNum],
    };
  });

  const nextMatchInfo = myTeamSchedule.find((item) => item.isNext);

  // Tática: Titulares e Cobradores de Bolas Paradas
  const [startersList, setStartersList] = useState<string[]>(
    myTactic.starters ?? myXi.map((e) => e.player.id)
  );
  const [penTaker, setPenTaker] = useState<string>(myTactic.setPieces?.penalty ?? "");
  const [fkTaker, setFkTaker] = useState<string>(myTactic.setPieces?.freeKick ?? "");
  const [crnTaker, setCrnTaker] = useState<string>(myTactic.setPieces?.corner ?? "");

  useEffect(() => {
    if (myTactic.starters) {
      setStartersList(myTactic.starters);
    } else {
      setStartersList(myXi.map((e) => e.player.id));
    }
    setPenTaker(myTactic.setPieces?.penalty ?? "");
    setFkTaker(myTactic.setPieces?.freeKick ?? "");
    setCrnTaker(myTactic.setPieces?.corner ?? "");
  }, [myTeamId, state.tactics]);

  // Mercado: Sub-aba ("free" para agentes livres, "p2p" para trocas entre técnicos)
  const [marketTab, setMarketTab] = useState<"free" | "p2p">("free");
  const [marketOut, setMarketOut] = useState<string>("");
  const [marketIn, setMarketIn] = useState<string>("");

  // Proposta de troca direta
  const [tradeTargetSeat, setTradeTargetSeat] = useState<string>("");
  const [tradeTargetPlayer, setTradeTargetPlayer] = useState<string>("");
  const [tradeMyPlayer, setTradeMyPlayer] = useState<string>("");

  const otherHumanSeats = state.seats.filter((st) => !st.isCpu && st.id !== mySeat.id && st.clubId);
  const targetClubId = state.seats.find((st) => st.id === tradeTargetSeat)?.clubId;
  const targetSquad = targetClubId
    ? (state.squads[targetClubId] ?? []).map((id) => getPlayer(state, id)).filter((p): p is Player => !!p)
    : [];

  const outPlayer = getPlayer(state, marketOut);
  const freeAgentsFiltered = state.freeAgents
    .map((id) => getPlayer(state, id))
    .filter((p): p is Player => !!p)
    .filter((p) => !outPlayer || p.pos === outPlayer.pos)
    .sort((a, b) => b.ovr - a.ovr);

  const handleSwap = () => {
    if (marketOut && marketIn) {
      act("swapMarket", { outId: marketOut, inId: marketIn }).then((ok) => {
        if (ok) {
          setMarketOut("");
          setMarketIn("");
        }
      });
    }
  };

  return (
    <div className="relative min-h-screen bg-ink pb-20">
      <div className="absolute inset-0 stripe-bg" />

      {/* HEADER */}
      <div className="sticky top-0 z-20 border-b border-line bg-ink/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          {myTeamId && <ClubShield club={CLUB_MAP[myTeamId]} size={38} />}
          <div className="flex-1 min-w-0">
            <p className="text-[9px] font-bold tracking-[0.3em] text-mist">
              TEMPORADA {s.year} (ANO {s.number}) · SALA {state.code}
            </p>
            <p className="font-display text-lg tracking-wide text-white flex items-center gap-2">
              <span className="truncate">{CLUB_MAP[myTeamId]?.name}</span>
              <DivBadge div={myDiv} />
              {myPos > 0 && selectedDiv === myDiv && (
                <span className="text-xs text-mist font-normal">· {myPos}º lugar</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[9px] font-bold tracking-widest text-mist">RODADA</p>
              <p className="font-display text-xl leading-none text-lime">
                {s.roundsPlayed}<span className="text-white/30">/{maxRounds}</span>
              </p>
            </div>
          </div>
        </div>
        <div className="h-1 w-full bg-white/5">
          <div
            className="h-full bg-lime transition-all duration-700"
            style={{ width: `${(s.roundsPlayed / maxRounds) * 100}%` }}
          />
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pt-6">
        {/* BARRA DE AÇÕES DA RODADA */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl glass p-4">
          <div className="flex items-center gap-3">
            <button
              disabled={busy}
              onClick={() => act("toggleReady")}
              className={cn(
                "flex items-center gap-2 rounded-xl px-5 py-2.5 font-display text-sm tracking-wider transition",
                mySeat.ready
                  ? "bg-emerald-500 text-ink shadow"
                  : "border border-line bg-pane text-white hover:border-lime"
              )}
            >
              <UserCheck size={16} />
              {mySeat.ready ? "ESTOU PRONTO! (AGUARDANDO)" : "CONFIRMAR PRONTO"}
            </button>
            <span className="text-xs text-mist hidden sm:inline">
              Quando todos confirmarem, a rodada avança automaticamente.
            </span>
          </div>

          {isHost && (
            <div className="flex gap-2">
              <button
                disabled={busy || state.status !== "season"}
                onClick={() => act("nextRound")}
                className="flex items-center gap-2 rounded-xl bg-lime px-4 py-2 font-display text-sm tracking-wider text-ink transition hover:brightness-110 disabled:opacity-40"
              >
                {busy ? <Spinner /> : <Play size={14} />}
                SIMULAR RODADA
              </button>
              <button
                disabled={busy || state.status !== "season"}
                onClick={() => act("simAll")}
                className="flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-xs font-bold tracking-widest text-gold transition hover:bg-gold/20 disabled:opacity-40"
              >
                <FastForward size={13} /> TODAS
              </button>
            </div>
          )}
        </div>

        {/* NAVEGAÇÃO ENTRE ABAS */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold tracking-widest transition-all",
                tab === t.id
                  ? "border-lime bg-lime text-ink"
                  : "border-line bg-pane text-mist hover:text-white"
              )}
            >
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </div>

        {/* TABELA DE CLASSIFICAÇÃO */}
        {tab === "tabela" && (
          <div className="animate-pop space-y-4">
            {/* Alternador Série A / Série B */}
            <div className="flex gap-2">
              {(["A", "B"] as Division[]).map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDiv(d)}
                  className={cn(
                    "rounded-xl px-5 py-2 text-xs font-bold tracking-wider transition",
                    selectedDiv === d
                      ? "bg-lime text-ink font-display text-sm"
                      : "bg-pane border border-line text-mist hover:text-white"
                  )}
                >
                  BRASILEIRÃO SÉRIE {d}
                </button>
              ))}
            </div>

            <div className="overflow-hidden rounded-2xl glass">
              <div className="grid grid-cols-[2rem_1fr_repeat(8,2.2rem)_3.5rem] items-center gap-1 border-b border-line bg-white/5 px-3 py-2.5 text-[9px] font-bold tracking-widest text-mist sm:grid-cols-[2.5rem_1fr_repeat(8,2.4rem)_4rem]">
                <span>#</span>
                <span>CLUBE</span>
                <span className="text-center">P</span>
                <span className="text-center">J</span>
                <span className="text-center">V</span>
                <span className="text-center">E</span>
                <span className="text-center">D</span>
                <span className="text-center">GP</span>
                <span className="text-center">GC</span>
                <span className="text-center">SG</span>
                <span className="text-center">ÚLT.</span>
              </div>
              {table.map((row, i) => {
                const club = CLUB_MAP[row.clubId];
                const occupant = state.seats.find((s) => s.clubId === row.clubId);
                const isMine = row.clubId === myTeamId;

                return (
                  <div
                    key={row.clubId}
                    className={cn(
                      "grid grid-cols-[2rem_1fr_repeat(8,2.2rem)_3.5rem] items-center gap-1 border-b border-l-4 px-3 py-2 text-xs sm:grid-cols-[2.5rem_1fr_repeat(8,2.4rem)_4rem]",
                      zoneClass(i + 1, selectedDiv),
                      isMine
                        ? "border-lime bg-lime/10"
                        : occupant
                        ? "border-line bg-gold/5"
                        : "border-line odd:bg-white/[0.015]",
                      "border-b-line"
                    )}
                  >
                    <span className="font-display text-sm text-white/70">{i + 1}</span>
                    <span className="flex min-w-0 items-center gap-2">
                      {club && <ClubShield club={club} size={22} />}
                      <span className="hidden truncate font-semibold text-white sm:inline">
                        {club?.name}
                      </span>
                      <span className="truncate font-semibold text-white sm:hidden">
                        {club?.short}
                      </span>
                      {occupant && (
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[8px] font-bold tracking-widest",
                            isMine ? "bg-lime text-ink" : "bg-gold text-ink"
                          )}
                        >
                          {isMine ? "VOCÊ" : occupant.name.slice(0, 8).toUpperCase()}
                        </span>
                      )}
                    </span>
                    <span className="text-center font-display text-sm text-lime">{row.pts}</span>
                    <span className="text-center text-white/70">{row.j}</span>
                    <span className="text-center text-white/70">{row.v}</span>
                    <span className="text-center text-white/70">{row.e}</span>
                    <span className="text-center text-white/70">{row.d}</span>
                    <span className="text-center text-white/50">{row.gp}</span>
                    <span className="text-center text-white/50">{row.gc}</span>
                    <span className="text-center text-white/50">{row.sg}</span>
                    <span className="flex justify-center">
                      <LastFive seq={row.last5} />
                    </span>
                  </div>
                );
              })}
              <div className="flex flex-wrap gap-4 px-4 py-3 text-[10px] text-mist">
                {selectedDiv === "A" ? (
                  <>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-lime/80" /> Libertadores (G6)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-sky-400/70" /> Sul-Americana (G12)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-red-500/80" /> Rebaixamento Série B (Z4)
                    </span>
                  </>
                ) : (
                  <>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-lime/80" /> Acesso à Série A (G4)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-red-500/80" /> Zona de Descenso (Z4)
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* AGENDA E CALENDÁRIO */}
        {tab === "calendario" && (
          <div className="animate-pop space-y-6">
            {/* HERO: PRÓXIMO COMPROMISSO DO MEU CLUBE */}
            {nextMatchInfo ? (
              (() => {
                const oppClub = CLUB_MAP[nextMatchInfo.opponentId];
                const myClub = CLUB_MAP[myTeamId];
                const oppStr = teamStrength(state, nextMatchInfo.opponentId);

                return (
                  <div className="relative overflow-hidden rounded-2xl border border-lime/30 bg-gradient-to-r from-ink via-pane to-ink p-6 shadow-xl">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-2.5 w-2.5 rounded-full bg-lime animate-ping" />
                        <span className="text-xs font-mono font-bold tracking-wider text-lime uppercase">
                          Próximo Jogo · Rodada {nextMatchInfo.roundNum} de {maxRounds}
                        </span>
                      </div>
                      <span className="text-xs text-mist font-medium flex items-center gap-1.5">
                        <Clock size={13} className="text-lime" />
                        {nextMatchInfo.isHome ? "🏠 Mando de Campo: Sua Casa" : "✈️ Mando de Campo: Fora de Casa"}
                      </span>
                    </div>

                    <div className="grid grid-cols-5 items-center text-center py-2">
                      {/* Meu Clube */}
                      <div className="col-span-2 flex flex-col items-center">
                        <div className="mb-2">
                          {myClub && <ClubShield club={myClub} size={48} />}
                        </div>
                        <span className="font-display text-base text-white truncate max-w-[160px]">
                          {myClub?.name}
                        </span>
                        <span className="text-[10px] text-lime font-mono font-bold uppercase mt-0.5">
                          {nextMatchInfo.isHome ? "(Mandante)" : "(Visitante)"}
                        </span>
                      </div>

                      {/* VS */}
                      <div className="col-span-1 flex flex-col items-center">
                        <span className="font-display text-3xl font-black text-white/40 tracking-wider">
                          VS
                        </span>
                        <span className="mt-1 rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-[10px] font-mono text-zinc-300">
                          Série {myDiv}
                        </span>
                      </div>

                      {/* Adversário */}
                      <div className="col-span-2 flex flex-col items-center">
                        <div className="mb-2">
                          {oppClub && <ClubShield club={oppClub} size={48} />}
                        </div>
                        <span className="font-display text-base text-white truncate max-w-[160px]">
                          {oppClub?.name}
                        </span>
                        <span className="text-[10px] text-mist font-mono mt-0.5">
                          Força: <strong className="text-white">{oppStr.toFixed(1)}</strong>
                        </span>
                      </div>
                    </div>

                    {nextMatchInfo.cupStage && (
                      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-gold">
                        <span className="flex items-center gap-1.5 font-bold">
                          <Trophy size={14} /> Rodada com Copa do Brasil: {nextMatchInfo.cupStage}
                        </span>
                        <span className="text-[11px] text-mist">
                          Os confrontos eliminatórios da Copa também avançam nesta rodada!
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="rounded-2xl glass p-6 text-center">
                <p className="font-display text-lg text-lime">🏆 FIM DO CAMPEONATO!</p>
                <p className="text-xs text-mist mt-1">Todas as 38 rodadas da temporada foram concluídas.</p>
              </div>
            )}

            {/* SELETOR DE MODO: AGENDA DO MEU CLUBE vs TODAS AS RODADAS */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setCalendarView("myTeam")}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-2 font-display text-xs tracking-wider transition border",
                    calendarView === "myTeam"
                      ? "bg-lime text-ink border-lime"
                      : "bg-pane border-line text-mist hover:text-white"
                  )}
                >
                  <Calendar size={14} /> AGENDA DO MEU CLUBE
                </button>
                <button
                  onClick={() => setCalendarView("league")}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-2 font-display text-xs tracking-wider transition border",
                    calendarView === "league"
                      ? "bg-lime text-ink border-lime"
                      : "bg-pane border-line text-mist hover:text-white"
                  )}
                >
                  <CalendarDays size={14} /> TODAS AS RODADAS DA LIGA
                </button>
              </div>

              {calendarView === "myTeam" && (
                <div className="flex gap-1.5 text-xs">
                  <button
                    onClick={() => setScheduleFilter("all")}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
                      scheduleFilter === "all" ? "bg-white/15 text-white" : "text-mist hover:text-white"
                    )}
                  >
                    Todos (38)
                  </button>
                  <button
                    onClick={() => setScheduleFilter("upcoming")}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
                      scheduleFilter === "upcoming" ? "bg-white/15 text-lime" : "text-mist hover:text-white"
                    )}
                  >
                    Próximos ({myTeamSchedule.filter((m) => !m.isPlayed).length})
                  </button>
                  <button
                    onClick={() => setScheduleFilter("played")}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
                      scheduleFilter === "played" ? "bg-white/15 text-white" : "text-mist hover:text-white"
                    )}
                  >
                    Jogados ({myTeamSchedule.filter((m) => m.isPlayed).length})
                  </button>
                </div>
              )}
            </div>

            {/* MODO 1: AGENDA DO MEU TIME */}
            {calendarView === "myTeam" && (
              <div className="space-y-2.5">
                {myTeamSchedule
                  .filter((item) => {
                    if (scheduleFilter === "upcoming") return !item.isPlayed;
                    if (scheduleFilter === "played") return item.isPlayed;
                    return true;
                  })
                  .map((item) => {
                    const opp = CLUB_MAP[item.opponentId];
                    const m = item.match;

                    return (
                      <div
                        key={item.roundNum}
                        className={cn(
                          "rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 transition",
                          item.isNext
                            ? "border-lime bg-lime/10 shadow-lg ring-1 ring-lime/40"
                            : item.isPlayed
                            ? "glass"
                            : "bg-white/[0.02] border-white/5 opacity-85 hover:opacity-100"
                        )}
                      >
                        {/* Rodada & Mando */}
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "font-mono text-xs font-black px-2 py-1 rounded",
                              item.isNext
                                ? "bg-lime text-ink"
                                : item.isPlayed
                                ? "bg-white/10 text-white"
                                : "bg-white/5 text-mist"
                            )}
                          >
                            R{item.roundNum}
                          </span>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-mist">
                                {item.isHome ? "🏠 Em Casa" : "✈️ Fora"}
                              </span>
                              {item.cupStage && (
                                <span className="text-[10px] text-gold font-bold flex items-center gap-1">
                                  <Trophy size={11} /> {item.cupStage}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Adversário */}
                        <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                          {opp && <ClubShield club={opp} size={28} />}
                          <div>
                            <p className="font-semibold text-white text-sm">
                              {opp?.name ?? item.opponentId}
                            </p>
                            <p className="text-[10px] text-mist">{opp?.city}</p>
                          </div>
                        </div>

                        {/* Placar ou Status */}
                        <div className="flex items-center gap-3">
                          {item.isPlayed && m ? (
                            <>
                              <span
                                className={cn(
                                  "font-display text-base px-2.5 py-0.5 rounded",
                                  item.result === "V"
                                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                                    : item.result === "D"
                                    ? "bg-red-500/20 text-red-400 border border-red-500/40"
                                    : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/40"
                                )}
                              >
                                {item.result} · {item.isHome ? `${m.hs} x ${m.as}` : `${m.as} x ${m.hs}`}
                              </span>
                              <button
                                onClick={() => setSelectedMatch(m)}
                                className="text-lime hover:underline font-bold text-xs flex items-center gap-1 ml-2"
                              >
                                <Play size={11} /> Lances
                              </button>
                            </>
                          ) : item.isNext ? (
                            <span className="font-mono text-xs font-bold text-lime bg-lime/20 border border-lime/40 px-3 py-1 rounded-full animate-pulse">
                              PRÓXIMO JOGO
                            </span>
                          ) : (
                            <span className="font-mono text-xs text-mist bg-white/5 px-2.5 py-0.5 rounded">
                              Agendado
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* MODO 2: TODAS AS RODADAS DA LIGA */}
            {calendarView === "league" && (
              <div className="space-y-4">
                {/* Controles de Navegação da Rodada */}
                <div className="rounded-2xl glass p-4 flex flex-wrap items-center justify-between gap-4">
                  {/* Divisão */}
                  <div className="flex gap-2">
                    {(["A", "B"] as Division[]).map((d) => (
                      <button
                        key={d}
                        onClick={() => setSelectedDiv(d)}
                        className={cn(
                          "rounded-xl px-4 py-1.5 text-xs font-bold tracking-wider transition",
                          selectedDiv === d
                            ? "bg-lime text-ink"
                            : "bg-pane border border-line text-mist hover:text-white"
                        )}
                      >
                        SÉRIE {d}
                      </button>
                    ))}
                  </div>

                  {/* Stepper da Rodada */}
                  <div className="flex items-center gap-2">
                    <button
                      disabled={calendarRound <= 1}
                      onClick={() => setCalendarRound(1)}
                      className="rounded-lg border border-line p-1.5 text-mist hover:text-white disabled:opacity-30"
                      title="Primeira Rodada"
                    >
                      «
                    </button>
                    <button
                      disabled={calendarRound <= 1}
                      onClick={() => setCalendarRound(calendarRound - 1)}
                      className="rounded-lg border border-line p-1.5 text-mist hover:text-white disabled:opacity-30"
                      title="Rodada Anterior"
                    >
                      <ChevronLeft size={16} />
                    </button>

                    <span className="font-display text-base text-white px-2">
                      RODADA <span className="text-lime">{calendarRound}</span> / {maxRounds}
                    </span>

                    <button
                      disabled={calendarRound >= maxRounds}
                      onClick={() => setCalendarRound(calendarRound + 1)}
                      className="rounded-lg border border-line p-1.5 text-mist hover:text-white disabled:opacity-30"
                      title="Próxima Rodada"
                    >
                      <ChevronRight size={16} />
                    </button>
                    <button
                      disabled={calendarRound >= maxRounds}
                      onClick={() => setCalendarRound(maxRounds)}
                      className="rounded-lg border border-line p-1.5 text-mist hover:text-white disabled:opacity-30"
                      title="Última Rodada"
                    >
                      »
                    </button>

                    <button
                      onClick={() => setCalendarRound(Math.min(maxRounds, Math.max(1, s.roundsPlayed + 1)))}
                      className="ml-2 text-xs font-bold text-lime hover:underline"
                    >
                      (Rodada Atual: {Math.min(maxRounds, s.roundsPlayed + 1)})
                    </button>
                  </div>
                </div>

                {/* Info da Rodada */}
                <div className="flex items-center justify-between text-xs text-mist px-2">
                  <span>
                    {calendarRound <= s.roundsPlayed ? (
                      <span className="text-emerald-400 font-bold">✓ Rodada já realizada</span>
                    ) : calendarRound === s.roundsPlayed + 1 ? (
                      <span className="text-lime font-bold">⚡ Próxima rodada a ser disputada</span>
                    ) : (
                      <span>⏳ Rodada futura programada</span>
                    )}
                  </span>
                  {CUP_STAGE_NAMES[calendarRound] && (
                    <span className="text-gold font-bold flex items-center gap-1">
                      <Trophy size={13} /> {CUP_STAGE_NAMES[calendarRound]}
                    </span>
                  )}
                </div>

                {/* Grade de 10 jogos da rodada */}
                <div className="grid gap-3 lg:grid-cols-2">
                  {(s.fixtures[selectedDiv]?.[calendarRound - 1] ?? []).map((m, idx) => {
                    const h = CLUB_MAP[m.home];
                    const a = CLUB_MAP[m.away];
                    const isPlayed = m.hs !== null && m.as !== null;
                    const involvesMe = m.home === myTeamId || m.away === myTeamId;

                    return (
                      <div
                        key={idx}
                        className={cn(
                          "rounded-2xl border p-3.5 transition",
                          involvesMe ? "border-lime/50 bg-lime/10 ring-1 ring-lime/30" : "glass"
                        )}
                      >
                        {involvesMe && (
                          <div className="mb-2 flex items-center justify-between text-[10px] font-bold text-lime uppercase tracking-wider">
                            <span>⭐ Seu Jogo</span>
                            <span>{m.home === myTeamId ? "Mando de Campo" : "Visitante"}</span>
                          </div>
                        )}

                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                          {/* Mandante */}
                          <div className="flex items-center justify-end gap-2 text-right">
                            <span className="truncate text-sm font-semibold text-white">{h?.name}</span>
                            {h && <ClubShield club={h} size={26} />}
                          </div>

                          {/* Placar ou VS */}
                          <div className="text-center">
                            {isPlayed ? (
                              <span className="rounded-lg bg-ink px-3 py-1.5 font-display text-lg tracking-wider text-white">
                                <span className={cn((m.hs ?? 0) > (m.as ?? 0) && "text-lime font-bold")}>{m.hs}</span>
                                <span className="mx-1 text-white/30">-</span>
                                <span className={cn((m.as ?? 0) > (m.hs ?? 0) && "text-lime font-bold")}>{m.as}</span>
                              </span>
                            ) : (
                              <span className="rounded-lg bg-white/5 border border-white/10 px-3 py-1 font-mono text-xs text-mist font-bold">
                                VS
                              </span>
                            )}
                          </div>

                          {/* Visitante */}
                          <div className="flex items-center gap-2">
                            {a && <ClubShield club={a} size={26} />}
                            <span className="truncate text-sm font-semibold text-white">{a?.name}</span>
                          </div>
                        </div>

                        {/* Botão de lances se já jogado */}
                        {isPlayed && (
                          <div className="mt-2.5 pt-2 border-t border-line/50 flex items-center justify-end">
                            <button
                              onClick={() => setSelectedMatch(m)}
                              className="text-[11px] font-bold text-lime hover:underline flex items-center gap-1"
                            >
                              <Play size={10} /> Assistir Lances
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* RESULTADOS DA RODADA */}
        {tab === "resultados" && (
          <div className="animate-pop space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {(["A", "B"] as Division[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setSelectedDiv(d)}
                    className={cn(
                      "rounded-xl px-4 py-1.5 text-xs font-bold tracking-wider transition",
                      selectedDiv === d
                        ? "bg-lime text-ink"
                        : "bg-pane border border-line text-mist hover:text-white"
                    )}
                  >
                    SÉRIE {d}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  disabled={shownRound <= 1}
                  onClick={() => setRound(shownRound - 1)}
                  className="rounded-lg border border-line p-1.5 text-mist hover:text-white disabled:opacity-30"
                >
                  <ChevronLeft size={16} />
                </button>
                <p className="font-display text-lg text-white">
                  RODADA <span className="text-lime">{shownRound}</span>
                </p>
                <button
                  disabled={shownRound >= s.roundsPlayed}
                  onClick={() => setRound(shownRound + 1)}
                  className="rounded-lg border border-line p-1.5 text-mist hover:text-white disabled:opacity-30"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {s.roundsPlayed === 0 ? (
              <p className="py-16 text-center text-sm text-mist">Nenhuma rodada simulada ainda.</p>
            ) : (
              <div className="grid gap-2.5 lg:grid-cols-2">
                {matches.map((m, i) => {
                  const h = CLUB_MAP[m.home];
                  const a = CLUB_MAP[m.away];
                  const involvesMe = m.home === myTeamId || m.away === myTeamId;
                  const goals = m.events.filter((e) => e.type === "goal");
                  const cards = m.events.filter((e) => e.type === "yellow" || e.type === "red");
                  const injuries = m.events.filter((e) => e.type === "injury");

                  return (
                    <div
                      key={i}
                      className={cn(
                        "rounded-2xl border p-3.5",
                        involvesMe ? "border-lime/40 bg-lime/5" : "glass"
                      )}
                    >
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <div className="flex items-center justify-end gap-2 text-right">
                          <span className="truncate text-sm font-semibold text-white">{h?.name}</span>
                          {h && <ClubShield club={h} size={26} />}
                        </div>
                        <span className="rounded-lg bg-ink px-3 py-1.5 font-display text-xl tracking-wider text-white">
                          <span className={cn((m.hs ?? 0) > (m.as ?? 0) && "text-lime")}>{m.hs}</span>
                          <span className="mx-1 text-white/30">-</span>
                          <span className={cn((m.as ?? 0) > (m.hs ?? 0) && "text-lime")}>{m.as}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          {a && <ClubShield club={a} size={26} />}
                          <span className="truncate text-sm font-semibold text-white">{a?.name}</span>
                        </div>
                      </div>

                      {/* Eventos da partida */}
                      {(goals.length > 0 || cards.length > 0 || injuries.length > 0) && (
                        <div className="mt-3 border-t border-line/60 pt-2 text-[10px] space-y-1">
                          {goals.map((e, k) => (
                            <p key={`g-${k}`} className="text-lime flex items-center justify-center gap-1.5">
                              <Goal size={11} /> {getPlayer(state, e.player)?.name} ({e.min}&apos;)
                              {e.assist && <span className="text-mist">· Assist: {getPlayer(state, e.assist)?.name}</span>}
                            </p>
                          ))}
                          {cards.map((e, k) => (
                            <p key={`c-${k}`} className={cn("text-center", e.type === "red" ? "text-red-400 font-bold" : "text-gold")}>
                              {e.type === "red" ? "🟥" : "🟨"} {getPlayer(state, e.player)?.name} ({e.min}&apos;)
                            </p>
                          ))}
                          {injuries.map((e, k) => (
                            <p key={`inj-${k}`} className="text-orange-400 text-center flex items-center justify-center gap-1">
                              <AlertTriangle size={10} /> {getPlayer(state, e.player)?.name} lesionou-se ({e.out} rodadas fora)
                            </p>
                          ))}
                        </div>
                      )}

                      <button
                        onClick={() => setSelectedMatch(m)}
                        className="mt-3 w-full rounded-xl bg-white/5 hover:bg-white/10 py-1.5 text-xs font-bold text-zinc-300 flex items-center justify-center gap-1.5 transition border border-white/5"
                      >
                        <Play size={12} className="text-lime" /> Assistir Lance a Lance
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* COPA DO BRASIL */}
        {tab === "copa" && (
          <div className="animate-pop space-y-6">
            <div className="rounded-2xl glass p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Trophy className="text-gold" size={24} />
                  <h3 className="font-display text-xl text-white">COPA DO BRASIL {s.year}</h3>
                </div>
                <p className="text-xs text-mist">
                  Torneio eliminatório paralelo entre 32 clubes das Séries A e B. Empates decididos nos pênaltis!
                </p>
              </div>

              {s.cup?.champion && (
                <div className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-2 text-right">
                  <p className="text-[10px] font-bold tracking-widest text-gold">CAMPEÃO DA COPA</p>
                  <p className="font-display text-base text-white flex items-center gap-2 justify-end">
                    <ClubShield club={CLUB_MAP[s.cup.champion]} size={20} />
                    {CLUB_MAP[s.cup.champion]?.name}
                  </p>
                </div>
              )}
            </div>

            {/* Fases do Torneio */}
            <div className="space-y-6">
              {[
                { idx: 4, name: "GRANDE FINAL", round: "final" },
                { idx: 3, name: "SEMIFINAIS", round: "semifinal" },
                { idx: 2, name: "QUARTAS DE FINAL", round: "quartas" },
                { idx: 1, name: "OITAVAS DE FINAL", round: "oitavas" },
                { idx: 0, name: "16AVOS DE FINAL", round: "16avos" },
              ].map((phase) => {
                const phaseMatches = s.cup?.matches.filter((m) => m.roundIndex === phase.idx) ?? [];
                if (phaseMatches.length === 0) return null;

                return (
                  <div key={phase.idx} className="space-y-3">
                    <div className="flex items-center gap-2 border-b border-line pb-2">
                      <span className="font-display text-sm tracking-wider text-lime">
                        {phase.name}
                      </span>
                      <span className="text-[10px] font-mono text-mist">
                        ({phaseMatches.length} {phaseMatches.length === 1 ? "jogo" : "jogos"})
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {phaseMatches.map((m) => {
                        const h = CLUB_MAP[m.home];
                        const a = CLUB_MAP[m.away];
                        const isPlayed = m.hs !== null && m.as !== null;
                        const involvesMe = m.home === myTeamId || m.away === myTeamId;

                        return (
                          <div
                            key={m.id}
                            className={cn(
                              "rounded-xl border p-3 flex flex-col justify-between transition",
                              involvesMe ? "border-lime/50 bg-lime/10" : "glass",
                              m.winner && involvesMe && m.winner === myTeamId && "ring-1 ring-lime"
                            )}
                          >
                            <div className="space-y-2">
                              {/* Mandante */}
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  {h && <ClubShield club={h} size={20} />}
                                  <span className={cn("truncate font-medium", m.winner === m.home ? "text-lime font-bold" : "text-white/80")}>
                                    {h?.name ?? m.home}
                                  </span>
                                </div>
                                <span className="font-display text-base text-white ml-2">
                                  {isPlayed ? m.hs : "-"}
                                </span>
                              </div>

                              {/* Visitante */}
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  {a && <ClubShield club={a} size={20} />}
                                  <span className={cn("truncate font-medium", m.winner === m.away ? "text-lime font-bold" : "text-white/80")}>
                                    {a?.name ?? m.away}
                                  </span>
                                </div>
                                <span className="font-display text-base text-white ml-2">
                                  {isPlayed ? m.as : "-"}
                                </span>
                              </div>
                            </div>

                            {/* Pênaltis ou vencedor */}
                            {isPlayed && (
                              <div className="mt-2.5 pt-2 border-t border-line/60 flex items-center justify-between text-[10px]">
                                {m.pensH !== undefined && m.pensH !== null ? (
                                  <span className="text-gold font-mono font-bold">
                                    Pên: {m.pensH} x {m.pensA}
                                  </span>
                                ) : (
                                  <span className="text-mist truncate">
                                    Passou: <strong className="text-white">{CLUB_MAP[m.winner ?? ""]?.short}</strong>
                                  </span>
                                )}
                                <button
                                  onClick={() => setSelectedMatch(m)}
                                  className="text-lime hover:underline font-bold flex items-center gap-1"
                                >
                                  <Play size={10} /> Lances
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MEU ELENCO */}
        {tab === "elenco" && (
          <div className="grid animate-pop gap-4 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <div className="mb-3 flex items-center justify-between rounded-2xl glass px-5 py-4">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.3em] text-mist">FORÇA GERAL DO TIME</p>
                  <p className="font-display text-4xl text-lime">{myRatings.overall.toFixed(1)}</p>
                  <p className="text-xs text-mist">Ataque: {myRatings.att.toFixed(1)} · Defesa: {myRatings.def.toFixed(1)}</p>
                </div>
                <div className="text-right text-xs text-mist">
                  <p>{squadPlayers.length} jogadores</p>
                  <p>Esquema: {myTactic.formation} ({myTactic.style})</p>
                </div>
              </div>
              <Pitch state={state} clubId={myTeamId} />
            </div>

            <div className="rounded-2xl glass p-4">
              <p className="mb-3 font-display text-sm tracking-wider text-white">ELENCO COMPLETO</p>
              <div className="space-y-3">
                {(["G", "D", "M", "F"] as Pos[]).map((pos) => (
                  <div key={pos}>
                    <div className="mb-1 flex items-center gap-2">
                      <PosTag pos={pos} />
                    </div>
                    <div className="space-y-1">
                      {squadPlayers
                        .filter((p) => p.pos === pos)
                        .sort((a, b) => b.ovr - a.ovr)
                        .map((p) => {
                          const status = isUnavailable(state, p.id);
                          return (
                            <div
                              key={p.id}
                              className={cn(
                                "flex items-center justify-between rounded-lg px-3 py-1.5 text-xs",
                                status ? "bg-red-500/10 border border-red-500/30" : "bg-white/[0.03]"
                              )}
                            >
                              <span className="flex items-center gap-2 text-white/85">
                                {status === "injury" && <AlertTriangle size={12} className="text-orange-400" />}
                                {status === "suspension" && <span className="text-[10px]">🟥</span>}
                                {p.name}
                                <span className="text-[10px] text-mist">({p.age} anos)</span>
                              </span>
                              <div className="flex items-center gap-3">
                                <div className="hidden sm:flex items-center gap-2 text-[9px] text-white/50">
                                  <span>FIN {p.attrs.fin}</span>
                                  <span>PAS {p.attrs.pas}</span>
                                  <span>DRI {p.attrs.dri}</span>
                                  <span>DEF {p.attrs.def}</span>
                                  <span>PHY {p.attrs.phy}</span>
                                </div>
                                <span className={cn("font-display text-xs", ovrColor(p.ovr).split(" ")[0])}>
                                  {p.ovr}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TÁTICA E ESQUEMA */}
        {tab === "tatica" && (
          <div className="animate-pop grid gap-6 lg:grid-cols-2">
            {/* Formação, Estilo e Bolas Paradas */}
            <div className="rounded-2xl glass p-6 space-y-6">
              <h3 className="font-display text-xl tracking-wider text-white">FORMAÇÃO E ESTILO</h3>

              <div>
                <label className="block mb-2 font-bold text-xs text-mist tracking-widest">FORMAÇÃO TÁTICA</label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(FORMATIONS) as Formation[]).map((f) => (
                    <button
                      key={f}
                      disabled={busy}
                      onClick={() => act("setTactic", { formation: f })}
                      className={cn(
                        "rounded-xl py-3 font-display text-base tracking-wider transition border",
                        myTactic.formation === f
                          ? "border-lime bg-lime text-ink"
                          : "border-line bg-pane text-white hover:border-white/30"
                      )}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block mb-2 font-bold text-xs text-mist tracking-widest">ESTILO DE JOGO</label>
                <div className="grid grid-cols-3 gap-2">
                  {STYLES.map((st) => (
                    <button
                      key={st}
                      disabled={busy}
                      onClick={() => act("setTactic", { style: st })}
                      className={cn(
                        "rounded-xl py-3 text-xs font-bold uppercase tracking-wider transition border",
                        myTactic.style === st
                          ? "border-lime bg-lime text-ink font-display text-sm"
                          : "border-line bg-pane text-white hover:border-white/30"
                      )}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cobradores de Bolas Paradas */}
              <div className="border-t border-line pt-5 space-y-4">
                <h4 className="font-display text-sm tracking-wider text-white flex items-center gap-2">
                  <Crosshair size={16} className="text-lime" /> COBRADORES DE BOLAS PARADAS
                </h4>

                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div>
                    <label className="block mb-1 text-[11px] font-bold text-mist">PÊNALTIS</label>
                    <select
                      value={penTaker}
                      onChange={(e) => setPenTaker(e.target.value)}
                      className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-white"
                    >
                      <option value="">Automático</option>
                      {squadPlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (FIN {p.attrs.fin})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block mb-1 text-[11px] font-bold text-mist">FALTAS</label>
                    <select
                      value={fkTaker}
                      onChange={(e) => setFkTaker(e.target.value)}
                      className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-white"
                    >
                      <option value="">Automático</option>
                      {squadPlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (FIN {p.attrs.fin} / PAS {p.attrs.pas})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block mb-1 text-[11px] font-bold text-mist">ESCANTEIOS</label>
                    <select
                      value={crnTaker}
                      onChange={(e) => setCrnTaker(e.target.value)}
                      className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-white"
                    >
                      <option value="">Automático</option>
                      {squadPlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (PAS {p.attrs.pas})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  disabled={busy}
                  onClick={() =>
                    act("setSetPieces", {
                      penalty: penTaker || undefined,
                      freeKick: fkTaker || undefined,
                      corner: crnTaker || undefined,
                    })
                  }
                  className="rounded-xl bg-pane border border-lime/40 text-lime hover:bg-lime/10 px-4 py-2 text-xs font-bold transition w-full"
                >
                  Salvar Cobradores de Bolas Paradas
                </button>
              </div>
            </div>

            {/* Escalação Manual dos 11 Titulares */}
            <div className="rounded-2xl glass p-6 space-y-4 flex flex-col">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-xl tracking-wider text-white">11 TITULARES</h3>
                  <p className="text-xs text-mist">
                    Selecione manualmente os 11 atletas que iniciam as partidas.
                  </p>
                </div>
                <span
                  className={cn(
                    "font-display text-sm px-3 py-1 rounded-full border",
                    startersList.length === 11
                      ? "bg-lime/20 border-lime text-lime"
                      : "bg-red-500/20 border-red-500 text-red-400"
                  )}
                >
                  {startersList.length}/11 Titulares
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  disabled={busy}
                  onClick={() => {
                    const best = pickXi(state, myTeamId).map((e) => e.player.id);
                    setStartersList(best);
                  }}
                  className="text-[11px] font-bold text-mist hover:text-white px-2.5 py-1 rounded-lg bg-white/5 border border-line transition"
                >
                  Auto-Escalar Melhores
                </button>
                <button
                  disabled={busy || startersList.length !== 11}
                  onClick={() => act("setLineup", { starters: startersList })}
                  className="ml-auto rounded-xl bg-lime px-4 py-1.5 font-display text-xs text-ink tracking-wider transition hover:brightness-110 disabled:opacity-40"
                >
                  SALVAR ESCALAÇÃO
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[480px] pr-1">
                {squadPlayers
                  .sort((a, b) => b.ovr - a.ovr)
                  .map((p) => {
                    const isStarter = startersList.includes(p.id);
                    const status = isUnavailable(state, p.id);

                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          if (isStarter) {
                            setStartersList(startersList.filter((id) => id !== p.id));
                          } else {
                            if (startersList.length < 11) {
                              setStartersList([...startersList, p.id]);
                            }
                          }
                        }}
                        className={cn(
                          "w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs transition border text-left",
                          isStarter
                            ? "bg-lime/15 border-lime text-white"
                            : "bg-pane border-line text-white/70 hover:border-white/20"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "h-4 w-4 rounded flex items-center justify-center text-[10px] font-bold",
                              isStarter ? "bg-lime text-ink" : "border border-white/20 text-transparent"
                            )}
                          >
                            ✓
                          </span>
                          <PosTag pos={p.pos} />
                          <span className="font-medium text-white">{p.name}</span>
                          {status && <span className="text-[10px] text-red-400">({status})</span>}
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-mist">
                            <span>FIN {p.attrs.fin}</span>
                            <span>PAS {p.attrs.pas}</span>
                            <span>DEF {p.attrs.def}</span>
                          </div>
                          <span className={cn("font-display", ovrColor(p.ovr).split(" ")[0])}>{p.ovr}</span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {/* MERCADO */}
        {tab === "mercado" && (
          <div className="animate-pop space-y-6">
            {/* Sub-abas de Mercado */}
            <div className="flex gap-2 border-b border-line pb-3">
              <button
                onClick={() => setMarketTab("free")}
                className={cn(
                  "rounded-xl px-4 py-2 font-display text-xs tracking-wider transition border",
                  marketTab === "free"
                    ? "bg-lime text-ink border-lime"
                    : "bg-pane border-line text-mist hover:text-white"
                )}
              >
                AGENTES LIVRES
              </button>
              <button
                onClick={() => setMarketTab("p2p")}
                className={cn(
                  "rounded-xl px-4 py-2 font-display text-xs tracking-wider transition border flex items-center gap-2",
                  marketTab === "p2p"
                    ? "bg-lime text-ink border-lime"
                    : "bg-pane border-line text-mist hover:text-white"
                )}
              >
                <ArrowRightLeft size={14} /> TROCAS ENTRE TÉCNICOS
                {(s.trades ?? []).filter((t) => t.toSeatId === mySeat.id && t.status === "pending").length > 0 && (
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                )}
              </button>
            </div>

            {/* Sub-aba 1: Agentes Livres */}
            {marketTab === "free" && (
              <div className="space-y-4">
                <div className="rounded-2xl glass p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg text-white">MERCADO DE AGENTES LIVRES</h3>
                    <p className="text-xs text-mist">
                      Troque um jogador do seu time por um agente livre da mesma posição.
                      ({state.settings.maxSwaps - (s.swapsUsed[mySeat.id] ?? 0)} trocas restantes nesta temporada)
                    </p>
                  </div>

                  <button
                    disabled={busy || !marketOut || !marketIn}
                    onClick={handleSwap}
                    className="rounded-xl bg-lime px-6 py-2.5 font-display text-base text-ink tracking-wider transition hover:brightness-110 disabled:opacity-40"
                  >
                    CONFIRMAR TROCA
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl glass p-4">
                    <p className="font-display text-sm tracking-wider text-red-400 mb-3">1. SELECIONE QUEM SAI</p>
                    <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                      {squadPlayers.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            setMarketOut(p.id);
                            setMarketIn("");
                          }}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition border text-left",
                            marketOut === p.id
                              ? "border-red-400 bg-red-400/15 text-white"
                              : "border-line bg-pane text-white/80 hover:border-white/30"
                          )}
                        >
                          <span className="flex items-center gap-2">
                            <PosTag pos={p.pos} />
                            {p.name}
                          </span>
                          <span className={cn("font-display", ovrColor(p.ovr).split(" ")[0])}>{p.ovr}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl glass p-4">
                    <p className="font-display text-sm tracking-wider text-lime mb-3">2. SELECIONE QUEM ENTRA</p>
                    {!outPlayer ? (
                      <p className="text-xs text-mist py-10 text-center">Selecione primeiro o jogador que deseja liberar.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                        {freeAgentsFiltered.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => setMarketIn(p.id)}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition border text-left",
                              marketIn === p.id
                                ? "border-lime bg-lime/15 text-white"
                                : "border-line bg-pane text-white/80 hover:border-white/30"
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <PosTag pos={p.pos} />
                              {p.name} ({p.age} anos)
                            </span>
                            <span className={cn("font-display", ovrColor(p.ovr).split(" ")[0])}>{p.ovr}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Sub-aba 2: Trocas entre Técnicos */}
            {marketTab === "p2p" && (
              <div className="space-y-6">
                {/* Propostas Recebidas */}
                <div className="rounded-2xl glass p-5 space-y-4">
                  <h4 className="font-display text-sm tracking-wider text-white flex items-center gap-2">
                    📬 PROPOSTAS RECEBIDAS
                  </h4>

                  {(() => {
                    const received = (s.trades ?? []).filter((t) => t.toSeatId === mySeat.id && t.status === "pending");
                    if (received.length === 0) {
                      return <p className="text-xs text-mist py-4">Nenhuma proposta de troca pendente recebida.</p>;
                    }
                    return (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {received.map((t) => {
                          const fromSeat = state.seats.find((st) => st.id === t.fromSeatId);
                          const fromClub = fromSeat?.clubId ? CLUB_MAP[fromSeat.clubId] : null;
                          const pOffered = getPlayer(state, t.fromPlayerId);
                          const pWanted = getPlayer(state, t.toPlayerId);

                          return (
                            <div key={t.id} className="rounded-xl border border-lime/40 bg-lime/5 p-4 space-y-3">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-white flex items-center gap-2">
                                  {fromClub && <ClubShield club={fromClub} size={18} />}
                                  {fromSeat?.name} ({fromClub?.short})
                                </span>
                                <span className="text-[10px] text-mist">Proposta recebida</span>
                              </div>

                              <div className="text-xs space-y-1 bg-ink/60 p-2.5 rounded-lg border border-line">
                                <p className="text-lime">
                                  <strong>Oferece:</strong> {pOffered?.name} (OVR {pOffered?.ovr} · {pOffered?.pos})
                                </p>
                                <p className="text-zinc-300">
                                  <strong>Pede:</strong> {pWanted?.name} (OVR {pWanted?.ovr} · {pWanted?.pos})
                                </p>
                              </div>

                              <div className="flex gap-2">
                                <button
                                  disabled={busy}
                                  onClick={() => act("respondTrade", { tradeId: t.id, accept: true })}
                                  className="flex-1 rounded-lg bg-lime py-1.5 font-display text-xs text-ink tracking-wider transition hover:brightness-110"
                                >
                                  ACEITAR
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => act("respondTrade", { tradeId: t.id, accept: false })}
                                  className="flex-1 rounded-lg border border-line bg-pane py-1.5 font-display text-xs text-red-400 tracking-wider hover:bg-red-500/10 transition"
                                >
                                  RECUSAR
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* Propor Nova Troca */}
                <div className="rounded-2xl glass p-5 space-y-4">
                  <h4 className="font-display text-sm tracking-wider text-white">💼 PROPOR NOVA TROCA</h4>

                  {otherHumanSeats.length === 0 ? (
                    <p className="text-xs text-mist py-4">Não há outros técnicos humanos nesta sala para negociar.</p>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="block mb-1 text-xs font-bold text-mist">1. SELECIONE O CLUBE ALVO</label>
                        <select
                          value={tradeTargetSeat}
                          onChange={(e) => {
                            setTradeTargetSeat(e.target.value);
                            setTradeTargetPlayer("");
                          }}
                          className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-xs text-white"
                        >
                          <option value="">Selecione o técnico adversário...</option>
                          {otherHumanSeats.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name} ({st.clubId ? CLUB_MAP[st.clubId]?.name : ""})
                            </option>
                          ))}
                        </select>
                      </div>

                      {tradeTargetSeat && (
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <label className="block mb-1 text-xs font-bold text-mist">
                              2. JOGADOR QUE VOCÊ QUER DO ADVERSÁRIO
                            </label>
                            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                              {targetSquad.map((p) => (
                                <button
                                  key={p.id}
                                  onClick={() => setTradeTargetPlayer(p.id)}
                                  className={cn(
                                    "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition border text-left",
                                    tradeTargetPlayer === p.id
                                      ? "border-lime bg-lime/15 text-white"
                                      : "border-line bg-pane text-white/80 hover:border-white/30"
                                  )}
                                >
                                  <span className="flex items-center gap-2">
                                    <PosTag pos={p.pos} />
                                    {p.name}
                                  </span>
                                  <span className={cn("font-display", ovrColor(p.ovr).split(" ")[0])}>{p.ovr}</span>
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="block mb-1 text-xs font-bold text-mist">
                              3. SEU JOGADOR QUE VOCÊ OFERECE EM TROCA
                            </label>
                            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                              {squadPlayers.map((p) => (
                                <button
                                  key={p.id}
                                  onClick={() => setTradeMyPlayer(p.id)}
                                  className={cn(
                                    "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition border text-left",
                                    tradeMyPlayer === p.id
                                      ? "border-red-400 bg-red-400/15 text-white"
                                      : "border-line bg-pane text-white/80 hover:border-white/30"
                                  )}
                                >
                                  <span className="flex items-center gap-2">
                                    <PosTag pos={p.pos} />
                                    {p.name}
                                  </span>
                                  <span className={cn("font-display", ovrColor(p.ovr).split(" ")[0])}>{p.ovr}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      <button
                        disabled={busy || !tradeTargetSeat || !tradeTargetPlayer || !tradeMyPlayer}
                        onClick={() => {
                          act("proposeTrade", {
                            toSeatId: tradeTargetSeat,
                            toPlayerId: tradeTargetPlayer,
                            fromPlayerId: tradeMyPlayer,
                          }).then((ok) => {
                            if (ok) {
                              setTradeTargetPlayer("");
                              setTradeMyPlayer("");
                            }
                          });
                        }}
                        className="rounded-xl bg-lime px-6 py-2.5 font-display text-sm text-ink tracking-wider transition hover:brightness-110 disabled:opacity-40"
                      >
                        ENVIAR PROPOSTA DE TRANSFERÊNCIA
                      </button>
                    </div>
                  )}
                </div>

                {/* Minhas Propostas Enviadas */}
                <div className="rounded-2xl glass p-5 space-y-4">
                  <h4 className="font-display text-sm tracking-wider text-white">📤 MINHAS PROPOSTAS ENVIADAS</h4>
                  {(() => {
                    const sent = (s.trades ?? []).filter((t) => t.fromSeatId === mySeat.id);
                    if (sent.length === 0) {
                      return <p className="text-xs text-mist py-2">Você ainda não enviou propostas nesta temporada.</p>;
                    }
                    return (
                      <div className="space-y-2">
                        {sent.map((t) => {
                          const toSeat = state.seats.find((st) => st.id === t.toSeatId);
                          const toClub = toSeat?.clubId ? CLUB_MAP[toSeat.clubId] : null;
                          const pOffered = getPlayer(state, t.fromPlayerId);
                          const pWanted = getPlayer(state, t.toPlayerId);

                          return (
                            <div
                              key={t.id}
                              className="flex items-center justify-between rounded-xl border border-line bg-pane p-3 text-xs"
                            >
                              <div>
                                <span className="font-bold text-white">Para: {toSeat?.name} ({toClub?.short})</span>
                                <p className="text-mist text-[11px] mt-0.5">
                                  Oferecido: {pOffered?.name} ⇄ Pedido: {pWanted?.name}
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span
                                  className={cn(
                                    "font-mono text-[10px] uppercase font-bold px-2 py-0.5 rounded",
                                    t.status === "accepted"
                                      ? "bg-lime/20 text-lime"
                                      : t.status === "rejected"
                                      ? "bg-red-500/20 text-red-400"
                                      : t.status === "cancelled"
                                      ? "bg-zinc-500/20 text-zinc-400"
                                      : "bg-gold/20 text-gold"
                                  )}
                                >
                                  {t.status === "pending"
                                    ? "Pendente"
                                    : t.status === "accepted"
                                    ? "Aceita"
                                    : t.status === "rejected"
                                    ? "Recusada"
                                    : "Cancelada"}
                                </span>
                                {t.status === "pending" && (
                                  <button
                                    disabled={busy}
                                    onClick={() => act("cancelTrade", { tradeId: t.id })}
                                    className="text-red-400 hover:underline text-[11px]"
                                  >
                                    Cancelar
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ARTILHARIA E ESTATÍSTICAS */}
        {tab === "artilharia" && (
          <div className="animate-pop grid gap-4 md:grid-cols-2">
            {/* Artilheiros */}
            <div className="overflow-hidden rounded-2xl glass">
              <div className="border-b border-line bg-white/5 p-3 font-display text-sm text-lime">
                TOP ARTILHEIROS (SÉRIE {selectedDiv})
              </div>
              {scorers.length === 0 ? (
                <p className="py-12 text-center text-xs text-mist">Nenhum gol marcado ainda.</p>
              ) : (
                scorers.map((s, i) => (
                  <div key={s.player.id} className="flex items-center gap-3 border-b border-line px-4 py-2.5 text-xs">
                    <span className="w-5 font-display text-white/50">{i + 1}</span>
                    <ClubShield club={CLUB_MAP[s.clubId]} size={22} />
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-semibold text-white">{s.player.name}</p>
                      <p className="text-[10px] text-mist">{CLUB_MAP[s.clubId]?.name}</p>
                    </div>
                    <span className="font-display text-lg text-lime">{s.value}</span>
                    <span className="text-[10px] text-mist font-bold">GOLS</span>
                  </div>
                ))
              )}
            </div>

            {/* Garçons (Assistências) */}
            <div className="overflow-hidden rounded-2xl glass">
              <div className="border-b border-line bg-white/5 p-3 font-display text-sm text-sky-300">
                LÍDERES EM ASSISTÊNCIAS (SÉRIE {selectedDiv})
              </div>
              {assists.length === 0 ? (
                <p className="py-12 text-center text-xs text-mist">Nenhuma assistência computada ainda.</p>
              ) : (
                assists.map((s, i) => (
                  <div key={s.player.id} className="flex items-center gap-3 border-b border-line px-4 py-2.5 text-xs">
                    <span className="w-5 font-display text-white/50">{i + 1}</span>
                    <ClubShield club={CLUB_MAP[s.clubId]} size={22} />
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-semibold text-white">{s.player.name}</p>
                      <p className="text-[10px] text-mist">{CLUB_MAP[s.clubId]?.name}</p>
                    </div>
                    <span className="font-display text-lg text-sky-300">{s.value}</span>
                    <span className="text-[10px] text-mist font-bold">ASSIST</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL DE PARTIDA AO VIVO / LANCES */}
      {selectedMatch && (
        <LiveMatchModal
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
        />
      )}
    </div>
  );
}

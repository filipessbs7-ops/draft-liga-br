"use client";

import { currentSeatId, getPlayer, squadStrength } from "@/lib/game/engine";
import { CLUB_MAP } from "@/lib/game/teams";
import type { GameState, Player, Seat } from "@/lib/game/types";
import { PHASES, POS_LABEL } from "@/lib/game/types";
import { Bot, Check, Clock, Dices, Gavel, RefreshCw, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { cn, ClubShield, DivBadge, OvrBadge, PosTag, Spinner, TypingDots, ovrColor } from "./bits";

interface Props {
  state: GameState;
  mySeat: Seat;
  busy: boolean;
  act: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

function SquadList({
  state,
  clubId,
  title,
  accent = "lime",
}: {
  state: GameState;
  clubId: string;
  title: string;
  accent?: "lime" | "gold" | "sky";
}) {
  const ids = state.squads[clubId] ?? [];
  const players = ids.map((id) => getPlayer(state, id)).filter((p): p is Player => !!p);
  const byPos = (pos: string) => players.filter((p) => p.pos === pos).sort((a, b) => b.ovr - a.ovr);

  return (
    <div className="rounded-2xl glass p-4">
      <div className="mb-3 flex items-center justify-between">
        <p
          className={cn(
            "font-display text-sm tracking-wider",
            accent === "lime" ? "text-lime" : accent === "gold" ? "text-gold" : "text-sky-300"
          )}
        >
          {title}
        </p>
        <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-bold text-mist">
          {players.length}/23
        </span>
      </div>
      <div className="space-y-2">
        {PHASES.map(({ pos, need }) => {
          const list = byPos(pos);
          return (
            <div key={pos}>
              <div className="mb-1 flex items-center gap-2">
                <PosTag pos={pos} />
                <span className="text-[10px] text-mist">
                  {list.length}/{need}
                </span>
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/5">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      accent === "lime" ? "bg-lime" : accent === "gold" ? "bg-gold" : "bg-sky-400"
                    )}
                    style={{ width: `${Math.min(100, (list.length / need) * 100)}%` }}
                  />
                </div>
              </div>
              {list.map((p) => (
                <div
                  key={p.id}
                  className="ml-1 flex items-center justify-between border-l border-line py-0.5 pl-2 text-xs"
                >
                  <span className="truncate text-white/85">{p.name}</span>
                  <span className={cn("font-display text-[11px]", ovrColor(p.ovr).split(" ")[0])}>
                    {p.ovr}
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PoolCard({
  player,
  idx,
  canPick,
  busy,
  onPick,
}: {
  player: Player;
  idx: number;
  canPick: boolean;
  busy: boolean;
  onPick: (id: string) => void;
}) {
  const club = CLUB_MAP[player.from];
  return (
    <button
      disabled={!canPick || busy}
      onClick={() => onPick(player.id)}
      className={cn(
        "group relative flex animate-pop flex-col rounded-2xl border p-3 text-left transition-all",
        canPick
          ? "glass cursor-pointer hover:-translate-y-1.5 hover:border-lime/60 hover:shadow-[0_14px_34px_-14px_rgba(182,243,74,.5)]"
          : "border-line bg-pane/60"
      )}
      style={{ animationDelay: `${idx * 40}ms` }}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <PosTag pos={player.pos} />
        <OvrBadge ovr={player.ovr} big />
      </div>
      <p className="min-h-10 font-display text-base leading-tight tracking-wide text-white">
        {player.name}
      </p>
      <div className="mt-2 flex items-center justify-between text-[10px] text-mist">
        <div className="flex items-center gap-1.5 min-w-0">
          {club && <ClubShield club={club} size={16} />}
          <span className="tracking-wider truncate">{club?.short ?? ""}</span>
        </div>
        {club && <DivBadge div={club.division} />}
      </div>

      {/* ATRIBUTOS DETALHADOS (FIN, PAS, DRI, DEF, PHY) */}
      <div className="mt-2 grid grid-cols-5 gap-1 border-t border-line/60 pt-2 text-center text-[9px] font-bold">
        <div>
          <span className="text-white/40 block">FIN</span>
          <span className="text-white">{player.attrs.fin}</span>
        </div>
        <div>
          <span className="text-white/40 block">PAS</span>
          <span className="text-white">{player.attrs.pas}</span>
        </div>
        <div>
          <span className="text-white/40 block">DRI</span>
          <span className="text-white">{player.attrs.dri}</span>
        </div>
        <div>
          <span className="text-white/40 block">DEF</span>
          <span className="text-white">{player.attrs.def}</span>
        </div>
        <div>
          <span className="text-white/40 block">PHY</span>
          <span className="text-white">{player.attrs.phy}</span>
        </div>
      </div>

      {canPick && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-lime/0 opacity-0 transition-all group-hover:bg-lime/10 group-hover:opacity-100">
          <span className="flex items-center gap-1.5 rounded-full bg-lime px-3 py-1.5 text-[10px] font-bold tracking-widest text-ink shadow-xl">
            <Gavel size={11} /> ESCOLHER
          </span>
        </span>
      )}
    </button>
  );
}

export default function DraftRoom({ state, mySeat, busy, act }: Props) {
  const d = state.draft!;
  const phase = PHASES[d.phaseIdx];
  const activeSeatId = currentSeatId(state);
  const myTurn = activeSeatId === mySeat.id;
  const currentSeat = state.seats.find((s) => s.id === activeSeatId);

  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!d.deadline) {
      setTimeLeft(null);
      return;
    }
    const update = () => {
      const left = Math.max(0, Math.ceil((d.deadline! - Date.now()) / 1000));
      setTimeLeft(left);
    };
    update();
    const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  }, [d.deadline]);

  const poolPlayers = d.pool
    .map((id) => getPlayer(state, id))
    .filter((p): p is Player => !!p);

  const myTeamId = mySeat.clubId ?? "";
  const mySquad = (state.squads[myTeamId] ?? [])
    .map((id) => getPlayer(state, id))
    .filter((p): p is Player => !!p);
  const myStrength = squadStrength(mySquad).toFixed(1);

  const log = [...d.log].slice(-10).reverse();

  return (
    <div className="relative min-h-screen bg-ink pb-16">
      <div className="absolute inset-0 stripe-bg" />

      {/* HEADER */}
      <div className="sticky top-0 z-20 border-b border-line bg-ink/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <span className="font-display text-sm tracking-widest text-white/60">
            DRAFT · SALA {state.code}
          </span>
          <div className="flex flex-1 flex-wrap items-center gap-1.5">
            {PHASES.map((p, i) => {
              const done = i < d.phaseIdx;
              const current = i === d.phaseIdx;
              return (
                <span
                  key={p.pos}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold tracking-widest transition-all",
                    current
                      ? "border-lime bg-lime/15 text-lime"
                      : done
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-line text-white/30"
                  )}
                >
                  {done && <Check size={10} />}
                  {p.label.toUpperCase()} ({p.need})
                </span>
              );
            })}
          </div>
          <span className="hidden items-center gap-2 text-[10px] font-bold tracking-widest text-mist sm:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-lime" /> AO VIVO
          </span>
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pt-6">
        {/* TURNO ATUAL E TEMPO */}
        <div
          className={cn(
            "mb-6 flex animate-pop items-center justify-between gap-4 rounded-2xl border px-5 py-4",
            myTurn
              ? "animate-glowpulse border-lime bg-lime/10"
              : "border-gold/40 bg-gold/5"
          )}
        >
          <div>
            <p className="text-[10px] font-bold tracking-[0.3em] text-mist">
              FASE: {phase.label.toUpperCase()} · ESCOLHA {d.pickIdx + 1} DE {d.sequence.length}
            </p>
            <p
              className={cn(
                "font-display text-2xl tracking-wide sm:text-3xl",
                myTurn ? "text-lime" : "text-gold"
              )}
            >
              {myTurn ? (
                "SUA VEZ DE ESCOLHER!"
              ) : (
                <span className="flex items-center gap-3">
                  {currentSeat?.isCpu && <Bot size={22} />} VEZ DE {currentSeat?.name.toUpperCase()}
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-6">
            {timeLeft !== null && (
              <div className="flex items-center gap-2 rounded-xl border border-line bg-pane px-3 py-2 text-white">
                <Clock size={16} className={cn(timeLeft <= 10 ? "text-red-400 animate-pulse" : "text-mist")} />
                <span className={cn("font-display text-lg", timeLeft <= 10 ? "text-red-400" : "text-white")}>
                  {timeLeft}s
                </span>
              </div>
            )}

            <div className="hidden flex-col items-end gap-1.5 text-right sm:flex">
              <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-mist">
                <RefreshCw size={11} /> NOVO LOTE EM
              </p>
              <div className="flex gap-1.5">
                {Array.from({ length: state.settings.picksPerLot }).map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-2.5 w-2.5 rounded-full transition-all",
                      i < state.settings.picksPerLot - d.sinceRefresh ? "bg-lime" : "bg-white/15"
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* POOL DE ESCOLHA */}
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dices size={15} className="text-lime" />
            <p className="text-xs font-bold tracking-[0.25em] text-mist">
              JOGADORES DISPONÍVEIS — {POS_LABEL[phase.pos]} (LOTE #{d.lot})
            </p>
          </div>
          <span className="text-xs text-mist">Restam {d.remaining[phase.pos].length} {phase.label}</span>
        </div>

        {poolPlayers.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-mist">
            <TypingDots />
          </div>
        ) : (
          <div className="relative grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {poolPlayers.map((p, i) => (
              <PoolCard
                key={p.id}
                player={p}
                idx={i}
                canPick={myTurn}
                busy={busy}
                onPick={(id) => act("pick", { playerId: id })}
              />
            ))}
            {!myTurn && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-ink/45 backdrop-blur-[1.5px]">
                <div className="flex items-center gap-3 rounded-full border border-gold/40 bg-ink/80 px-5 py-2.5 text-gold">
                  {busy ? <Spinner /> : <TypingDots />}
                  <span className="text-xs font-bold tracking-widest">
                    {currentSeat?.isCpu ? "CPU ANALISANDO O LOTE..." : `AGUARDANDO ${currentSeat?.name.toUpperCase()}`}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VISUALIZAÇÃO DE ELENCOS E HISTÓRICO DE ESCOLHAS */}
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {/* SEU ELENCO */}
          <div>
            <div className="mb-2 flex items-center gap-3 rounded-xl border border-lime/40 bg-lime/5 px-3 py-2">
              {myTeamId && <ClubShield club={CLUB_MAP[myTeamId]} size={30} />}
              <div className="flex-1">
                <p className="text-[9px] font-bold tracking-widest text-lime">SEU ELENCO</p>
                <p className="font-display text-sm text-white">
                  {CLUB_MAP[myTeamId]?.name ?? ""}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-bold tracking-widest text-mist">FORÇA</p>
                <p className="font-display text-xl text-lime">{myStrength}</p>
              </div>
            </div>
            <SquadList state={state} clubId={myTeamId} title="MEU TIME" accent="lime" />
          </div>

          {/* DEMAIS TÉCNICOS */}
          <div className="space-y-4">
            {state.seats
              .filter((s) => s.id !== mySeat.id && s.clubId)
              .map((s) => {
                const sClubId = s.clubId!;
                const club = CLUB_MAP[sClubId];
                return (
                  <div key={s.id}>
                    <div className="mb-2 flex items-center gap-3 rounded-xl border border-gold/30 bg-gold/5 px-3 py-2">
                      <ClubShield club={club} size={28} />
                      <div className="flex-1 min-w-0">
                        <p className="text-[9px] font-bold tracking-widest text-gold truncate">
                          {s.name.toUpperCase()}
                        </p>
                        <p className="font-display text-xs text-white truncate">{club.name}</p>
                      </div>
                    </div>
                    <SquadList state={state} clubId={sClubId} title={s.name} accent="gold" />
                  </div>
                );
              })}
          </div>

          {/* HISTÓRICO RECENTE */}
          <div className="rounded-2xl glass p-4">
            <p className="mb-3 font-display text-sm tracking-wider text-white">ÚLTIMAS ESCOLHAS</p>
            {log.length === 0 && (
              <p className="text-xs text-mist">O draft acabou de começar.</p>
            )}
            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {log.map((e) => {
                const p = getPlayer(state, e.playerId);
                const who = state.seats.find((s) => s.id === e.seatId);
                const mine = e.seatId === mySeat.id;
                if (!p) return null;
                return (
                  <div
                    key={e.n}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2",
                      mine ? "border-lime/30 bg-lime/5" : "border-gold/25 bg-gold/5"
                    )}
                  >
                    <span className="font-display text-xs text-white/30">#{e.n}</span>
                    <PosTag pos={p.pos} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">{p.name}</p>
                      <p className="text-[10px] text-mist truncate">
                        {who?.name ?? ""} · {CLUB_MAP[p.from]?.short} {e.auto && "(Auto)"}
                      </p>
                    </div>
                    <span className={cn("font-display text-sm", ovrColor(p.ovr).split(" ")[0])}>
                      {p.ovr}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

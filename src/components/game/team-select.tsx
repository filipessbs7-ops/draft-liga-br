"use client";

import { CLUBS } from "@/lib/game/teams";
import type { Division, GameState, Seat } from "@/lib/game/types";
import { Flag, Lock, Shield } from "lucide-react";
import { useState } from "react";
import { cn, ClubShield, DivBadge, Spinner } from "./bits";

interface Props {
  state: GameState;
  mySeat: Seat;
  isHost: boolean;
  busy: boolean;
  act: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

export default function TeamSelect({ state, mySeat, isHost, busy, act }: Props) {
  const [filterDiv, setFilterDiv] = useState<Division | "ALL">("ALL");

  const myTeam = mySeat.clubId;
  const takenMap = new Map<string, Seat>();
  state.seats.forEach((s) => {
    if (s.clubId) takenMap.set(s.clubId, s);
  });

  const allHumansReady = state.seats.filter((s) => !s.isCpu).every((s) => s.clubId);

  const filteredClubs = CLUBS.filter((c) => {
    if (filterDiv === "ALL") return true;
    return state.divisions[c.id] === filterDiv;
  });

  return (
    <div className="relative min-h-screen bg-ink px-4 py-10 sm:px-8">
      <div className="absolute inset-0 stripe-bg" />
      <div className="relative mx-auto max-w-6xl">
        <header className="mb-6 flex flex-col items-center gap-2 text-center">
          <p className="text-[11px] font-bold tracking-[0.3em] text-mist">
            SALA {state.code} · ESCOLHA DE CLUBES
          </p>
          <h2 className="font-display text-4xl tracking-wide text-white sm:text-5xl">
            ESCOLHA SEU <span className="text-lime">CLUBE</span>
          </h2>
          <p className="max-w-xl text-sm text-mist">
            Escolha um clube da Série A ou da Série B. Os jogadores serão sorteados no draft e os demais clubes preenchidos automaticamente.
          </p>

          {/* FILTRO DE DIVISÃO */}
          <div className="mt-4 flex gap-2 rounded-2xl bg-pane p-1 border border-line">
            {(["ALL", "A", "B"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setFilterDiv(d)}
                className={cn(
                  "rounded-xl px-5 py-2 text-xs font-bold tracking-wider transition",
                  filterDiv === d ? "bg-lime text-ink shadow" : "text-mist hover:text-white"
                )}
              >
                {d === "ALL" ? "TODOS (40)" : `SÉRIE ${d}`}
              </button>
            ))}
          </div>
        </header>

        {/* GRADE DE CLUBES */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredClubs.map((club) => {
            const occupant = takenMap.get(club.id);
            const isMine = myTeam === club.id;
            const isOccupiedByOther = occupant && !isMine;
            const currentDiv = state.divisions[club.id] ?? club.division;

            return (
              <button
                key={club.id}
                disabled={busy || !!isOccupiedByOther}
                onClick={() => !isOccupiedByOther && act("selectTeam", { clubId: club.id })}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border p-4 text-left transition-all",
                  isMine
                    ? "border-lime bg-lime/10 shadow-[0_0_30px_-8px_rgba(182,243,74,.5)]"
                    : isOccupiedByOther
                    ? "border-gold/60 bg-gold/5 opacity-80"
                    : "glass hover:-translate-y-1 hover:border-white/25"
                )}
              >
                <div className="flex items-center gap-3">
                  <ClubShield club={club} size={46} />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base tracking-wide text-white">
                      {club.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <DivBadge div={currentDiv} />
                      <span className="text-[10px] font-semibold text-mist truncate">
                        {club.short}
                      </span>
                    </div>
                  </div>
                </div>

                {isMine && (
                  <span className="absolute right-3 top-3 rounded-full bg-lime px-2 py-0.5 text-[9px] font-bold tracking-widest text-ink">
                    SEU CLUBE
                  </span>
                )}

                {isOccupiedByOther && occupant && (
                  <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[9px] font-bold tracking-widest text-ink">
                    <Lock size={9} /> {occupant.name.slice(0, 10).toUpperCase()}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* BARRA INFERIOR DE CONFIRMAÇÃO */}
        <div className="sticky bottom-4 mt-10">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 rounded-2xl glass p-4 backdrop-blur-md sm:flex-row sm:justify-between border border-line">
            <div className="flex flex-wrap items-center gap-3 text-xs text-mist">
              <span className="font-bold flex items-center gap-1.5 text-white">
                <Shield size={16} className="text-lime" /> Participantes:
              </span>
              {state.seats.map((s) => (
                <span
                  key={s.id}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1.5",
                    s.clubId ? "bg-white/10 text-white" : "bg-red-500/10 text-red-300"
                  )}
                >
                  <span className={cn("h-2 w-2 rounded-full", s.clubId ? "bg-lime" : "bg-red-400")} />
                  {s.name}: {s.clubId ? CLUBS.find((c) => c.id === s.clubId)?.short : "Aguardando..."}
                </span>
              ))}
            </div>

            {isHost ? (
              <button
                disabled={!allHumansReady || busy}
                onClick={() => act("startDraft")}
                className="flex shrink-0 items-center gap-2 rounded-xl bg-lime px-8 py-3.5 font-display text-lg tracking-wider text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy ? <Spinner /> : (
                  <>
                    <Flag size={17} strokeWidth={2.5} /> INICIAR O DRAFT
                  </>
                )}
              </button>
            ) : (
              <span className="text-xs font-bold tracking-widest text-mist">
                {allHumansReady ? "AGUARDANDO O DONO INICIAR O DRAFT" : "ESCOLHA SEU CLUBE"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

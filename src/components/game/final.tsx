"use client";

import { computeTable, leaders } from "@/lib/game/engine";
import { CLUB_MAP } from "@/lib/game/teams";
import type { Division, GameState, Seat } from "@/lib/game/types";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  Crosshair,
  Crown,
  Home,
  ListOrdered,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useMemo, useState } from "react";
import { cn, ClubShield, DivBadge, LastFive, Spinner } from "./bits";

interface Props {
  state: GameState;
  mySeat: Seat;
  isHost: boolean;
  busy: boolean;
  act: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
  onLeave: () => void;
}

const CONFETTI_COLORS = ["#b6f34a", "#ffd23f", "#4ade80", "#fef08a", "#ffffff"];

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 4,
        dur: 3.5 + Math.random() * 3.5,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        w: 5 + Math.random() * 7,
        h: 8 + Math.random() * 10,
      })),
    []
  );
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 animate-fall rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.w,
            height: p.h,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
          }}
        />
      ))}
    </div>
  );
}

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

type FinalTab = "resumo" | "tabelas" | "artilharia" | "copa";

export default function Final({ state, mySeat, isHost, busy, act, onLeave }: Props) {
  const [tab, setTab] = useState<FinalTab>("resumo");
  const [tableDiv, setTableDiv] = useState<Division>("A");
  const [statsDiv, setStatsDiv] = useState<Division>("A");

  const lastSummary = state.history[state.history.length - 1];
  const champA = CLUB_MAP[lastSummary?.championA ?? ""];
  const champB = CLUB_MAP[lastSummary?.championB ?? ""];
  const champCup = CLUB_MAP[lastSummary?.championCup ?? ""];

  const myTeamId = mySeat.clubId;
  const iWon = champA?.id === myTeamId;

  const tableA = computeTable(state, "A");
  const tableB = computeTable(state, "B");
  const currentTable = tableDiv === "A" ? tableA : tableB;

  const scorers = leaders(state, statsDiv, "goals", 15);
  const assists = leaders(state, statsDiv, "assists", 15);

  const tabs = [
    { id: "resumo" as const, label: "RESUMO & CAMPEÕES", icon: Sparkles },
    { id: "tabelas" as const, label: "TABELAS FINAIS", icon: ListOrdered },
    { id: "artilharia" as const, label: "ARTILHARIA & ESTATÍSTICAS", icon: Crosshair },
    { id: "copa" as const, label: "COPA DO BRASIL", icon: Trophy },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink px-4 py-12">
      <Confetti />
      <div className="absolute inset-0 stripe-bg" />

      <div className="relative mx-auto max-w-5xl text-center">
        <p className="text-[11px] font-bold tracking-[0.35em] text-mist">
          FIM DA TEMPORADA {lastSummary?.year ?? 2026} (ANO {lastSummary?.number ?? 1}) · SALA {state.code}
        </p>

        {/* NAVEGAÇÃO DE ABAS NO FIM DE TEMPORADA */}
        <div className="mt-8 flex justify-center gap-2 overflow-x-auto pb-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-4 py-2.5 font-display text-xs tracking-wider transition whitespace-nowrap border",
                  active
                    ? "border-lime bg-lime text-ink shadow-lg shadow-lime/20"
                    : "border-line bg-pane text-mist hover:text-white hover:border-white/20"
                )}
              >
                <Icon size={14} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* ===================== ABA 1: RESUMO ===================== */}
        {tab === "resumo" && (
          <div className="mt-8 animate-pop space-y-8">
            {/* CAMPEÃO SÉRIE A */}
            <div className="rounded-3xl glass p-8 border border-gold/30">
              <Trophy size={48} className="mx-auto text-gold" strokeWidth={1.6} />
              {champA && (
                <div className="mt-4 flex justify-center animate-floaty">
                  <ClubShield club={champA} size={110} />
                </div>
              )}
              <h1 className="mt-5 font-display text-4xl sm:text-6xl tracking-wide text-white">
                <span className="shine">{champA?.name.toUpperCase()}</span>
              </h1>
              <p className="mt-2 font-display text-lg sm:text-xl tracking-[0.2em] text-lime">
                CAMPEÃO DO BRASILEIRÃO SÉRIE A
              </p>

              <p className="mt-3 flex items-center justify-center gap-2 text-sm text-mist">
                <Crown size={15} className="text-gold" />
                {iWon
                  ? "Parabéns! Você levantou a taça da Série A nesta temporada!"
                  : "Temporada encerrada com disputas eletrizantes no topo e na degola."}
              </p>
            </div>

            {/* DEMAIS CAMPEÕES (COPA DO BRASIL E SÉRIE B) */}
            <div className="grid gap-4 sm:grid-cols-2 text-left">
              {/* Campeão da Copa do Brasil */}
              {champCup && (
                <div className="rounded-2xl glass p-5 border-l-4 border-gold">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-display text-xs tracking-wider text-gold flex items-center gap-2">
                      <Trophy size={16} /> CAMPEÃO DA COPA DO BRASIL
                    </p>
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <ClubShield club={champCup} size={40} />
                    <div>
                      <p className="font-display text-lg text-white">{champCup.name}</p>
                      <p className="text-[11px] text-mist">{champCup.city}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Campeão da Série B */}
              {champB && (
                <div className="rounded-2xl glass p-5 border-l-4 border-sky-400">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-display text-xs tracking-wider text-sky-400 flex items-center gap-2">
                      <Crown size={16} /> CAMPEÃO DA SÉRIE B
                    </p>
                    <DivBadge div="B" />
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <ClubShield club={champB} size={40} />
                    <div>
                      <p className="font-display text-lg text-white">{champB.name}</p>
                      <p className="text-[11px] text-mist">Promovido com o título da 2ª divisão</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ACESSO E REBAIXAMENTO */}
            <div className="grid gap-6 sm:grid-cols-2 text-left">
              {/* QUEM SUBIU */}
              <div className="rounded-2xl glass p-5 border-l-4 border-lime">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-display text-sm tracking-wider text-lime flex items-center gap-2">
                    <ArrowUpCircle size={18} /> PROMOVIDOS À SÉRIE A (G4)
                  </p>
                  <DivBadge div="A" />
                </div>
                <div className="space-y-2">
                  {lastSummary?.promoted.map((clubId, i) => {
                    const c = CLUB_MAP[clubId];
                    return (
                      <div key={clubId} className="flex items-center gap-3 rounded-xl bg-white/5 p-2 text-xs">
                        <span className="font-display text-lime">{i + 1}º</span>
                        {c && <ClubShield club={c} size={24} />}
                        <span className="font-semibold text-white flex-1">{c?.name}</span>
                        <span className="text-[10px] text-mist uppercase font-bold">Subiu</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* QUEM CAIU */}
              <div className="rounded-2xl glass p-5 border-l-4 border-red-500">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-display text-sm tracking-wider text-red-400 flex items-center gap-2">
                    <ArrowDownCircle size={18} /> REBAIXADOS À SÉRIE B (Z4)
                  </p>
                  <DivBadge div="B" />
                </div>
                <div className="space-y-2">
                  {lastSummary?.relegated.map((clubId, i) => {
                    const c = CLUB_MAP[clubId];
                    return (
                      <div key={clubId} className="flex items-center gap-3 rounded-xl bg-white/5 p-2 text-xs">
                        <span className="font-display text-red-400">{i + 17}º</span>
                        {c && <ClubShield club={c} size={24} />}
                        <span className="font-semibold text-white flex-1">{c?.name}</span>
                        <span className="text-[10px] text-mist uppercase font-bold">Rebaixado</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* DESEMPENHO DOS TÉCNICOS */}
            <div className="rounded-2xl glass p-5 text-left">
              <p className="font-display text-sm tracking-wider text-white mb-3">DESEMPENHO DOS TÉCNICOS HUMANOS</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {lastSummary?.humans.map((h) => {
                  const c = CLUB_MAP[h.clubId];
                  return (
                    <div key={h.seatId} className="flex items-center justify-between rounded-xl bg-pane p-3 text-xs border border-line">
                      <div className="flex items-center gap-2.5">
                        {c && <ClubShield club={c} size={26} />}
                        <div>
                          <p className="font-bold text-white">{h.name}</p>
                          <p className="text-[10px] text-mist">{c?.name} (Série {h.division})</p>
                        </div>
                      </div>
                      <span className="font-display text-base text-lime">{h.pos}º lugar</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ===================== ABA 2: TABELAS FINAIS ===================== */}
        {tab === "tabelas" && (
          <div className="mt-8 animate-pop space-y-4 text-left">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg text-white">CLASSIFICAÇÃO FINAL DA TEMPORADA</h3>
              <div className="flex gap-2">
                {(["A", "B"] as Division[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setTableDiv(d)}
                    className={cn(
                      "rounded-xl px-4 py-1.5 text-xs font-bold tracking-wider transition",
                      tableDiv === d
                        ? "bg-lime text-ink"
                        : "bg-pane border border-line text-mist hover:text-white"
                    )}
                  >
                    SÉRIE {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl glass border border-line">
              <div className="grid grid-cols-[38px_1fr_48px_36px_36px_36px_36px_38px_38px_38px_110px] border-b border-line bg-white/5 px-4 py-2.5 text-[10px] font-bold tracking-wider text-mist">
                <span>#</span>
                <span>CLUBE</span>
                <span className="text-center text-lime">PTS</span>
                <span className="text-center">J</span>
                <span className="text-center">V</span>
                <span className="text-center">E</span>
                <span className="text-center">D</span>
                <span className="text-center">GP</span>
                <span className="text-center">GC</span>
                <span className="text-center">SG</span>
                <span className="text-center">ÚLTIMOS 5</span>
              </div>

              {currentTable.map((row, idx) => {
                const c = CLUB_MAP[row.clubId];
                const isMine = row.clubId === myTeamId;
                return (
                  <div
                    key={row.clubId}
                    className={cn(
                      "grid grid-cols-[38px_1fr_48px_36px_36px_36px_36px_38px_38px_38px_110px] items-center border-b border-line/60 border-l-4 px-4 py-2.5 text-xs transition",
                      zoneClass(idx + 1, tableDiv),
                      isMine ? "bg-lime/10 font-bold" : "hover:bg-white/[0.02]"
                    )}
                  >
                    <span className="font-display text-sm text-mist">{idx + 1}</span>
                    <span className="flex items-center gap-2 min-w-0">
                      {c && <ClubShield club={c} size={22} />}
                      <span className={cn("truncate", isMine ? "text-lime" : "text-white")}>
                        {c?.name}
                      </span>
                      {isMine && (
                        <span className="rounded px-1.5 py-0.5 text-[8px] font-bold tracking-widest bg-lime text-ink">
                          VOCÊ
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

              <div className="flex flex-wrap gap-4 px-4 py-3 text-[10px] text-mist border-t border-line">
                {tableDiv === "A" ? (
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

        {/* ===================== ABA 3: ARTILHARIA & ESTATÍSTICAS ===================== */}
        {tab === "artilharia" && (
          <div className="mt-8 animate-pop space-y-4 text-left">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg text-white">DESTAQUES INDIVIDUAIS DA TEMPORADA</h3>
              <div className="flex gap-2">
                {(["A", "B"] as Division[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setStatsDiv(d)}
                    className={cn(
                      "rounded-xl px-4 py-1.5 text-xs font-bold tracking-wider transition",
                      statsDiv === d
                        ? "bg-lime text-ink"
                        : "bg-pane border border-line text-mist hover:text-white"
                    )}
                  >
                    SÉRIE {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Artilheiros */}
              <div className="overflow-hidden rounded-2xl glass">
                <div className="border-b border-line bg-white/5 p-3 font-display text-sm text-lime flex items-center gap-2">
                  <Crosshair size={16} /> TOP ARTILHEIROS (SÉRIE {statsDiv})
                </div>
                {scorers.length === 0 ? (
                  <p className="py-12 text-center text-xs text-mist">Nenhum gol computado.</p>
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

              {/* Assistências */}
              <div className="overflow-hidden rounded-2xl glass">
                <div className="border-b border-line bg-white/5 p-3 font-display text-sm text-sky-300 flex items-center gap-2">
                  <BarChart3 size={16} /> LÍDERES EM ASSISTÊNCIAS (SÉRIE {statsDiv})
                </div>
                {assists.length === 0 ? (
                  <p className="py-12 text-center text-xs text-mist">Nenhuma assistência computada.</p>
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
          </div>
        )}

        {/* ===================== ABA 4: COPA DO BRASIL ===================== */}
        {tab === "copa" && (
          <div className="mt-8 animate-pop space-y-6 text-left">
            <div className="rounded-2xl glass p-6 border border-gold/30 flex items-center justify-between">
              <div>
                <p className="font-display text-xs tracking-wider text-gold flex items-center gap-2">
                  <Trophy size={16} /> COPA DO BRASIL {lastSummary?.year ?? 2026}
                </p>
                <p className="font-display text-2xl text-white mt-1">
                  Campeão: <span className="text-gold">{champCup ? champCup.name : "Indefinido"}</span>
                </p>
              </div>
              {champCup && <ClubShield club={champCup} size={50} />}
            </div>

            {/* Fases finais da Copa */}
            <div className="space-y-4">
              {[
                { idx: 4, name: "GRANDE FINAL" },
                { idx: 3, name: "SEMIFINAIS" },
                { idx: 2, name: "QUARTAS DE FINAL" },
              ].map((phase) => {
                const matches = (state.season?.cup?.matches ?? []).filter((m) => m.roundIndex === phase.idx);
                if (matches.length === 0) return null;

                return (
                  <div key={phase.idx} className="space-y-2">
                    <p className="font-display text-xs tracking-wider text-lime border-b border-line pb-1">
                      {phase.name}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {matches.map((m) => {
                        const h = CLUB_MAP[m.home];
                        const a = CLUB_MAP[m.away];
                        return (
                          <div key={m.id} className="rounded-xl glass p-3 border border-line text-xs">
                            <div className="flex items-center justify-between">
                              <span className={cn(m.winner === m.home ? "font-bold text-lime" : "text-white")}>
                                {h?.name ?? m.home}
                              </span>
                              <span className="font-display text-sm text-white">{m.hs}</span>
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <span className={cn(m.winner === m.away ? "font-bold text-lime" : "text-white")}>
                                {a?.name ?? m.away}
                              </span>
                              <span className="font-display text-sm text-white">{m.as}</span>
                            </div>
                            {m.pensH !== undefined && m.pensH !== null && (
                              <p className="text-[10px] text-gold mt-1.5 font-mono">
                                Pênaltis: {m.pensH} x {m.pensA}
                              </p>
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

        {/* CONTROLES DA PRÓXIMA TEMPORADA (SEMPRE ACESSÍVEIS) */}
        <div className="mt-12 border-t border-line pt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          {isHost ? (
            <>
              <button
                disabled={busy}
                onClick={() => act("nextSeason")}
                className="flex items-center gap-2 rounded-xl bg-lime px-8 py-3.5 font-display text-base tracking-wider text-ink transition hover:brightness-110 disabled:opacity-40 shadow-lg shadow-lime/20"
              >
                {busy ? <Spinner /> : <Play size={17} />}
                AVANÇAR PARA A PRÓXIMA TEMPORADA ({lastSummary ? lastSummary.year + 1 : 2027})
              </button>

              <button
                disabled={busy}
                onClick={() => act("resetCareer")}
                className="flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-6 py-3.5 text-xs font-bold tracking-widest text-gold hover:bg-gold/20"
              >
                <RotateCcw size={14} /> REINICIAR MODO CARREIRA (NOVO DRAFT)
              </button>
            </>
          ) : (
            <p className="text-xs text-mist">Aguardando o dono da sala avançar para a próxima temporada.</p>
          )}

          <button
            onClick={onLeave}
            className="flex items-center gap-2 rounded-xl border border-line bg-pane px-6 py-3.5 text-sm font-bold tracking-widest text-mist transition hover:text-white"
          >
            <Home size={15} /> SAIR DA SALA
          </button>
        </div>
      </div>
    </div>
  );
}

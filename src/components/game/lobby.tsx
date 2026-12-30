"use client";

import type { GameState, Settings } from "@/lib/game/types";
import { Bot, Check, Copy, Play, Settings as SettingsIcon, Trash2, UserRound, Users } from "lucide-react";
import { useState } from "react";
import { cn, Spinner, TypingDots } from "./bits";

interface Props {
  state: GameState;
  isHost: boolean;
  mySeatId: string;
  busy: boolean;
  act: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

export default function Lobby({ state, isHost, mySeatId, busy, act }: Props) {
  const [copied, setCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(state.code);
    } catch {
      /* noop */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleUpdateSetting = (partial: Partial<Settings>) => {
    act("updateSettings", { settings: partial });
  };

  const canStart = state.seats.length >= 1;
  const isSolo = state.seats.length === 1;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-5 py-16">
      <div className="absolute inset-0 stripe-bg" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,rgba(182,243,74,.12),transparent_55%)]" />

      <div className="relative w-full max-w-2xl animate-pop">
        <p className="text-center text-[11px] font-bold tracking-[0.3em] text-mist">
          LOBBY DA PARTIDA
        </p>

        <button
          onClick={copy}
          className="group mx-auto mt-4 flex items-center gap-3 rounded-2xl border border-lime/40 bg-lime/10 px-8 py-4 transition hover:bg-lime/15"
        >
          <span className="font-display text-5xl tracking-[0.2em] text-lime">
            {state.code}
          </span>
          {copied ? (
            <Check size={22} className="text-lime" />
          ) : (
            <Copy size={20} className="text-mist transition group-hover:text-lime" />
          )}
        </button>
        <p className="mt-2 text-center text-xs text-mist">
          Compartilhe o código com seus amigos para entrarem na mesma sala
        </p>

        {/* LISTA DE JOGADORES NA SALA */}
        <div className="mt-8 space-y-3">
          <div className="flex items-center justify-between px-1 text-xs text-mist font-bold tracking-wider">
            <span>PARTICIPANTES ({state.seats.length}/{state.settings.maxPlayers})</span>
            {isHost && (
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="flex items-center gap-1.5 text-lime hover:underline"
              >
                <SettingsIcon size={14} /> Configurações da Sala
              </button>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {state.seats.map((seat) => {
              const isMe = seat.id === mySeatId;
              const isOwner = seat.id === state.hostId;
              return (
                <div
                  key={seat.id}
                  className={cn(
                    "flex items-center justify-between rounded-2xl border px-4 py-3 glass",
                    isMe ? "border-lime/50 bg-lime/5" : "border-white/10"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-xl shrink-0",
                        seat.isCpu ? "bg-pane2 text-gold" : "bg-lime text-ink"
                      )}
                    >
                      {seat.isCpu ? <Bot size={18} /> : <UserRound size={18} />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-base text-white">
                        {seat.name} {isMe && "(Você)"}
                      </p>
                      <p className="text-[10px] text-mist tracking-widest font-bold">
                        {isOwner ? "DONO DA SALA" : seat.isCpu ? "CPU BOT" : "CONVIDADO"}
                      </p>
                    </div>
                  </div>

                  {isHost && !isOwner && (
                    <button
                      onClick={() => act("kickSeat", { targetId: seat.id })}
                      className="p-1.5 text-mist hover:text-red-400 transition"
                      title="Expulsar"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* PAINEL DE CONFIGURAÇÕES (MODAL/EXPANSÍVEL) */}
        {showSettings && isHost && (
          <div className="mt-6 rounded-2xl border border-line bg-pane p-5 text-xs text-mist space-y-4">
            <h4 className="font-display text-sm tracking-wider text-white">CONFIGURAÇÕES DA SALA</h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1 font-bold">Máximo de Participantes:</label>
                <select
                  value={state.settings.maxPlayers}
                  onChange={(e) => handleUpdateSetting({ maxPlayers: Number(e.target.value) })}
                  className="w-full rounded-xl bg-ink border border-line p-2 text-white outline-none"
                >
                  {[2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={n}>{n} jogadores</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 font-bold">Origem dos Jogadores no Draft:</label>
                <select
                  value={state.settings.poolScope}
                  onChange={(e) => handleUpdateSetting({ poolScope: e.target.value as "A" | "AB" })}
                  className="w-full rounded-xl bg-ink border border-line p-2 text-white outline-none"
                >
                  <option value="AB">Série A + Série B (Elenco Completo)</option>
                  <option value="A">Somente Série A</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 font-bold">Tempo por Escolha (Draft):</label>
                <select
                  value={state.settings.pickSeconds}
                  onChange={(e) => handleUpdateSetting({ pickSeconds: Number(e.target.value) })}
                  className="w-full rounded-xl bg-ink border border-line p-2 text-white outline-none"
                >
                  <option value={30}>30 segundos (Rápido)</option>
                  <option value={60}>60 segundos (Padrão)</option>
                  <option value={90}>90 segundos</option>
                  <option value={0}>Sem tempo limite</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 font-bold">Ordem do Draft:</label>
                <select
                  value={state.settings.draftOrder}
                  onChange={(e) => handleUpdateSetting({ draftOrder: e.target.value as "alternate" | "snake" })}
                  className="w-full rounded-xl bg-ink border border-line p-2 text-white outline-none"
                >
                  <option value="alternate">Alternada simples</option>
                  <option value="snake">Snake / Serpente (Inverte a cada rodada)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* AÇÕES */}
        <div className="mt-8 space-y-3">
          {isHost ? (
            <>
              <button
                disabled={busy || !canStart}
                onClick={() => act("toTeams")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-lime py-4 font-display text-lg sm:text-xl tracking-wider text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 shadow-lg shadow-lime/20"
              >
                {busy ? <Spinner /> : (
                  <>
                    <Play size={18} strokeWidth={2.6} />
                    {isSolo
                      ? "INICIAR MODO CARREIRA SOLO (CONTRA AS CPUS)"
                      : "AVANÇAR PARA ESCOLHA DE CLUBES"}
                  </>
                )}
              </button>

              {isSolo && (
                <p className="text-center text-xs text-mist">
                  💡 <strong>Modo Solo:</strong> Você escolhe seu clube e monta seu elenco no draft. Os outros 39 clubes são geridos e sorteados pela CPU de forma equilibrada.
                </p>
              )}

              {state.seats.length < state.settings.maxPlayers && (
                <button
                  disabled={busy}
                  onClick={() => act("addCpu")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-gold/40 bg-gold/10 py-3 text-xs font-bold tracking-widest text-gold transition hover:bg-gold/20 disabled:opacity-40"
                >
                  <Bot size={15} /> ADICIONAR TÉCNICO CPU EXTRA
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-line bg-pane py-4 text-sm text-mist">
              <Users size={16} className="text-lime" />
              Aguardando o dono da sala iniciar a partida <TypingDots />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

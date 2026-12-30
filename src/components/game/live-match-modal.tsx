"use client";

import { useEffect, useState } from "react";
import { CLUB_MAP } from "@/lib/game/teams";
import type { Match, MatchEvent } from "@/lib/game/types";

interface LiveMatchModalProps {
  match: Match & { pensH?: number | null; pensA?: number | null; winner?: string | null };
  onClose: () => void;
}

export function LiveMatchModal({ match, onClose }: LiveMatchModalProps) {
  const homeClub = CLUB_MAP[match.home];
  const awayClub = CLUB_MAP[match.away];

  // Ordena eventos por minuto
  const events = [...(match.events ?? [])].sort((a, b) => a.min - b.min);
  const maxMin = events.length > 0 ? Math.max(90, ...events.map((e) => e.min)) : 90;

  const [currentMin, setCurrentMin] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1); // 1 = normal, 2 = rápido

  // Auto-avanço dos minutos
  useEffect(() => {
    if (!isPlaying) return;
    if (currentMin >= maxMin) {
      setIsPlaying(false);
      return;
    }

    const intervalTime = speed === 2 ? 120 : 250;
    const timer = setInterval(() => {
      setCurrentMin((prev) => {
        if (prev >= maxMin) {
          setIsPlaying(false);
          return maxMin;
        }
        return prev + 1;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isPlaying, currentMin, maxMin, speed]);

  // Eventos visíveis até o minuto atual
  const visibleEvents = events.filter((e) => e.min <= currentMin);

  // Placar em tempo real baseado nos gols até o minuto atual
  const liveHs = visibleEvents.filter((e) => e.type === "goal" && e.side === "h").length;
  const liveAs = visibleEvents.filter((e) => e.type === "goal" && e.side === "a").length;

  const getEventIcon = (type: MatchEvent["type"], text?: string) => {
    if (type === "goal") return "⚽";
    if (type === "yellow") return "🟨";
    if (type === "red") return "🟥";
    if (type === "injury") return "🚑";
    if (text?.includes("TRAVE")) return "💥";
    if (text?.includes("DEFESA") || text?.includes("MILAGRE")) return "🧤";
    if (text?.includes("PÊNALTIS")) return "🎯";
    return "⚡";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl rounded-2xl border border-white/10 bg-gradient-to-b from-ink-100 to-ink-200 p-6 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Glow de fundo */}
        <div
          className="absolute -top-24 left-1/4 h-64 w-64 rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ backgroundColor: homeClub?.c1 ?? "#00FF87" }}
        />
        <div
          className="absolute -top-24 right-1/4 h-64 w-64 rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ backgroundColor: awayClub?.c1 ?? "#FF3B30" }}
        />

        {/* Header com placar ao vivo */}
        <div className="relative flex items-center justify-between pb-4 border-b border-white/10">
          <div className="text-xs font-mono uppercase tracking-wider text-muted flex items-center gap-2">
            <span className={`inline-block h-2 w-2 rounded-full ${isPlaying ? "bg-red-500 animate-ping" : "bg-zinc-500"}`} />
            {isPlaying ? "Transmissão Ao Vivo" : "Fim de Jogo"}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Placar central */}
        <div className="my-6 grid grid-cols-5 items-center text-center">
          {/* Mandante */}
          <div className="col-span-2 flex flex-col items-center">
            <div
              className="h-16 w-16 rounded-2xl border-2 flex items-center justify-center font-black text-2xl shadow-lg mb-2"
              style={{
                backgroundColor: homeClub?.c1 ?? "#1E293B",
                borderColor: homeClub?.c2 ?? "#00FF87",
                color: homeClub?.text ?? "#FFFFFF",
              }}
            >
              {homeClub?.short ?? "MND"}
            </div>
            <span className="font-bold text-white text-base truncate max-w-[150px]">
              {homeClub?.name ?? match.home}
            </span>
          </div>

          {/* Resultado / Minuto */}
          <div className="col-span-1 flex flex-col items-center">
            <div className="text-4xl font-black font-mono tracking-tight text-white flex items-center gap-2">
              <span className="text-lime">{liveHs}</span>
              <span className="text-zinc-600">:</span>
              <span className="text-lime">{liveAs}</span>
            </div>
            {match.pensH !== undefined && match.pensH !== null && currentMin >= 90 && (
              <span className="text-xs font-mono text-gold mt-1">
                (Pen: {match.pensH} x {match.pensA})
              </span>
            )}
            <div className="mt-2 inline-flex items-center rounded-full bg-white/5 px-2.5 py-0.5 text-xs font-mono font-semibold text-zinc-300 border border-white/10">
              {currentMin}&apos; min
            </div>
          </div>

          {/* Visitante */}
          <div className="col-span-2 flex flex-col items-center">
            <div
              className="h-16 w-16 rounded-2xl border-2 flex items-center justify-center font-black text-2xl shadow-lg mb-2"
              style={{
                backgroundColor: awayClub?.c1 ?? "#1E293B",
                borderColor: awayClub?.c2 ?? "#FF3B30",
                color: awayClub?.text ?? "#FFFFFF",
              }}
            >
              {awayClub?.short ?? "VIS"}
            </div>
            <span className="font-bold text-white text-base truncate max-w-[150px]">
              {awayClub?.name ?? match.away}
            </span>
          </div>
        </div>

        {/* Barra de controle e timeline */}
        <div className="bg-white/5 rounded-xl p-3 mb-4 border border-white/5 flex items-center gap-3">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="h-8 px-3 rounded-lg bg-lime/20 text-lime hover:bg-lime/30 text-xs font-bold transition-all flex items-center gap-1.5"
          >
            {isPlaying ? "⏸ Pausar" : currentMin >= maxMin ? "🔄 Rever" : "▶ Continuar"}
          </button>

          <button
            onClick={() => setSpeed(speed === 1 ? 2 : 1)}
            className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-mono text-zinc-300"
          >
            {speed}x
          </button>

          <button
            onClick={() => {
              setCurrentMin(maxMin);
              setIsPlaying(false);
            }}
            className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-zinc-300"
          >
            ⏩ Ir pro Fim
          </button>

          <input
            type="range"
            min={0}
            max={maxMin}
            value={currentMin}
            onChange={(e) => {
              setCurrentMin(Number(e.target.value));
              setIsPlaying(false);
            }}
            className="flex-1 accent-lime cursor-pointer h-1.5 bg-white/20 rounded-lg"
          />
        </div>

        {/* Feed de narração lance a lance */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
          {visibleEvents.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-500 font-mono">
              O árbitro apita o início do jogo! Aguardando os primeiros lances...
            </div>
          ) : (
            visibleEvents
              .slice()
              .reverse()
              .map((evt, idx) => {
                const isHome = evt.side === "h";
                const club = isHome ? homeClub : awayClub;

                return (
                  <div
                    key={`${evt.min}-${evt.player}-${idx}`}
                    className={`p-3 rounded-xl border flex items-start gap-3 transition-all animate-slide-up ${
                      evt.type === "goal"
                        ? "bg-lime/10 border-lime/30"
                        : evt.type === "red"
                        ? "bg-red-500/10 border-red-500/30"
                        : evt.type === "injury"
                        ? "bg-orange-500/10 border-orange-500/30"
                        : "bg-white/[0.03] border-white/5"
                    }`}
                  >
                    {/* Minuto */}
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-black/40 text-zinc-300 shrink-0">
                      {evt.min}&apos;
                    </span>

                    {/* Ícone */}
                    <span className="text-lg leading-none shrink-0">
                      {getEventIcon(evt.type, evt.text)}
                    </span>

                    {/* Texto narrado */}
                    <div className="flex-1 text-xs">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className="font-bold text-[11px] px-1.5 py-0.2 rounded"
                          style={{
                            backgroundColor: club?.c1 ?? "#333",
                            color: club?.text ?? "#FFF",
                          }}
                        >
                          {club?.short}
                        </span>
                        {evt.type === "goal" && (
                          <span className="font-black text-lime uppercase tracking-wider text-[11px]">
                            GOL!
                          </span>
                        )}
                        {evt.type === "yellow" && (
                          <span className="font-bold text-yellow-400 text-[11px]">
                            Cartão Amarelo
                          </span>
                        )}
                        {evt.type === "red" && (
                          <span className="font-bold text-red-500 text-[11px]">
                            Cartão Vermelho
                          </span>
                        )}
                      </div>
                      <p className="text-zinc-200 leading-relaxed font-sans text-xs">
                        {evt.text ?? `${evt.type.toUpperCase()}: ${evt.player}`}
                      </p>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </div>
    </div>
  );
}

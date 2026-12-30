"use client";

import { CLUBS } from "@/lib/game/teams";
import { ArrowRight, Bot, Hash, Swords, Trophy, UserRound, Users, Zap } from "lucide-react";
import { useState } from "react";
import { cn, Spinner } from "./bits";

const HERO =
  "https://images.pexels.com/photos/28827841/pexels-photo-28827841.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=1920&h=1080";

interface Props {
  busy: boolean;
  resumeCode: string | null;
  onCreate: (name: string) => void;
  onJoin: (code: string, name: string) => void;
  onResume: () => void;
}

export default function Home({ busy, resumeCode, onCreate, onJoin, onResume }: Props) {
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const marqueeItems = [...CLUBS, ...CLUBS];

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink">
      {/* BACKGROUND */}
      <div className="absolute inset-0">
        <img
          src={HERO}
          alt=""
          className="h-full w-full object-cover opacity-35"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/40 to-ink" />
        <div className="absolute inset-0 stripe-bg" />
      </div>

      {/* HEADER */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 pt-6">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime text-ink">
            <Zap size={18} strokeWidth={2.6} />
          </span>
          <span className="font-display text-lg tracking-wider text-white">
            DRAFT<span className="text-lime">LIGA</span> BR
          </span>
        </div>
        <span className="hidden rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] font-semibold tracking-[0.2em] text-mist sm:block">
          SÉRIE A & B · MODO CARREIRA ONLINE
        </span>
      </header>

      {/* HERO */}
      <main className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-5 pb-40 pt-12 text-center sm:pt-16">
        <p className="mb-5 flex items-center gap-2 rounded-full border border-lime/30 bg-lime/10 px-4 py-1.5 text-[11px] font-bold tracking-[0.25em] text-lime">
          <Swords size={13} /> DRAFT ONLINE · SÉRIE A & SÉRIE B · MODO CARREIRA DINÁMICO
        </p>

        <h1 className="font-display leading-[0.92] tracking-tight text-white">
          <span className="block text-[13vw] sm:text-7xl lg:text-8xl">MONTE SEU TIME.</span>
          <span className="block text-[13vw] sm:text-7xl lg:text-8xl">
            <span className="shine">DOMINE O</span>
          </span>
          <span className="outline-text block text-[15vw] sm:text-8xl lg:text-9xl">
            BRASILEIRÃO
          </span>
        </h1>

        <p className="mt-6 max-w-xl text-balance text-sm leading-relaxed text-mist sm:text-base">
          Até 8 técnicos, draft por posição (Goleiros, Defesa, Meio e Ataque) com lotes dinâmicos de 10 jogadores.
          Dispute o Brasileirão com rebaixamento e acesso, evolução de jovens, mercado de transferências e táticas completas!
        </p>

        {/* CARD DE AÇÃO */}
        <div className="mt-10 w-full max-w-md animate-pop rounded-3xl glass p-2 shadow-2xl backdrop-blur-md">
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-ink/60 p-1.5">
            {(["create", "join"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-xl py-2.5 text-xs font-bold tracking-[0.2em] transition-all",
                  mode === m
                    ? "bg-lime text-ink shadow-lg"
                    : "text-mist hover:text-white"
                )}
              >
                {m === "create" ? "CRIAR SALA" : "ENTRAR NA SALA"}
              </button>
            ))}
          </div>

          <div className="space-y-3 p-4">
            <label className="flex items-center gap-3 rounded-xl border border-line bg-pane px-4 py-3 focus-within:border-lime/60">
              <UserRound size={16} className="text-mist" />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome de técnico"
                maxLength={20}
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/25"
              />
            </label>

            {mode === "join" && (
              <label className="flex items-center gap-3 rounded-xl border border-line bg-pane px-4 py-3 uppercase focus-within:border-lime/60">
                <Hash size={16} className="text-mist" />
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 5))}
                  placeholder="CÓDIGO (EX: K7P2Q)"
                  maxLength={5}
                  className="w-full bg-transparent text-sm font-bold tracking-[0.3em] text-white outline-none placeholder:text-white/25"
                />
              </label>
            )}

            <button
              disabled={busy || (mode === "join" && code.length < 4)}
              onClick={() =>
                mode === "create" ? onCreate(name.trim()) : onJoin(code.trim(), name.trim())
              }
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-lime py-3.5 font-display text-lg tracking-wider text-ink transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? (
                <Spinner />
              ) : (
                <>
                  {mode === "create" ? "CRIAR E ABRIR LOBBY" : "ENTRAR NA PARTIDA"}
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>

            {resumeCode && (
              <button
                onClick={onResume}
                className="w-full rounded-xl border border-gold/40 bg-gold/10 py-2.5 text-xs font-bold tracking-[0.15em] text-gold transition hover:bg-gold/20"
              >
                VOLTAR PARA A SALA {resumeCode}
              </button>
            )}
          </div>
        </div>

        {/* FEATURES */}
        <div className="mt-12 grid w-full max-w-3xl gap-3 sm:grid-cols-3">
          {[
            {
              icon: Swords,
              title: "DRAFT COMPLETO",
              desc: "Lotes de 10 jogadores atualizados a cada 3 escolhas. Escolha goleiros, zagueiros, meias e atacantes.",
            },
            {
              icon: Users,
              title: "MULTIPLAYER OU CPU",
              desc: "Jogue com amigos em tempo real com cronômetro e auto-pick, ou complete com técnicos controlados pela CPU.",
            },
            {
              icon: Trophy,
              title: "MODO CARREIRA",
              desc: "Série A & Série B! 4 sobem, 4 caem. Evolução de jovens, aposentadorias, lesões e mercado livre.",
            },
          ].map((f, i) => (
            <div
              key={i}
              className="rounded-2xl glass p-5 text-left transition-transform hover:-translate-y-1"
            >
              <f.icon size={20} className="mb-3 text-lime" />
              <p className="font-display text-sm tracking-wider text-white">{f.title}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-mist">{f.desc}</p>
            </div>
          ))}
        </div>

        <p className="mt-8 flex items-center gap-2 text-xs text-mist">
          <Bot size={14} className="text-lime" /> Suporta de 2 a 8 jogadores humanos, com bots automáticos para completar.
        </p>
      </main>

      {/* MARQUEE */}
      <div className="absolute inset-x-0 bottom-0 z-10 border-t border-white/10 bg-ink/80 py-3 backdrop-blur-sm">
        <div className="flex w-max animate-marquee gap-8 whitespace-nowrap">
          {marqueeItems.map((c, i) => (
            <span
              key={i}
              className="flex items-center gap-8 font-display text-sm tracking-[0.25em] text-white/35"
            >
              {c.name.toUpperCase()} ({c.division})
              <span className="h-1.5 w-1.5 rotate-45 bg-lime/50" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

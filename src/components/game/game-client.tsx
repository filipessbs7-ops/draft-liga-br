"use client";

import type { GameState, Seat } from "@/lib/game/types";
import { WifiOff, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "./bits";
import ChatBox from "./chat-box";
import DraftRoom from "./draft-room";
import Final from "./final";
import Home from "./home";
import Lobby from "./lobby";
import Season from "./season";
import TeamSelect from "./team-select";

interface Session {
  code: string;
  seatId: string;
  secret: string;
  name: string;
}

const LS_KEY = "draftliga:session";

function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export default function GameClient() {
  const [session, setSession] = useState<Session | null>(null);
  const [state, setState] = useState<GameState | null>(null);
  const [resumeCode, setResumeCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [roomGone, setRoomGone] = useState(false);
  const versionRef = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 3200);
  }, []);

  useEffect(() => {
    const s = readSession();
    if (s) setResumeCode(s.code);
  }, []);

  /* ------------------------------ POLLING ------------------------------ */
  useEffect(() => {
    if (!session) return;
    let alive = true;

    const tick = async () => {
      try {
        const res = await fetch(
          `/api/rooms/${encodeURIComponent(session.code)}?v=${versionRef.current}`,
          { cache: "no-store" }
        );
        if (!alive) return;
        if (res.status === 404) {
          setRoomGone(true);
          return;
        }
        const data = (await res.json()) as {
          unchanged: boolean;
          version: number;
          state?: GameState;
        };
        if (data.unchanged || !data.state) return;

        // Aceita apenas versões crescentes para evitar regressão temporal na tela
        if (data.version >= versionRef.current) {
          versionRef.current = data.version;
          setState(data.state);
        }
      } catch {
        /* tenta de novo no próximo tick */
      }
    };

    tick();
    const id = setInterval(tick, 1500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [session]);

  /* ------------------------------- HELPERS ------------------------------ */

  const persistSession = (s: Session) => {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(s));
    } catch {
      /* noop */
    }
  };

  const adoptState = (data: { version: number; state: GameState }) => {
    if (data.version >= versionRef.current) {
      versionRef.current = data.version;
      setState(data.state);
    }
  };

  const createRoom = async (name: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao criar sala.");
      const s: Session = {
        code: data.code,
        seatId: data.seatId,
        secret: data.secret,
        name,
      };
      persistSession(s);
      setResumeCode(null);
      setSession(s);
      adoptState(data);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erro ao criar sala.");
    } finally {
      setBusy(false);
    }
  };

  const joinRoom = async (code: string, name: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao entrar na sala.");
      const s: Session = {
        code: data.code,
        seatId: data.seatId,
        secret: data.secret,
        name,
      };
      persistSession(s);
      setResumeCode(null);
      setSession(s);
      adoptState(data);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erro ao entrar na sala.");
    } finally {
      setBusy(false);
    }
  };

  const resume = () => {
    const s = readSession();
    if (!s) return;
    setRoomGone(false);
    setState(null);
    versionRef.current = 0;
    setSession(s);
  };

  const leave = () => {
    try {
      window.localStorage.removeItem(LS_KEY);
    } catch {
      /* noop */
    }
    setSession(null);
    setState(null);
    setRoomGone(false);
    setResumeCode(null);
    versionRef.current = 0;
  };

  const act = useCallback(
    async (action: string, payload: Record<string, unknown> = {}): Promise<boolean> => {
      if (!session) return false;
      setBusy(true);
      try {
        const res = await fetch(
          `/api/rooms/${encodeURIComponent(session.code)}/action`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              seatId: session.seatId,
              secret: session.secret,
              action,
              payload,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          toast(data.error ?? "Ação não permitida.");
          return false;
        }
        adoptState(data);
        return true;
      } catch {
        toast("Falha de conexão com o servidor.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [session, toast]
  );

  /* -------------------------------- RENDER ------------------------------ */

  if (!session) {
    return (
      <>
        <Home
          busy={busy}
          resumeCode={resumeCode}
          onCreate={createRoom}
          onJoin={joinRoom}
          onResume={resume}
        />
        <Toast msg={toastMsg} onClose={() => setToastMsg(null)} />
      </>
    );
  }

  if (roomGone) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ink px-6 text-center">
        <WifiOff size={36} className="text-gold" />
        <p className="font-display text-2xl tracking-wide text-white">SALA NÃO ENCONTRADA</p>
        <p className="max-w-sm text-sm text-mist">
          Esta sala expirou ou foi encerrada. Crie uma nova partida para continuar jogando.
        </p>
        <button
          onClick={leave}
          className="rounded-xl bg-lime px-8 py-3 font-display text-lg tracking-wider text-ink transition hover:brightness-110"
        >
          VOLTAR AO INÍCIO
        </button>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <div className="flex items-center gap-3 text-mist">
          <span className="h-3 w-3 animate-ping rounded-full bg-lime" />
          <span className="text-sm font-bold tracking-[0.3em]">CONECTANDO À SALA...</span>
        </div>
      </div>
    );
  }

  const mySeat = state.seats.find((s) => s.id === session.seatId);
  const isHost = state.hostId === session.seatId;

  let screen = null;
  if (!mySeat) {
    screen = (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ink px-6 text-center">
        <p className="font-display text-2xl tracking-wide text-white">ACESSO NEGADO</p>
        <p className="max-w-sm text-sm text-mist">
          Você não faz mais parte desta sala (ou foi removido).
        </p>
        <button
          onClick={leave}
          className="rounded-xl bg-lime px-8 py-3 font-display text-lg tracking-wider text-ink"
        >
          VOLTAR
        </button>
      </div>
    );
  } else if (state.status === "lobby") {
    screen = <Lobby state={state} isHost={isHost} mySeatId={mySeat.id} busy={busy} act={act} />;
  } else if (state.status === "teams") {
    screen = <TeamSelect state={state} mySeat={mySeat} isHost={isHost} busy={busy} act={act} />;
  } else if (state.status === "draft" && state.draft) {
    screen = <DraftRoom state={state} mySeat={mySeat} busy={busy} act={act} />;
  } else if (state.status === "season" && state.season) {
    screen = <Season state={state} mySeat={mySeat} isHost={isHost} busy={busy} act={act} />;
  } else if (state.status === "seasonEnd") {
    screen = (
      <Final
        state={state}
        mySeat={mySeat}
        isHost={isHost}
        busy={busy}
        act={act}
        onLeave={leave}
      />
    );
  }

  return (
    <>
      {screen}
      {mySeat && (
        <ChatBox
          messages={state.chat}
          mySeatId={mySeat.id}
          onSend={(text) => act("chat", { text })}
        />
      )}
      <Toast msg={toastMsg} onClose={() => setToastMsg(null)} />
    </>
  );
}

function Toast({ msg, onClose }: { msg: string | null; onClose: () => void }) {
  return (
    <div
      className={cn(
        "fixed bottom-5 left-1/2 z-50 -translate-x-1/2 transition-all duration-300",
        msg ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      )}
    >
      <div className="flex items-center gap-3 rounded-xl border border-red-400/50 bg-[#1a0d0d] px-5 py-3 shadow-2xl">
        <span className="text-sm font-semibold text-red-200">{msg}</span>
        <button onClick={onClose} className="text-red-300/60 hover:text-red-200">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

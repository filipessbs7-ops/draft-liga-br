"use client";

import { MessageSquare, Send } from "lucide-react";
import { useState } from "react";
import type { ChatMessage } from "@/lib/game/types";
import { cn } from "./bits";

interface Props {
  messages: ChatMessage[];
  mySeatId: string;
  onSend: (text: string) => void;
}

export default function ChatBox({ messages, mySeatId, onSend }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {open ? (
        <div className="flex h-80 w-80 sm:w-96 flex-col rounded-2xl border border-line bg-ink/95 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="flex items-center gap-2 font-display text-xs tracking-wider text-white">
              <MessageSquare size={14} className="text-lime" /> CHAT DA SALA
            </span>
            <button
              onClick={() => setOpen(false)}
              className="text-xs text-mist hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-xs">
            {messages.length === 0 ? (
              <p className="py-8 text-center text-mist">Nenhuma mensagem ainda.</p>
            ) : (
              messages.map((m) => {
                const isMe = m.seatId === mySeatId;
                const isSys = m.seatId === null;
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "rounded-xl p-2",
                      isSys
                        ? "bg-white/5 text-[11px] text-mist"
                        : isMe
                        ? "ml-8 bg-lime/10 border border-lime/30 text-white"
                        : "mr-8 bg-pane border border-line text-white"
                    )}
                  >
                    {!isSys && (
                      <p className={cn("text-[10px] font-bold mb-0.5", isMe ? "text-lime" : "text-mist")}>
                        {m.name}
                      </p>
                    )}
                    <p className="break-words">{m.text}</p>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSend} className="flex gap-2 border-t border-line p-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Digite sua mensagem..."
              maxLength={120}
              className="flex-1 rounded-xl bg-pane px-3 py-2 text-xs text-white outline-none placeholder:text-mist/50 focus:ring-1 focus:ring-lime"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="flex items-center justify-center rounded-xl bg-lime px-3 py-2 text-ink disabled:opacity-40"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-lime text-ink shadow-lg transition hover:scale-105"
        >
          <MessageSquare size={20} />
        </button>
      )}
    </div>
  );
}

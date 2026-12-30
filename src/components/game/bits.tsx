"use client";

import type { Club } from "@/lib/game/teams";
import { CLUB_MAP } from "@/lib/game/teams";
import type { Division, Pos } from "@/lib/game/types";
import { POS_LABEL } from "@/lib/game/types";

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/* ------------------------------ CLUB SHIELD ----------------------------- */

export function ClubShield({
  club,
  size = 42,
  className,
}: {
  club: Club;
  size?: number;
  className?: string;
}) {
  const fs = Math.max(8, Math.round(size * 0.3));
  return (
    <div
      className={cn("relative shrink-0 overflow-hidden rounded-[22%] shadow-lg", className)}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(150deg, ${club.c1} 58%, ${club.c2} 58.5%)`,
        boxShadow: `0 0 0 1.5px rgba(255,255,255,.14) inset, 0 8px 20px -8px ${club.c1}90`,
      }}
      title={`${club.name} (${club.division === "A" ? "Série A" : "Série B"})`}
    >
      <div
        className="absolute inset-[12%] flex items-center justify-center rounded-[20%]"
        style={{ background: "rgba(0,0,0,.34)", backdropFilter: "blur(1px)" }}
      >
        <span
          className="font-display leading-none tracking-wide"
          style={{ color: club.text, fontSize: fs }}
        >
          {club.short}
        </span>
      </div>
    </div>
  );
}

export function ClubShieldById({ id, size = 42 }: { id: string; size?: number }) {
  const club = CLUB_MAP[id];
  if (!club) return null;
  return <ClubShield club={club} size={size} />;
}

/* --------------------------------- TAGS --------------------------------- */

const POS_STYLE: Record<Pos, string> = {
  G: "bg-gold/15 text-gold border-gold/40",
  D: "bg-sky-400/10 text-sky-300 border-sky-400/40",
  M: "bg-lime/10 text-lime border-lime/40",
  F: "bg-red-400/10 text-red-300 border-red-400/40",
};

export function PosTag({ pos, className }: { pos: Pos; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-widest",
        POS_STYLE[pos],
        className
      )}
    >
      {POS_LABEL[pos]}
    </span>
  );
}

export function DivBadge({ div }: { div: Division }) {
  return (
    <span
      className={cn(
        "rounded-md border px-1.5 py-0.5 text-[9px] font-bold tracking-widest",
        div === "A"
          ? "border-lime/50 bg-lime/15 text-lime"
          : "border-sky-400/50 bg-sky-400/15 text-sky-300"
      )}
    >
      SÉRIE {div}
    </span>
  );
}

export function ovrColor(ovr: number): string {
  if (ovr >= 84) return "text-gold border-gold/60 bg-gold/10";
  if (ovr >= 80) return "text-lime border-lime/60 bg-lime/10";
  if (ovr >= 75) return "text-emerald-300 border-emerald-400/50 bg-emerald-400/10";
  if (ovr >= 70) return "text-sky-300 border-sky-400/40 bg-sky-400/10";
  return "text-mist border-white/15 bg-white/5";
}

export function OvrBadge({ ovr, big = false }: { ovr: number; big?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-lg border font-display leading-none",
        ovrColor(ovr),
        big ? "h-11 w-11 text-xl" : "h-7 w-8 text-xs"
      )}
    >
      {ovr}
    </span>
  );
}

/* ------------------------------- FORM GUIDE ------------------------------ */

export function LastFive({ seq }: { seq: ("V" | "E" | "D")[] }) {
  return (
    <div className="flex gap-1">
      {seq.map((r, i) => (
        <span
          key={i}
          className={cn(
            "flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold",
            r === "V" && "bg-lime text-ink",
            r === "E" && "bg-white/25 text-white/80",
            r === "D" && "bg-red-500/80 text-white"
          )}
        >
          {r}
        </span>
      ))}
      {seq.length === 0 && <span className="text-[10px] text-white/30">—</span>}
    </div>
  );
}

/* -------------------------------- SPINNER -------------------------------- */

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className
      )}
    />
  );
}

export function TypingDots() {
  return (
    <span className="inline-flex gap-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-current animate-typing"
          style={{ animationDelay: `${i * 0.18}s` }}
        />
      ))}
    </span>
  );
}

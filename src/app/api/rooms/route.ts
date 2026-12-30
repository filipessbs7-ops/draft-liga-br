import { NextResponse } from "next/server";
import { createRoom } from "@/lib/game/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { name?: string };
    const { room, seatId, secret } = await createRoom((body.name ?? "").trim().slice(0, 24));
    return NextResponse.json({
      code: room.code,
      seatId,
      secret,
      version: room.version,
      state: room.state,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erro ao criar sala." },
      { status: 400 }
    );
  }
}

import { NextResponse } from "next/server";
import { getRoom, joinRoom } from "@/lib/game/store";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ code: string }> };

export async function GET(req: Request, { params }: Params) {
  try {
    const { code } = await params;
    const url = new URL(req.url);
    const v = Number(url.searchParams.get("v") ?? "-1");
    const room = await getRoom(code);
    if (!room) {
      return NextResponse.json({ error: "Sala não encontrada." }, { status: 404 });
    }
    if (v === room.version) {
      return NextResponse.json({ unchanged: true, version: room.version });
    }
    return NextResponse.json({ unchanged: false, version: room.version, state: room.state });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erro ao carregar sala." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request, { params }: Params) {
  try {
    const { code } = await params;
    const body = (await req.json()) as { name?: string };
    const { room, seatId, secret } = await joinRoom(code, (body.name ?? "").trim().slice(0, 24));
    return NextResponse.json({
      code: room.code,
      seatId,
      secret,
      version: room.version,
      state: room.state,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erro ao entrar na sala." },
      { status: 400 }
    );
  }
}

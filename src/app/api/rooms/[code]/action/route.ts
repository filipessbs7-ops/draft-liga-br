import { NextResponse } from "next/server";
import { performAction } from "@/lib/game/store";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ code: string }> };

export async function POST(req: Request, { params }: Params) {
  try {
    const { code } = await params;
    const body = (await req.json()) as {
      seatId?: string;
      secret?: string;
      action?: string;
      payload?: Record<string, unknown>;
    };
    if (!body.seatId || !body.secret || !body.action) {
      return NextResponse.json({ error: "Requisição inválida ou incompleta." }, { status: 400 });
    }
    const room = await performAction(code, body.seatId, body.secret, body.action, body.payload ?? {});
    return NextResponse.json({ ok: true, version: room.version, state: room.state });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erro ao processar ação." },
      { status: 400 }
    );
  }
}

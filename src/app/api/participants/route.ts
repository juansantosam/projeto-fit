import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiSession, requireApiSession } from "@/lib/auth-server";
import { createParticipant, getParticipants } from "@/lib/repository";

export async function GET(request: NextRequest) {
  const unauthorized = await requireApiSession(request);

  if (unauthorized) {
    return unauthorized;
  }

  try {
    const participants = await getParticipants(true);
    return NextResponse.json({ data: participants });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao listar participantes.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdminApiSession(request);

  if (unauthorized) {
    return unauthorized;
  }

  try {
    const body = (await request.json()) as { name?: string };

    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Nome e obrigatorio." }, { status: 400 });
    }

    const participant = await createParticipant(body.name);
    return NextResponse.json({ data: participant }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao criar participante.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

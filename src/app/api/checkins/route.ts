import { NextRequest, NextResponse } from "next/server";
import { getApiSession } from "@/lib/auth-server";
import { createCheckin, getCheckins } from "@/lib/repository";
import { CheckinStatus } from "@/types";

export async function GET(request: NextRequest) {
  const session = await getApiSession(request);

  if (!session) {
    return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
  }

  try {
    const search = request.nextUrl.searchParams;
    const requestedParticipantId = search.get("participantId") || undefined;

    if (!session.isAdmin && requestedParticipantId && requestedParticipantId !== session.participantId) {
      return NextResponse.json({ error: "Acesso negado para outro participante." }, { status: 403 });
    }

    const effectiveParticipantId = session.isAdmin
      ? requestedParticipantId
      : session.participantId;

    const checkins = await getCheckins({
      from: search.get("from") || undefined,
      to: search.get("to") || undefined,
      participantId: effectiveParticipantId,
      type: search.get("type") || undefined,
      status: (search.get("status") as CheckinStatus | null) ?? undefined,
    });

    return NextResponse.json({ data: checkins });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao listar check-ins.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getApiSession(request);

  if (!session) {
    return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      participant_id?: string;
      checkin_date?: string;
      type?: string;
      status?: CheckinStatus;
      description?: string | null;
      image_url?: string | null;
    };

    if (!body.checkin_date || !body.type || !body.status) {
      return NextResponse.json({ error: "Dados obrigatorios nao enviados." }, { status: 400 });
    }

    if (!session.isAdmin && body.participant_id && body.participant_id !== session.participantId) {
      return NextResponse.json({ error: "Acesso negado para outro participante." }, { status: 403 });
    }

    const participantId = session.isAdmin
      ? body.participant_id
      : session.participantId;

    if (!participantId) {
      return NextResponse.json({ error: "participant_id e obrigatorio para admin." }, { status: 400 });
    }

    const created = await createCheckin({
      participant_id: participantId,
      checkin_date: body.checkin_date,
      type: body.type,
      status: body.status,
      description: body.description ?? null,
      image_url: body.image_url ?? null,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao criar check-in.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

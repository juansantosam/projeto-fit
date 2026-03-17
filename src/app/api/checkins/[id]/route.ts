import { NextRequest, NextResponse } from "next/server";
import { getApiSession } from "@/lib/auth-server";
import { getCheckinById, updateCheckin } from "@/lib/repository";
import { CheckinStatus } from "@/types";

interface Context {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: Context) {
  const session = await getApiSession(request);

  if (!session) {
    return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const current = await getCheckinById(id);

    if (!current) {
      return NextResponse.json({ error: "Check-in nao encontrado." }, { status: 404 });
    }

    if (!session.isAdmin && current.participant_id !== session.participantId) {
      return NextResponse.json({ error: "Acesso negado para outro participante." }, { status: 403 });
    }

    const body = (await request.json()) as {
      participant_id?: string;
      checkin_date?: string;
      type?: string;
      status?: CheckinStatus;
      description?: string | null;
      image_url?: string | null;
    };

    if (!session.isAdmin && body.participant_id && body.participant_id !== session.participantId) {
      return NextResponse.json({ error: "Acesso negado para outro participante." }, { status: 403 });
    }

    const participantId = session.isAdmin
      ? body.participant_id ?? current.participant_id
      : session.participantId;

    const updated = await updateCheckin(id, {
      participant_id: participantId,
      checkin_date: body.checkin_date,
      type: body.type,
      status: body.status,
      description: body.description,
      image_url: body.image_url,
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao atualizar check-in.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getApiSession } from "@/lib/auth-server";
import { uploadCheckinImage, usingSupabase } from "@/lib/repository";

export async function POST(request: NextRequest) {
  const session = await getApiSession(request);

  if (!session) {
    return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
  }

  try {
    if (!usingSupabase()) {
      return NextResponse.json(
        { error: "Upload requer Supabase configurado." },
        { status: 400 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const rawParticipantId = String(formData.get("participant_id") || "");
    const checkinDate = String(formData.get("checkin_date") || "");

    const participantId = session.isAdmin
      ? rawParticipantId
      : rawParticipantId || session.participantId;

    if (!participantId) {
      return NextResponse.json({ error: "participant_id e obrigatorio." }, { status: 400 });
    }

    if (!session.isAdmin && participantId !== session.participantId) {
      return NextResponse.json({ error: "Acesso negado para outro participante." }, { status: 403 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Arquivo invalido." }, { status: 400 });
    }

    if (!checkinDate) {
      return NextResponse.json({ error: "checkin_date e obrigatorio." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const url = await uploadCheckinImage({
      bytes,
      fileName: file.name,
      fileType: file.type,
      participantId,
      date: checkinDate,
    });

    return NextResponse.json({ url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao enviar imagem.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

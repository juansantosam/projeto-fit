import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiSession } from "@/lib/auth-server";
import { updateParticipant } from "@/lib/repository";

interface Context {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: Context) {
  const unauthorized = await requireAdminApiSession(request);

  if (unauthorized) {
    return unauthorized;
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      name?: string;
      is_active?: boolean;
    };

    const updated = await updateParticipant(id, {
      name: body.name,
      is_active: body.is_active,
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao atualizar participante.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiSession, requireApiSession } from "@/lib/auth-server";
import { getSettings, updateSettings } from "@/lib/repository";

export async function GET(request: NextRequest) {
  const unauthorized = await requireApiSession(request);

  if (unauthorized) {
    return unauthorized;
  }

  try {
    const settings = await getSettings();
    return NextResponse.json({ data: settings });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao carregar configuracoes.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const unauthorized = await requireAdminApiSession(request);

  if (unauthorized) {
    return unauthorized;
  }

  try {
    const body = (await request.json()) as {
      meal_day_points?: number;
      workout_points?: number;
      extra_types?: string[];
    };

    const settings = await updateSettings({
      meal_day_points:
        typeof body.meal_day_points === "number" ? body.meal_day_points : undefined,
      workout_points:
        typeof body.workout_points === "number" ? body.workout_points : undefined,
      extra_types: Array.isArray(body.extra_types) ? body.extra_types : undefined,
    });

    return NextResponse.json({ data: settings });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao salvar configuracoes.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

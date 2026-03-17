import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiSession } from "@/lib/auth-server";
import { resetWeeklyRanking } from "@/lib/repository";

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdminApiSession(request);

  if (unauthorized) {
    return unauthorized;
  }

  try {
    const settings = await resetWeeklyRanking();
    return NextResponse.json({ data: settings });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao resetar ranking semanal.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

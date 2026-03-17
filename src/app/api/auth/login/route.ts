import { NextRequest, NextResponse } from "next/server";
import {
  AuthSession,
  createSessionToken,
  DEFAULT_PARTICIPANT_PASSWORD,
  findParticipantByLogin,
  isAdminLogin,
  normalizeLogin,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";
import { getParticipants } from "@/lib/repository";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      login?: string;
      password?: string;
    };

    const login = normalizeLogin(body.login ?? "");
    const password = (body.password ?? "").trim();

    if (!login || !password) {
      return NextResponse.json({ error: "Login e senha sao obrigatorios." }, { status: 400 });
    }

    if (password !== DEFAULT_PARTICIPANT_PASSWORD) {
      return NextResponse.json({ error: "Credenciais invalidas." }, { status: 401 });
    }

    const participants = await getParticipants(false);
    const participant = findParticipantByLogin(participants, login);

    if (!participant) {
      return NextResponse.json({ error: "Credenciais invalidas." }, { status: 401 });
    }

    const now = Date.now();
    const session: AuthSession = {
      participantId: participant.id,
      participantName: participant.name,
      participantSlug: participant.slug,
      login,
      isAdmin: isAdminLogin(login),
      issuedAt: now,
      expiresAt: now + SESSION_MAX_AGE_SECONDS * 1000,
    };

    const token = await createSessionToken(session);
    const response = NextResponse.json({
      data: {
        participant: {
          id: participant.id,
          name: participant.name,
          slug: participant.slug,
          is_admin: session.isAdmin,
        },
      },
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Nao foi possivel efetuar login.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

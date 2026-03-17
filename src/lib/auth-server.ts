import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { AuthSession, SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function getServerSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}

export async function requireServerSession(): Promise<AuthSession> {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function requireAdminServerSession(): Promise<AuthSession> {
  const session = await requireServerSession();

  if (!session.isAdmin) {
    redirect("/");
  }

  return session;
}

export async function getApiSession(request: NextRequest): Promise<AuthSession | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}

export async function requireApiSession(request: NextRequest): Promise<NextResponse | null> {
  const session = await getApiSession(request);

  if (!session) {
    return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
  }

  return null;
}

export async function requireAdminApiSession(request: NextRequest): Promise<NextResponse | null> {
  const session = await getApiSession(request);

  if (!session) {
    return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
  }

  if (!session.isAdmin) {
    return NextResponse.json({ error: "Acesso restrito ao admin." }, { status: 403 });
  }

  return null;
}

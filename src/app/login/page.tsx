import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { buildLoginFromParticipantName } from "@/lib/auth";
import { getServerSession } from "@/lib/auth-server";
import { getParticipants } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getServerSession();

  if (session) {
    redirect("/");
  }

  const participants = await getParticipants(false);
  const suggestions = [...new Set(participants.map((item) => buildLoginFromParticipantName(item.name)))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-10">
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">Acesso do participante</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Entrar no painel fitness</h1>
        <p className="mt-2 text-sm text-slate-600">
          Use seu primeiro nome como login. A senha padrão é <strong>123456</strong>.
        </p>

        <div className="mt-5">
          <LoginForm suggestions={suggestions} />
        </div>
      </section>
    </main>
  );
}

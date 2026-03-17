import { AdminSettingsForm } from "@/components/admin/AdminSettingsForm";
import { requireAdminServerSession } from "@/lib/auth-server";
import { getSettings, usingSupabase } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdminServerSession();

  const settings = await getSettings();

  return (
    <div className="space-y-4">
      <AdminSettingsForm settings={settings} usingSupabase={usingSupabase()} />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Resumo atual</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
            <p className="text-xs uppercase tracking-[0.08em] text-slate-500">Pontos alimentacao</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{settings.meal_day_points}</p>
          </div>
          <div className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
            <p className="text-xs uppercase tracking-[0.08em] text-slate-500">Pontos treino</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{settings.workout_points}</p>
          </div>
          <div className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
            <p className="text-xs uppercase tracking-[0.08em] text-slate-500">Reset semanal</p>
            <p className="mt-1 text-base font-semibold text-slate-900">
              {settings.weekly_reset_anchor ?? "Ainda nao realizado"}
            </p>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
          <p className="font-semibold text-slate-800">Tipos extras cadastrados</p>
          <p className="mt-1">
            {settings.extra_types.length > 0
              ? settings.extra_types.join(", ")
              : "Nenhum tipo extra cadastrado."}
          </p>
        </div>
      </section>
    </div>
  );
}

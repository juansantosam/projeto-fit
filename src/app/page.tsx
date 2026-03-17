import { ChartsSection } from "@/components/dashboard/ChartsSection";
import { RankingTable } from "@/components/dashboard/RankingTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { requireServerSession } from "@/lib/auth-server";
import { buildDashboardBundle } from "@/lib/dashboard";
import { getCheckins, getParticipants, getSettings, usingSupabase } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requireServerSession();

  const [participants, checkins, settings] = await Promise.all([
    getParticipants(false),
    getCheckins(),
    getSettings(),
  ]);

  const dashboard = buildDashboardBundle(participants, checkins, settings);

  return (
    <div className="space-y-4">
      {!usingSupabase() ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Rodando em modo demonstração com dados mock locais. Configure as variáveis do Supabase para dados reais.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Participantes ativos" value={dashboard.stats.totalParticipants} />
        <StatCard label="Pontos da semana" value={dashboard.stats.weeklyPoints} />
        <StatCard label="Líder da semana" value={dashboard.stats.weeklyLeader} />
        <StatCard label="Treinos na semana" value={dashboard.stats.weeklyWorkouts} />
        <StatCard label="Alimentação completa" value={dashboard.stats.weeklyMealDays} />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <RankingTable title="Ranking semanal" rows={dashboard.weeklyRanking} />
        <RankingTable title="Ranking mensal" rows={dashboard.monthlyRanking} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Tabela resumida por participante</h3>
        <p className="mt-1 text-sm text-slate-500">Visão de pontos, sequência e volume geral por integrante.</p>

        {dashboard.participantTable.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Sem participantes ativos"
              description="Cadastre participantes para visualizar o resumo."
            />
          </div>
        ) : (
          <div className="mt-4">
            <div className="space-y-2 md:hidden">
              {dashboard.participantTable.map((participant) => (
                <article
                  key={participant.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-base font-semibold text-slate-900">{participant.name}</p>
                    <p className="text-sm font-semibold text-slate-700">
                      {participant.weeklyPoints} pts semana
                    </p>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <p>Mes: <span className="font-semibold text-slate-800">{participant.monthlyPoints}</span></p>
                    <p>Treinos: <span className="font-semibold text-slate-800">{participant.totalWorkouts}</span></p>
                    <p>Alimentacao: <span className="font-semibold text-slate-800">{participant.totalMealDays}</span></p>
                    <p>Sequencia: <span className="font-semibold text-slate-800">{participant.currentStreak}</span></p>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
              <table className="w-full min-w-[980px] border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
                    <th className="px-3 py-2">Participante</th>
                    <th className="px-3 py-2">Pontos semana</th>
                    <th className="px-3 py-2">Pontos mês</th>
                    <th className="px-3 py-2">Treinos</th>
                    <th className="px-3 py-2">Alimentação completa</th>
                    <th className="px-3 py-2">Sequência atual</th>
                    <th className="px-3 py-2">Melhor sequência</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.participantTable.map((participant) => (
                    <tr key={participant.id} className="border-t border-slate-200">
                      <td className="px-3 py-2 font-semibold text-slate-900">{participant.name}</td>
                      <td className="px-3 py-2 text-slate-700">{participant.weeklyPoints}</td>
                      <td className="px-3 py-2 text-slate-700">{participant.monthlyPoints}</td>
                      <td className="px-3 py-2 text-slate-700">{participant.totalWorkouts}</td>
                      <td className="px-3 py-2 text-slate-700">{participant.totalMealDays}</td>
                      <td className="px-3 py-2 text-slate-700">{participant.currentStreak}</td>
                      <td className="px-3 py-2 text-slate-700">{participant.bestStreak}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <ChartsSection
        evolution={dashboard.evolution}
        workoutsByParticipant={dashboard.workoutsByParticipant}
        mealsByParticipant={dashboard.mealsByParticipant}
      />
    </div>
  );
}

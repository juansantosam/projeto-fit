import { TYPE_LABELS } from "@/lib/constants";
import { DailyParticipantBoardItem } from "@/types";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface DailyStatusBoardProps {
  days: DailyParticipantBoardItem[];
}

function DayCell({
  item,
  type,
}: {
  item: DailyParticipantBoardItem;
  type: string;
}) {
  const checkin = item.entries[type];

  if (!checkin) {
    return <span className="text-xs text-slate-400">Sem registro</span>;
  }

  return <StatusBadge status={checkin.status} />;
}

export function DailyStatusBoard({ days }: DailyStatusBoardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">Painel diário</h3>
      <p className="mt-1 text-sm text-slate-500">Últimos 30 dias com visão por tipo e pontuação diária.</p>

      <div className="mt-4 space-y-2 md:hidden">
        {days.map((item) => (
          <article key={item.date} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-800">{item.date.split("-").reverse().join("/")}</p>
              <p className="text-base font-bold text-slate-900">{item.points} pts</p>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <p className="text-slate-500">{TYPE_LABELS.breakfast}</p>
                <DayCell item={item} type="breakfast" />
              </div>
              <div className="space-y-1">
                <p className="text-slate-500">{TYPE_LABELS.lunch}</p>
                <DayCell item={item} type="lunch" />
              </div>
              <div className="space-y-1">
                <p className="text-slate-500">{TYPE_LABELS.dinner}</p>
                <DayCell item={item} type="dinner" />
              </div>
              <div className="space-y-1">
                <p className="text-slate-500">{TYPE_LABELS.workout}</p>
                <DayCell item={item} type="workout" />
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-600">
              <p>{item.mealComplete ? "Alimentacao completa" : "Alimentacao incompleta"}</p>
              <p>{item.workoutConfirmed ? "Treino confirmado" : "Treino nao confirmado"}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-4 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <th className="px-3 py-2">Data</th>
              <th className="px-3 py-2">{TYPE_LABELS.breakfast}</th>
              <th className="px-3 py-2">{TYPE_LABELS.lunch}</th>
              <th className="px-3 py-2">{TYPE_LABELS.dinner}</th>
              <th className="px-3 py-2">{TYPE_LABELS.workout}</th>
              <th className="px-3 py-2">Resumo</th>
              <th className="px-3 py-2">Pontos</th>
            </tr>
          </thead>
          <tbody>
            {days.map((item) => (
              <tr key={item.date} className="border-t border-slate-200">
                <td className="px-3 py-2 font-medium text-slate-800">{item.date.split("-").reverse().join("/")}</td>
                <td className="px-3 py-2"><DayCell item={item} type="breakfast" /></td>
                <td className="px-3 py-2"><DayCell item={item} type="lunch" /></td>
                <td className="px-3 py-2"><DayCell item={item} type="dinner" /></td>
                <td className="px-3 py-2"><DayCell item={item} type="workout" /></td>
                <td className="px-3 py-2 text-slate-600">
                  <div className="space-y-1">
                    <p>{item.mealComplete ? "Alimentação completa" : "Alimentação incompleta"}</p>
                    <p>{item.workoutConfirmed ? "Treino confirmado" : "Treino não confirmado"}</p>
                  </div>
                </td>
                <td className="px-3 py-2 text-base font-bold text-slate-900">{item.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

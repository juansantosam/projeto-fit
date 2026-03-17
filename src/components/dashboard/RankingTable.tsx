import { RankingRow } from "@/types";

interface RankingTableProps {
  title: string;
  rows: RankingRow[];
}

export function RankingTable({ title, rows }: RankingTableProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">Sem dados para o período.</p>
      ) : (
        <div className="mt-4">
          <div className="space-y-2 md:hidden">
            {rows.map((row, index) => {
              const place = index + 1;
              const highlight =
                place === 1
                  ? "bg-amber-50"
                  : place === 2
                    ? "bg-slate-100"
                    : place === 3
                      ? "bg-orange-50"
                      : "bg-white";

              return (
                <article
                  key={row.participantId}
                  className={`rounded-xl border border-slate-200 p-3 ${highlight}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-700">#{place}</p>
                    <p className="text-base font-semibold text-slate-900">{row.participantName}</p>
                    <p className="text-sm font-semibold text-slate-800">{row.points} pts</p>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <p>Refeicoes: <span className="font-semibold text-slate-800">{row.mealDays}</span></p>
                    <p>Treinos: <span className="font-semibold text-slate-800">{row.workouts}</span></p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
                  <th className="px-3 py-2">Posição</th>
                  <th className="px-3 py-2">Participante</th>
                  <th className="px-3 py-2">Pontos</th>
                  <th className="px-3 py-2">Refeições completas</th>
                  <th className="px-3 py-2">Treinos</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const place = index + 1;
                  const highlight =
                    place === 1
                      ? "bg-amber-50"
                      : place === 2
                        ? "bg-slate-100"
                        : place === 3
                          ? "bg-orange-50"
                          : "bg-white";

                  return (
                    <tr key={row.participantId} className={highlight}>
                      <td className="px-3 py-2 font-semibold text-slate-700">#{place}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">{row.participantName}</td>
                      <td className="px-3 py-2 text-slate-700">{row.points}</td>
                      <td className="px-3 py-2 text-slate-700">{row.mealDays}</td>
                      <td className="px-3 py-2 text-slate-700">{row.workouts}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

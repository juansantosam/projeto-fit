import { DailyEvolutionPoint, NamedCount } from "@/types";

interface ChartsSectionProps {
  evolution: DailyEvolutionPoint[];
  workoutsByParticipant: NamedCount[];
  mealsByParticipant: NamedCount[];
}

function formatDateLabel(value: string): string {
  const [, month, day] = value.split("-");
  return `${day}/${month}`;
}

function EvolutionLine({ points }: { points: DailyEvolutionPoint[] }) {
  if (points.length === 0) {
    return <p className="text-sm text-slate-500">Sem dados para evolução.</p>;
  }

  const width = 700;
  const height = 220;
  const paddingX = 20;
  const paddingY = 20;
  const max = Math.max(...points.map((item) => item.points), 1);
  const stepX = (width - paddingX * 2) / Math.max(points.length - 1, 1);

  const path = points
    .map((item, index) => {
      const x = paddingX + stepX * index;
      const y = height - paddingY - ((height - paddingY * 2) * item.points) / max;
      return `${index === 0 ? "M" : "L"}${x} ${y}`;
    })
    .join(" ");

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height + 28}`} className="h-64 min-w-[520px] w-full sm:min-w-[680px]">
        <defs>
          <linearGradient id="evolution-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={`${path} L ${width - paddingX} ${height - paddingY} L ${paddingX} ${height - paddingY} Z`} fill="url(#evolution-gradient)" />
        <path d={path} fill="none" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />

        {points.map((item, index) => {
          const x = paddingX + stepX * index;
          const y = height - paddingY - ((height - paddingY * 2) * item.points) / max;

          return (
            <g key={item.date}>
              <circle cx={x} cy={y} r={4} fill="#0369a1" />
              {index % 2 === 0 || index === points.length - 1 ? (
                <text x={x} y={height + 16} textAnchor="middle" className="fill-slate-500 text-[10px]">
                  {formatDateLabel(item.date)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function HorizontalBars({
  title,
  items,
  color,
}: {
  title: string;
  items: NamedCount[];
  color: string;
}) {
  const max = Math.max(...items.map((item) => item.count), 1);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <h4 className="text-sm font-semibold text-slate-800">{title}</h4>

      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div key={item.name}>
            <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
              <span>{item.name}</span>
              <span className="font-semibold text-slate-800">{item.count}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200">
              <div
                className="h-2 rounded-full"
                style={{
                  width: `${(item.count / max) * 100}%`,
                  background: color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartsSection({
  evolution,
  workoutsByParticipant,
  mealsByParticipant,
}: ChartsSectionProps) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">Gráficos de desempenho</h3>
        <p className="text-sm text-slate-500">Visão consolidada da evolução diária e volume por participante.</p>
      </div>

      <EvolutionLine points={evolution} />

      <div className="grid gap-4 lg:grid-cols-2">
        <HorizontalBars
          title="Treinos confirmados por participante"
          items={workoutsByParticipant}
          color="linear-gradient(90deg,#06b6d4,#0ea5e9)"
        />
        <HorizontalBars
          title="Dias com alimentação completa"
          items={mealsByParticipant}
          color="linear-gradient(90deg,#10b981,#22c55e)"
        />
      </div>
    </section>
  );
}

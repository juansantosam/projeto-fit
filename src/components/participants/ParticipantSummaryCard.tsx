import Link from "next/link";
import { MOCK_AVATAR_COLORS } from "@/lib/constants";
import { getInitials } from "@/lib/ui";
import { ParticipantWithStats } from "@/types";

interface ParticipantSummaryCardProps {
  participant: ParticipantWithStats;
  index: number;
}

export function ParticipantSummaryCard({ participant, index }: ParticipantSummaryCardProps) {
  const avatarClass = MOCK_AVATAR_COLORS[index % MOCK_AVATAR_COLORS.length];

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold ${avatarClass}`}>
          {getInitials(participant.name)}
        </div>

        <div>
          <p className="text-base font-semibold text-slate-900">{participant.name}</p>
          <p className="text-xs text-slate-500">
            {participant.is_active ? "Ativo" : "Inativo"} · sequência atual {participant.currentStreak} dia(s)
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-xl bg-slate-100 p-2">
          <p className="text-xs text-slate-500">Pontos semana</p>
          <p className="font-semibold text-slate-900">{participant.weeklyPoints}</p>
        </div>
        <div className="rounded-xl bg-slate-100 p-2">
          <p className="text-xs text-slate-500">Pontos mês</p>
          <p className="font-semibold text-slate-900">{participant.monthlyPoints}</p>
        </div>
        <div className="rounded-xl bg-slate-100 p-2">
          <p className="text-xs text-slate-500">Treinos</p>
          <p className="font-semibold text-slate-900">{participant.totalWorkouts}</p>
        </div>
        <div className="rounded-xl bg-slate-100 p-2">
          <p className="text-xs text-slate-500">Alimentação completa</p>
          <p className="font-semibold text-slate-900">{participant.totalMealDays}</p>
        </div>
      </div>

      <Link
        href={`/participants/${participant.slug}`}
        className="mt-4 inline-flex text-sm font-semibold text-sky-700 hover:text-sky-900"
      >
        Ver detalhes ?
      </Link>
    </article>
  );
}

import { notFound } from "next/navigation";
import { ChartsSection } from "@/components/dashboard/ChartsSection";
import { DailyStatusBoard } from "@/components/participants/DailyStatusBoard";
import { ParticipantSummaryCard } from "@/components/participants/ParticipantSummaryCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireServerSession } from "@/lib/auth-server";
import { addDays, getDateRange } from "@/lib/date";
import { buildDailyBoard, calculateDailyScore, calculateRanking } from "@/lib/scoring";
import { getCheckinsByParticipant, getParticipantBySlug, getSettings } from "@/lib/repository";

interface ParticipantDetailsPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export default async function ParticipantDetailsPage({ params }: ParticipantDetailsPageProps) {
  await requireServerSession();

  const { slug } = await params;
  const participant = await getParticipantBySlug(slug);

  if (!participant) {
    notFound();
  }

  const [checkins, settings] = await Promise.all([
    getCheckinsByParticipant(participant.id),
    getSettings(),
  ]);

  const rankingRow = calculateRanking([participant], checkins, settings)[0];

  const participantSummary = {
    ...participant,
    weeklyPoints: rankingRow?.points ?? 0,
    monthlyPoints: rankingRow?.points ?? 0,
    totalWorkouts: rankingRow?.workouts ?? 0,
    totalMealDays: rankingRow?.mealDays ?? 0,
    currentStreak: rankingRow?.currentStreak ?? 0,
    bestStreak: rankingRow?.bestStreak ?? 0,
  };

  const dailyBoard = buildDailyBoard(participant.id, checkins, settings, 30);

  const evolutionDates = getDateRange(addDays(new Date(), -13), new Date());
  const evolution = evolutionDates.map((date) => {
    const dayCheckins = checkins.filter((checkin) => checkin.checkin_date === date);
    const score = calculateDailyScore(dayCheckins, settings);

    return {
      date,
      points: score.points,
    };
  });

  const observations = checkins
    .filter((checkin) => Boolean(checkin.description))
    .sort((a, b) => b.checkin_date.localeCompare(a.checkin_date));

  return (
    <div className="space-y-4">
      <ParticipantSummaryCard participant={participantSummary} index={0} />

      <ChartsSection
        evolution={evolution}
        workoutsByParticipant={[{ name: participant.name, count: participantSummary.totalWorkouts }]}
        mealsByParticipant={[{ name: participant.name, count: participantSummary.totalMealDays }]}
      />

      <DailyStatusBoard days={dailyBoard} />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Histórico de observações</h3>
        <p className="mt-1 text-sm text-slate-500">Anotações livres registradas durante os check-ins.</p>

        {observations.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Sem observações registradas"
              description="As observações adicionadas nos check-ins aparecerão aqui."
            />
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {observations.map((checkin) => (
              <li
                key={checkin.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                  {checkin.checkin_date.split("-").reverse().join("/")} · {checkin.type}
                </p>
                <p className="mt-1 text-sm text-slate-700">{checkin.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

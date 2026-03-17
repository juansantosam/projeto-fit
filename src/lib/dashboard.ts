import { addDays, getDateRange, startOfMonth, startOfWeek, toDateInputValue } from "@/lib/date";
import {
  buildDateMap,
  calculateBestStreak,
  calculateCurrentStreak,
  calculateDailyScore,
  calculateMonthlyRanking,
  calculateWeeklyRanking,
  totalConfirmedWorkouts,
  totalDaysWithFullMeals,
} from "@/lib/scoring";
import {
  AppSettings,
  Checkin,
  DashboardStats,
  DailyEvolutionPoint,
  NamedCount,
  Participant,
  ParticipantWithStats,
  RankingRow,
} from "@/types";

function filterByRange(checkins: Checkin[], from: string, to: string): Checkin[] {
  return checkins.filter(
    (checkin) => checkin.checkin_date >= from && checkin.checkin_date <= to,
  );
}

function calculateTotalPoints(checkins: Checkin[], settings: AppSettings): number {
  const byDate = buildDateMap(checkins);
  let points = 0;

  byDate.forEach((items) => {
    points += calculateDailyScore(items, settings).points;
  });

  return points;
}

function buildParticipantStats(
  participants: Participant[],
  checkins: Checkin[],
  settings: AppSettings,
  weeklyFrom: string,
  monthlyFrom: string,
  today: string,
): ParticipantWithStats[] {
  return participants.map((participant) => {
    const participantCheckins = checkins.filter(
      (checkin) => checkin.participant_id === participant.id,
    );

    return {
      ...participant,
      weeklyPoints: calculateTotalPoints(
        filterByRange(participantCheckins, weeklyFrom, today),
        settings,
      ),
      monthlyPoints: calculateTotalPoints(
        filterByRange(participantCheckins, monthlyFrom, today),
        settings,
      ),
      totalWorkouts: totalConfirmedWorkouts(participantCheckins),
      totalMealDays: totalDaysWithFullMeals(participantCheckins, settings),
      currentStreak: calculateCurrentStreak(participantCheckins, settings, today),
      bestStreak: calculateBestStreak(participantCheckins, settings),
    };
  });
}

function buildEvolution(
  participants: Participant[],
  checkins: Checkin[],
  settings: AppSettings,
  days = 14,
): DailyEvolutionPoint[] {
  const start = addDays(new Date(), -days + 1);
  const range = getDateRange(start, new Date());

  return range.map((date) => {
    const points = participants.reduce((sum, participant) => {
      const participantCheckins = checkins.filter(
        (checkin) =>
          checkin.participant_id === participant.id && checkin.checkin_date === date,
      );

      return sum + calculateDailyScore(participantCheckins, settings).points;
    }, 0);

    return { date, points };
  });
}

function buildNamedCounts(
  participants: Participant[],
  checkins: Checkin[],
  settings: AppSettings,
): { workouts: NamedCount[]; meals: NamedCount[] } {
  const workouts: NamedCount[] = [];
  const meals: NamedCount[] = [];

  participants.forEach((participant) => {
    const participantCheckins = checkins.filter(
      (checkin) => checkin.participant_id === participant.id,
    );

    workouts.push({
      name: participant.name,
      count: totalConfirmedWorkouts(participantCheckins),
    });

    meals.push({
      name: participant.name,
      count: totalDaysWithFullMeals(participantCheckins, settings),
    });
  });

  return {
    workouts: workouts.sort((a, b) => b.count - a.count),
    meals: meals.sort((a, b) => b.count - a.count),
  };
}

export interface DashboardBundle {
  stats: DashboardStats;
  weeklyRanking: RankingRow[];
  monthlyRanking: RankingRow[];
  participantTable: ParticipantWithStats[];
  evolution: DailyEvolutionPoint[];
  workoutsByParticipant: NamedCount[];
  mealsByParticipant: NamedCount[];
}

export function buildDashboardBundle(
  participants: Participant[],
  checkins: Checkin[],
  settings: AppSettings,
): DashboardBundle {
  const now = new Date();
  const today = toDateInputValue(now);

  const weekStart = toDateInputValue(startOfWeek(now));
  const weeklyFrom =
    settings.weekly_reset_anchor && settings.weekly_reset_anchor > weekStart
      ? settings.weekly_reset_anchor
      : weekStart;

  const monthlyFrom = toDateInputValue(startOfMonth(now));

  const weeklyCheckins = filterByRange(checkins, weeklyFrom, today);
  const weeklyRanking = calculateWeeklyRanking(participants, checkins, settings, now);
  const monthlyRanking = calculateMonthlyRanking(participants, checkins, settings, now);
  const participantTable = buildParticipantStats(
    participants,
    checkins,
    settings,
    weeklyFrom,
    monthlyFrom,
    today,
  ).sort((a, b) => b.weeklyPoints - a.weeklyPoints || a.name.localeCompare(b.name));

  const weeklyPoints = weeklyRanking.reduce((sum, row) => sum + row.points, 0);
  const weeklyWorkouts = totalConfirmedWorkouts(weeklyCheckins);
  const weeklyMealDays = participants.reduce((sum, participant) => {
    const participantWeek = weeklyCheckins.filter(
      (checkin) => checkin.participant_id === participant.id,
    );

    return sum + totalDaysWithFullMeals(participantWeek, settings);
  }, 0);

  const stats: DashboardStats = {
    totalParticipants: participants.filter((participant) => participant.is_active).length,
    weeklyPoints,
    weeklyLeader: weeklyRanking[0]?.participantName ?? "Sem líder",
    weeklyWorkouts,
    weeklyMealDays,
  };

  const namedCounts = buildNamedCounts(participants, checkins, settings);

  return {
    stats,
    weeklyRanking,
    monthlyRanking,
    participantTable,
    evolution: buildEvolution(participants, checkins, settings),
    workoutsByParticipant: namedCounts.workouts,
    mealsByParticipant: namedCounts.meals,
  };
}


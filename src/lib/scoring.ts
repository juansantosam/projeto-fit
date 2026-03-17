import { BASE_CHECKIN_TYPES } from "@/lib/constants";
import { addDays, getDateRange, parseISODate, startOfMonth, startOfWeek, toDateInputValue } from "@/lib/date";
import {
  AppSettings,
  Checkin,
  DailyParticipantBoardItem,
  Participant,
  RankingRow,
} from "@/types";

function getPointsForDate(
  date: string,
  checkinsByDate: Map<string, Checkin[]>,
  settings: AppSettings,
) {
  const checkins = checkinsByDate.get(date) ?? [];
  return calculateDailyScore(checkins, settings);
}

export function groupByParticipant(checkins: Checkin[]): Map<string, Checkin[]> {
  const map = new Map<string, Checkin[]>();

  checkins.forEach((checkin) => {
    const current = map.get(checkin.participant_id) ?? [];
    current.push(checkin);
    map.set(checkin.participant_id, current);
  });

  return map;
}

export function groupByDate(checkins: Checkin[]): Map<string, Checkin[]> {
  const map = new Map<string, Checkin[]>();

  checkins.forEach((checkin) => {
    const current = map.get(checkin.checkin_date) ?? [];
    current.push(checkin);
    map.set(checkin.checkin_date, current);
  });

  return map;
}

export function consolidateMealComplete(checkins: Checkin[]): boolean {
  const mealTypes = ["breakfast", "lunch", "dinner"];

  return mealTypes.every((type) =>
    checkins.some((checkin) => checkin.type === type && checkin.status === "confirmed"),
  );
}

export function calculateDailyScore(checkins: Checkin[], settings: AppSettings) {
  const mealComplete = consolidateMealComplete(checkins);
  const workoutConfirmed = checkins.some(
    (checkin) => checkin.type === "workout" && checkin.status === "confirmed",
  );

  let points = 0;

  if (mealComplete) {
    points += settings.meal_day_points;
  }

  if (workoutConfirmed) {
    points += settings.workout_points;
  }

  return {
    points,
    mealComplete,
    workoutConfirmed,
  };
}

export function calculateCurrentStreak(
  checkins: Checkin[],
  settings: AppSettings,
  referenceDate = toDateInputValue(new Date()),
): number {
  if (checkins.length === 0) {
    return 0;
  }

  const byDate = groupByDate(checkins);
  const allDates = [...byDate.keys()].sort();
  const latestDate = allDates[allDates.length - 1];

  let cursor = referenceDate > latestDate ? latestDate : referenceDate;
  let streak = 0;

  while (true) {
    const dayCheckins = byDate.get(cursor) ?? [];
    const hasRecord = byDate.has(cursor);

    if (!hasRecord && streak === 0 && cursor > latestDate) {
      cursor = addDays(parseISODate(cursor), -1).toISOString().slice(0, 10);
      continue;
    }

    if (dayCheckins.length === 0) {
      break;
    }

    const { points } = calculateDailyScore(dayCheckins, settings);

    if (points <= 0) {
      break;
    }

    streak += 1;
    cursor = toDateInputValue(addDays(parseISODate(cursor), -1));
  }

  return streak;
}

export function calculateBestStreak(checkins: Checkin[], settings: AppSettings): number {
  if (checkins.length === 0) {
    return 0;
  }

  const byDate = groupByDate(checkins);
  const dates = [...byDate.keys()].sort();

  const start = parseISODate(dates[0]);
  const end = parseISODate(dates[dates.length - 1]);
  const range = getDateRange(start, end);

  let best = 0;
  let current = 0;

  range.forEach((date) => {
    const dayCheckins = byDate.get(date) ?? [];
    const { points } = calculateDailyScore(dayCheckins, settings);

    if (points > 0) {
      current += 1;
      best = Math.max(best, current);
      return;
    }

    current = 0;
  });

  return best;
}

export function totalDaysWithFullMeals(checkins: Checkin[], settings: AppSettings): number {
  const byDate = groupByDate(checkins);
  let total = 0;

  byDate.forEach((items) => {
    if (calculateDailyScore(items, settings).mealComplete) {
      total += 1;
    }
  });

  return total;
}

export function totalConfirmedWorkouts(checkins: Checkin[]): number {
  return checkins.filter(
    (checkin) => checkin.type === "workout" && checkin.status === "confirmed",
  ).length;
}

function buildRankingRow(
  participant: Participant,
  participantCheckins: Checkin[],
  settings: AppSettings,
): RankingRow {
  const byDate = groupByDate(participantCheckins);

  let points = 0;
  let mealDays = 0;
  let workouts = 0;

  byDate.forEach((items) => {
    const day = calculateDailyScore(items, settings);
    points += day.points;

    if (day.mealComplete) {
      mealDays += 1;
    }

    if (day.workoutConfirmed) {
      workouts += 1;
    }
  });

  return {
    participantId: participant.id,
    participantName: participant.name,
    points,
    mealDays,
    workouts,
    currentStreak: calculateCurrentStreak(participantCheckins, settings),
    bestStreak: calculateBestStreak(participantCheckins, settings),
  };
}

export function calculateRanking(
  participants: Participant[],
  checkins: Checkin[],
  settings: AppSettings,
): RankingRow[] {
  const byParticipant = groupByParticipant(checkins);

  return participants
    .map((participant) => {
      const participantCheckins = byParticipant.get(participant.id) ?? [];
      return buildRankingRow(participant, participantCheckins, settings);
    })
    .sort((a, b) => {
      if (b.points !== a.points) {
        return b.points - a.points;
      }

      if (b.mealDays !== a.mealDays) {
        return b.mealDays - a.mealDays;
      }

      if (b.workouts !== a.workouts) {
        return b.workouts - a.workouts;
      }

      return a.participantName.localeCompare(b.participantName);
    });
}

export function calculateWeeklyRanking(
  participants: Participant[],
  checkins: Checkin[],
  settings: AppSettings,
  referenceDate = new Date(),
): RankingRow[] {
  const startDate = toDateInputValue(startOfWeek(referenceDate));
  const anchor = settings.weekly_reset_anchor;
  const from = anchor && anchor > startDate ? anchor : startDate;
  const to = toDateInputValue(referenceDate);

  const filtered = checkins.filter(
    (checkin) => checkin.checkin_date >= from && checkin.checkin_date <= to,
  );

  return calculateRanking(participants, filtered, settings);
}

export function calculateMonthlyRanking(
  participants: Participant[],
  checkins: Checkin[],
  settings: AppSettings,
  referenceDate = new Date(),
): RankingRow[] {
  const from = toDateInputValue(startOfMonth(referenceDate));
  const to = toDateInputValue(referenceDate);

  const filtered = checkins.filter(
    (checkin) => checkin.checkin_date >= from && checkin.checkin_date <= to,
  );

  return calculateRanking(participants, filtered, settings);
}

export function buildDailyBoard(
  participantId: string,
  checkins: Checkin[],
  settings: AppSettings,
  days = 30,
): DailyParticipantBoardItem[] {
  const participantCheckins = checkins.filter(
    (checkin) => checkin.participant_id === participantId,
  );
  const byDate = groupByDate(participantCheckins);
  const range = getDateRange(addDays(new Date(), -days + 1), new Date());

  return range
    .map((date) => {
      const dayCheckins = byDate.get(date) ?? [];
      const entries: Partial<Record<string, Checkin>> = {};

      dayCheckins.forEach((checkin) => {
        entries[checkin.type] = checkin;
      });

      const day = calculateDailyScore(dayCheckins, settings);

      return {
        date,
        entries,
        mealComplete: day.mealComplete,
        workoutConfirmed: day.workoutConfirmed,
        points: day.points,
      };
    })
    .reverse();
}

export function buildEvolution(
  checkins: Checkin[],
  settings: AppSettings,
  days = 14,
): { date: string; points: number }[] {
  const byDate = groupByDate(checkins);
  const range = getDateRange(addDays(new Date(), -days + 1), new Date());

  return range.map((date) => {
    const dayCheckins = byDate.get(date) ?? [];
    const { points } = calculateDailyScore(dayCheckins, settings);

    return { date, points };
  });
}

export function getAllTypes(settings: AppSettings): string[] {
  const extra = settings.extra_types
    .map((type) => type.trim())
    .filter(Boolean)
    .filter((type) => !BASE_CHECKIN_TYPES.includes(type as (typeof BASE_CHECKIN_TYPES)[number]));

  return [...BASE_CHECKIN_TYPES, ...extra];
}

export function buildDateMap(checkins: Checkin[]): Map<string, Checkin[]> {
  return groupByDate(checkins);
}

export function getDateScore(
  date: string,
  checkinsByDate: Map<string, Checkin[]>,
  settings: AppSettings,
): number {
  return getPointsForDate(date, checkinsByDate, settings).points;
}

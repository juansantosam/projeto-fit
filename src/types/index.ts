export type BaseCheckinType = "breakfast" | "lunch" | "dinner" | "workout";

export type CheckinStatus = "confirmed" | "pending" | "failed" | "day_off";

export interface Participant {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  created_at: string;
}

export interface Checkin {
  id: string;
  participant_id: string;
  checkin_date: string;
  type: string;
  status: CheckinStatus;
  description: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppSettings {
  id: string;
  meal_day_points: number;
  workout_points: number;
  extra_types: string[];
  weekly_reset_anchor: string | null;
  created_at: string;
  updated_at: string;
}

export interface ParticipantWithStats extends Participant {
  weeklyPoints: number;
  monthlyPoints: number;
  totalWorkouts: number;
  totalMealDays: number;
  currentStreak: number;
  bestStreak: number;
}

export interface RankingRow {
  participantId: string;
  participantName: string;
  points: number;
  mealDays: number;
  workouts: number;
  currentStreak: number;
  bestStreak: number;
}

export interface DashboardStats {
  totalParticipants: number;
  weeklyPoints: number;
  weeklyLeader: string;
  weeklyWorkouts: number;
  weeklyMealDays: number;
}

export interface CheckinFilters {
  from?: string;
  to?: string;
  participantId?: string;
  type?: string;
  status?: CheckinStatus;
}

export interface DailyParticipantBoardItem {
  date: string;
  entries: Partial<Record<string, Checkin>>;
  mealComplete: boolean;
  workoutConfirmed: boolean;
  points: number;
}

export interface DailyEvolutionPoint {
  date: string;
  points: number;
}

export interface NamedCount {
  name: string;
  count: number;
}

import { addDays, toDateInputValue } from "@/lib/date";
import { AppSettings, Checkin, CheckinStatus, Participant } from "@/types";

const baseParticipants: Participant[] = [
  {
    id: "a7f2f4f0-40f7-4f51-b4ce-0f4fbb2f1001",
    name: "Juan",
    slug: "juan",
    is_active: true,
    created_at: "2026-01-01T08:00:00Z",
  },
  {
    id: "a7f2f4f0-40f7-4f51-b4ce-0f4fbb2f1002",
    name: "Arilson",
    slug: "arilson",
    is_active: true,
    created_at: "2026-01-01T08:00:00Z",
  },
  {
    id: "a7f2f4f0-40f7-4f51-b4ce-0f4fbb2f1003",
    name: "João",
    slug: "joao",
    is_active: true,
    created_at: "2026-01-01T08:00:00Z",
  },
  {
    id: "a7f2f4f0-40f7-4f51-b4ce-0f4fbb2f1004",
    name: "Joice",
    slug: "joice",
    is_active: true,
    created_at: "2026-01-01T08:00:00Z",
  },
  {
    id: "a7f2f4f0-40f7-4f51-b4ce-0f4fbb2f1005",
    name: "Eric",
    slug: "eric",
    is_active: true,
    created_at: "2026-01-01T08:00:00Z",
  },
  {
    id: "a7f2f4f0-40f7-4f51-b4ce-0f4fbb2f1006",
    name: "Rianna",
    slug: "rianna",
    is_active: true,
    created_at: "2026-01-01T08:00:00Z",
  },
];

const notes = [
  "esqueci de postar",
  "dia livre",
  "treino conta como futebol?",
  "marmita preparada",
  "hidratação boa hoje",
];

function createCheckin(
  participantId: string,
  day: string,
  type: string,
  status: CheckinStatus,
  description: string | null,
): Checkin {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  return {
    id,
    participant_id: participantId,
    checkin_date: day,
    type,
    status,
    description,
    image_url: null,
    created_at: now,
    updated_at: now,
  };
}

function generateCheckins(participants: Participant[]): Checkin[] {
  const result: Checkin[] = [];
  const today = new Date();

  for (let dayOffset = 0; dayOffset < 21; dayOffset += 1) {
    const day = toDateInputValue(addDays(today, -dayOffset));

    participants.forEach((participant, index) => {
      const base = dayOffset + index;
      const includeMeals = base % 5 !== 0;
      const includeWorkout = base % 3 !== 0;
      const mostlyConfirmed = base % 4 !== 0;

      if (includeMeals) {
        const mealStatus: CheckinStatus = mostlyConfirmed ? "confirmed" : "pending";
        result.push(
          createCheckin(
            participant.id,
            day,
            "breakfast",
            mealStatus,
            base % 9 === 0 ? notes[0] : null,
          ),
        );
        result.push(
          createCheckin(
            participant.id,
            day,
            "lunch",
            mealStatus,
            base % 11 === 0 ? notes[1] : null,
          ),
        );
        result.push(
          createCheckin(
            participant.id,
            day,
            "dinner",
            mostlyConfirmed ? "confirmed" : "failed",
            base % 7 === 0 ? notes[3] : null,
          ),
        );
      }

      if (includeWorkout) {
        result.push(
          createCheckin(
            participant.id,
            day,
            "workout",
            base % 6 === 0 ? "day_off" : "confirmed",
            base % 8 === 0 ? notes[2] : null,
          ),
        );
      }

      if (!includeMeals && !includeWorkout && base % 2 === 0) {
        result.push(
          createCheckin(participant.id, day, "workout", "day_off", notes[4]),
        );
      }
    });
  }

  return result;
}

export const mockParticipants = baseParticipants;

export const mockCheckins = generateCheckins(baseParticipants);

export const mockSettings: AppSettings = {
  id: "f3df7d8c-2b12-4b7d-8e11-9ed9e3b77f01",
  meal_day_points: 1,
  workout_points: 1,
  extra_types: [],
  weekly_reset_anchor: null,
  created_at: "2026-01-01T08:00:00Z",
  updated_at: "2026-01-01T08:00:00Z",
};

import { toDateInputValue } from "@/lib/date";
import { mockCheckins, mockParticipants, mockSettings } from "@/lib/mock-data";
import { slugify } from "@/lib/slug";
import { AppSettings, Checkin, CheckinFilters, Participant } from "@/types";

let participantsState: Participant[] = structuredClone(mockParticipants);
let checkinsState: Checkin[] = structuredClone(mockCheckins);
let settingsState: AppSettings = structuredClone(mockSettings);

function ensureUniqueSlug(name: string, ignoreId?: string): string {
  const base = slugify(name);
  const existing = new Set(
    participantsState
      .filter((participant) => participant.id !== ignoreId)
      .map((participant) => participant.slug),
  );

  if (!existing.has(base)) {
    return base;
  }

  let suffix = 2;
  let candidate = `${base}-${suffix}`;

  while (existing.has(candidate)) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }

  return candidate;
}

function assertUniqueCheckin(
  payload: Pick<Checkin, "participant_id" | "checkin_date" | "type">,
  ignoreId?: string,
) {
  const found = checkinsState.find(
    (item) =>
      item.id !== ignoreId &&
      item.participant_id === payload.participant_id &&
      item.checkin_date === payload.checkin_date &&
      item.type === payload.type,
  );

  if (found) {
    throw new Error("Já existe um registro desse tipo para este participante na data.");
  }
}

function sortCheckins(items: Checkin[]): Checkin[] {
  return [...items].sort((a, b) => {
    if (a.checkin_date === b.checkin_date) {
      return b.created_at.localeCompare(a.created_at);
    }

    return b.checkin_date.localeCompare(a.checkin_date);
  });
}

export const mockStore = {
  listParticipants(includeInactive = true): Participant[] {
    return [...participantsState]
      .filter((participant) => includeInactive || participant.is_active)
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  getParticipantBySlug(slug: string): Participant | null {
    return participantsState.find((participant) => participant.slug === slug) ?? null;
  },

  getParticipantById(id: string): Participant | null {
    return participantsState.find((participant) => participant.id === id) ?? null;
  },

  createParticipant(name: string): Participant {
    const now = new Date().toISOString();

    const participant: Participant = {
      id: crypto.randomUUID(),
      name: name.trim(),
      slug: ensureUniqueSlug(name.trim()),
      is_active: true,
      created_at: now,
    };

    participantsState = [...participantsState, participant];

    return participant;
  },

  updateParticipant(
    id: string,
    input: Partial<Pick<Participant, "name" | "is_active">>,
  ): Participant {
    const target = this.getParticipantById(id);

    if (!target) {
      throw new Error("Participante não encontrado.");
    }

    const nextName = input.name?.trim() || target.name;

    const updated: Participant = {
      ...target,
      name: nextName,
      slug: input.name ? ensureUniqueSlug(nextName, id) : target.slug,
      is_active:
        typeof input.is_active === "boolean" ? input.is_active : target.is_active,
    };

    participantsState = participantsState.map((participant) =>
      participant.id === id ? updated : participant,
    );

    return updated;
  },

  listCheckins(filters: CheckinFilters = {}): Checkin[] {
    const filtered = checkinsState.filter((checkin) => {
      if (filters.participantId && checkin.participant_id !== filters.participantId) {
        return false;
      }

      if (filters.type && checkin.type !== filters.type) {
        return false;
      }

      if (filters.status && checkin.status !== filters.status) {
        return false;
      }

      if (filters.from && checkin.checkin_date < filters.from) {
        return false;
      }

      if (filters.to && checkin.checkin_date > filters.to) {
        return false;
      }

      return true;
    });

    return sortCheckins(filtered);
  },

  listCheckinsByParticipant(participantId: string): Checkin[] {
    return sortCheckins(
      checkinsState.filter((checkin) => checkin.participant_id === participantId),
    );
  },

  getCheckinById(id: string): Checkin | null {
    return checkinsState.find((checkin) => checkin.id === id) ?? null;
  },

  createCheckin(
    input: Pick<
      Checkin,
      "participant_id" | "checkin_date" | "type" | "status" | "description" | "image_url"
    >,
  ): Checkin {
    assertUniqueCheckin(input);

    const now = new Date().toISOString();
    const checkin: Checkin = {
      id: crypto.randomUUID(),
      participant_id: input.participant_id,
      checkin_date: input.checkin_date,
      type: input.type,
      status: input.status,
      description: input.description,
      image_url: input.image_url,
      created_at: now,
      updated_at: now,
    };

    checkinsState = [checkin, ...checkinsState];

    return checkin;
  },

  updateCheckin(
    id: string,
    input: Partial<
      Pick<
        Checkin,
        "participant_id" | "checkin_date" | "type" | "status" | "description" | "image_url"
      >
    >,
  ): Checkin {
    const target = checkinsState.find((item) => item.id === id);

    if (!target) {
      throw new Error("Check-in não encontrado.");
    }

    const next: Checkin = {
      ...target,
      ...input,
      updated_at: new Date().toISOString(),
    };

    assertUniqueCheckin(next, id);

    checkinsState = checkinsState.map((item) => (item.id === id ? next : item));

    return next;
  },

  getSettings(): AppSettings {
    return structuredClone(settingsState);
  },

  updateSettings(input: Partial<AppSettings>): AppSettings {
    settingsState = {
      ...settingsState,
      ...input,
      updated_at: new Date().toISOString(),
    };

    return this.getSettings();
  },

  resetWeeklyRanking(): AppSettings {
    return this.updateSettings({ weekly_reset_anchor: toDateInputValue(new Date()) });
  },
};

import { toDateInputValue } from "@/lib/date";
import { env, isSupabaseConfigured } from "@/lib/env";
import { mockStore } from "@/lib/mock-store";
import { slugify } from "@/lib/slug";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { AppSettings, Checkin, CheckinFilters, CheckinStatus, Participant } from "@/types";

interface ParticipantRecord {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  created_at: string;
}

interface CheckinRecord {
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

interface AppSettingsRecord {
  id: string;
  meal_day_points: number;
  workout_points: number;
  extra_types: string[] | null;
  weekly_reset_anchor: string | null;
  created_at: string;
  updated_at: string;
}

export interface SaveCheckinInput {
  participant_id: string;
  checkin_date: string;
  type: string;
  status: CheckinStatus;
  description?: string | null;
  image_url?: string | null;
}

const defaultSettings = {
  meal_day_points: 1,
  workout_points: 1,
  extra_types: [] as string[],
  weekly_reset_anchor: null as string | null,
};

export function usingSupabase(): boolean {
  return isSupabaseConfigured;
}

function mapSettings(record: AppSettingsRecord): AppSettings {
  return {
    ...record,
    extra_types: record.extra_types ?? [],
  };
}

async function getOrCreateSettingsFromSupabase(): Promise<AppSettings> {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.getSettings();
  }

  const { data, error } = await supabase
    .from("app_settings")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (data) {
    return mapSettings(data as AppSettingsRecord);
  }

  const insertPayload = {
    id: crypto.randomUUID(),
    ...defaultSettings,
  };

  const { data: inserted, error: insertError } = await supabase
    .from("app_settings")
    .insert(insertPayload)
    .select("*")
    .single();

  if (insertError) {
    throw new Error(insertError.message);
  }

  return mapSettings(inserted as AppSettingsRecord);
}

export async function getParticipants(includeInactive = true): Promise<Participant[]> {
  if (!usingSupabase()) {
    return mockStore.listParticipants(includeInactive);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.listParticipants(includeInactive);
  }

  let query = supabase
    .from("participants")
    .select("*")
    .order("name", { ascending: true });

  if (!includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as ParticipantRecord[];
}

export async function getParticipantBySlug(slug: string): Promise<Participant | null> {
  if (!usingSupabase()) {
    return mockStore.getParticipantBySlug(slug);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.getParticipantBySlug(slug);
  }

  const { data, error } = await supabase
    .from("participants")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return (data as ParticipantRecord | null) ?? null;
}

export async function createParticipant(name: string): Promise<Participant> {
  if (!usingSupabase()) {
    return mockStore.createParticipant(name);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.createParticipant(name);
  }

  const { data, error } = await supabase
    .from("participants")
    .insert({
      id: crypto.randomUUID(),
      name: name.trim(),
      slug: slugify(name),
      is_active: true,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as ParticipantRecord;
}

export async function updateParticipant(
  id: string,
  input: Partial<Pick<Participant, "name" | "is_active">>,
): Promise<Participant> {
  if (!usingSupabase()) {
    return mockStore.updateParticipant(id, input);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.updateParticipant(id, input);
  }

  let payload: { name?: string; slug?: string; is_active?: boolean } = {
    ...input,
  };

  if (input.name) {
    payload = {
      ...payload,
      name: input.name.trim(),
      slug: slugify(input.name),
    };
  }

  const { data, error } = await supabase
    .from("participants")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as ParticipantRecord;
}

export async function getCheckins(filters: CheckinFilters = {}): Promise<Checkin[]> {
  if (!usingSupabase()) {
    return mockStore.listCheckins(filters);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.listCheckins(filters);
  }

  let query = supabase
    .from("checkins")
    .select("*")
    .order("checkin_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters.participantId) {
    query = query.eq("participant_id", filters.participantId);
  }

  if (filters.type) {
    query = query.eq("type", filters.type);
  }

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.from) {
    query = query.gte("checkin_date", filters.from);
  }

  if (filters.to) {
    query = query.lte("checkin_date", filters.to);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as CheckinRecord[];
}

export async function getCheckinsByParticipant(participantId: string): Promise<Checkin[]> {
  return getCheckins({ participantId });
}

export async function getCheckinById(id: string): Promise<Checkin | null> {
  if (!usingSupabase()) {
    return mockStore.getCheckinById(id);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.getCheckinById(id);
  }

  const { data, error } = await supabase
    .from("checkins")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return (data as CheckinRecord | null) ?? null;
}

export async function createCheckin(input: SaveCheckinInput): Promise<Checkin> {
  const payload = {
    participant_id: input.participant_id,
    checkin_date: input.checkin_date,
    type: input.type,
    status: input.status,
    description: input.description ?? null,
    image_url: input.image_url ?? null,
  };

  if (!usingSupabase()) {
    return mockStore.createCheckin(payload);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.createCheckin(payload);
  }

  const { data, error } = await supabase
    .from("checkins")
    .insert({
      id: crypto.randomUUID(),
      ...payload,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Já existe esse tipo de registro para o dia selecionado.");
    }

    throw new Error(error.message);
  }

  return data as CheckinRecord;
}

export async function updateCheckin(
  id: string,
  input: Partial<SaveCheckinInput>,
): Promise<Checkin> {
  const payload = {
    participant_id: input.participant_id,
    checkin_date: input.checkin_date,
    type: input.type,
    status: input.status,
    description: input.description,
    image_url: input.image_url,
  };

  if (!usingSupabase()) {
    return mockStore.updateCheckin(id, payload);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.updateCheckin(id, payload);
  }

  const { data, error } = await supabase
    .from("checkins")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Já existe esse tipo de registro para o dia selecionado.");
    }

    throw new Error(error.message);
  }

  return data as CheckinRecord;
}

export async function getSettings(): Promise<AppSettings> {
  if (!usingSupabase()) {
    return mockStore.getSettings();
  }

  return getOrCreateSettingsFromSupabase();
}

export async function updateSettings(
  input: Partial<Pick<AppSettings, "meal_day_points" | "workout_points" | "extra_types">>,
): Promise<AppSettings> {
  if (!usingSupabase()) {
    return mockStore.updateSettings(input);
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.updateSettings(input);
  }

  const current = await getOrCreateSettingsFromSupabase();

  const { data, error } = await supabase
    .from("app_settings")
    .update({
      meal_day_points: input.meal_day_points,
      workout_points: input.workout_points,
      extra_types: input.extra_types,
      updated_at: new Date().toISOString(),
    })
    .eq("id", current.id)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapSettings(data as AppSettingsRecord);
}

export async function resetWeeklyRanking(): Promise<AppSettings> {
  const anchor = toDateInputValue(new Date());

  if (!usingSupabase()) {
    return mockStore.updateSettings({ weekly_reset_anchor: anchor });
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return mockStore.updateSettings({ weekly_reset_anchor: anchor });
  }

  const current = await getOrCreateSettingsFromSupabase();

  const { data, error } = await supabase
    .from("app_settings")
    .update({
      weekly_reset_anchor: anchor,
      updated_at: new Date().toISOString(),
    })
    .eq("id", current.id)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapSettings(data as AppSettingsRecord);
}

export async function uploadCheckinImage(input: {
  fileName: string;
  fileType: string;
  bytes: ArrayBuffer;
  participantId: string;
  date: string;
}): Promise<string> {
  if (!usingSupabase()) {
    throw new Error("Upload disponível apenas com Supabase configurado.");
  }

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    throw new Error("Cliente Supabase indisponível.");
  }

  const extension = input.fileName.split(".").pop() || "jpg";
  const path = `${input.participantId}/${input.date}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(env.checkinBucket)
    .upload(path, Buffer.from(input.bytes), {
      contentType: input.fileType,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(env.checkinBucket).getPublicUrl(path);

  return data.publicUrl;
}

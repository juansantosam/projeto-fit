import { BaseCheckinType, CheckinStatus } from "@/types";

export const BASE_CHECKIN_TYPES: BaseCheckinType[] = [
  "breakfast",
  "lunch",
  "dinner",
  "workout",
];

export const TYPE_LABELS: Record<string, string> = {
  breakfast: "Café da manhã",
  lunch: "Almoço",
  dinner: "Jantar",
  workout: "Treino",
};

export const STATUS_LABELS: Record<CheckinStatus, string> = {
  confirmed: "Confirmado",
  pending: "Pendente",
  failed: "Falhou",
  day_off: "Folga",
};

export const STATUS_COLORS: Record<CheckinStatus, string> = {
  confirmed: "bg-emerald-100 text-emerald-700",
  pending: "bg-amber-100 text-amber-700",
  failed: "bg-rose-100 text-rose-700",
  day_off: "bg-slate-200 text-slate-700",
};

export const MOCK_AVATAR_COLORS = [
  "bg-teal-200 text-teal-800",
  "bg-sky-200 text-sky-800",
  "bg-orange-200 text-orange-800",
  "bg-cyan-200 text-cyan-800",
  "bg-lime-200 text-lime-800",
  "bg-amber-200 text-amber-800",
];

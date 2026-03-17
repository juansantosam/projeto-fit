"use client";

import { CheckinStatus, Participant } from "@/types";

interface FiltersBarProps {
  from: string;
  to: string;
  participantId: string;
  type: string;
  status: string;
  lockedParticipantId?: string;
  participants: Participant[];
  types: string[];
  onChange: (next: {
    from: string;
    to: string;
    participantId: string;
    type: string;
    status: string;
  }) => void;
}

const statusOptions: Array<{ value: "" | CheckinStatus; label: string }> = [
  { value: "", label: "Todos os status" },
  { value: "confirmed", label: "Confirmado" },
  { value: "pending", label: "Pendente" },
  { value: "failed", label: "Falhou" },
  { value: "day_off", label: "Folga" },
];

export function FiltersBar({
  from,
  to,
  participantId,
  type,
  status,
  lockedParticipantId,
  participants,
  types,
  onChange,
}: FiltersBarProps) {
  const selectedParticipant =
    participants.find((participant) => participant.id === (lockedParticipantId ?? participantId)) ?? null;

  return (
    <section
      className={`grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${
        lockedParticipantId ? "md:grid-cols-4" : "md:grid-cols-5"
      }`}
    >
      <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
        De
        <input
          type="date"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
          value={from}
          onChange={(event) => onChange({ from: event.target.value, to, participantId, type, status })}
        />
      </label>

      <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
        Até
        <input
          type="date"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
          value={to}
          onChange={(event) => onChange({ from, to: event.target.value, participantId, type, status })}
        />
      </label>

      {!lockedParticipantId ? (
        <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
          Participante
          <select
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
            value={participantId}
            onChange={(event) => onChange({ from, to, participantId: event.target.value, type, status })}
          >
            <option value="">Todos</option>
            {participants.map((participant) => (
              <option key={participant.id} value={participant.id}>
                {participant.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
          Participante
          <input
            type="text"
            value={selectedParticipant?.name ?? "Seu perfil"}
            readOnly
            className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700"
          />
        </label>
      )}

      <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
        Tipo
        <select
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
          value={type}
          onChange={(event) => onChange({ from, to, participantId, type: event.target.value, status })}
        >
          <option value="">Todos</option>
          {types.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
        Status
        <select
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
          value={status}
          onChange={(event) => onChange({ from, to, participantId, type, status: event.target.value })}
        >
          {statusOptions.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}

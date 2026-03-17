"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckinForm } from "@/components/forms/CheckinForm";
import { FiltersBar } from "@/components/checkins/FiltersBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TYPE_LABELS } from "@/lib/constants";
import { addDays, toDateInputValue } from "@/lib/date";
import { Checkin, Participant } from "@/types";

interface CheckinsManagerProps {
  participants: Participant[];
  checkins: Checkin[];
  types: string[];
  lockedParticipantId?: string;
  canEditAll?: boolean;
}

function typeLabel(type: string): string {
  return TYPE_LABELS[type] ?? type;
}

export function CheckinsManager({
  participants,
  checkins,
  types,
  lockedParticipantId,
  canEditAll,
}: CheckinsManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<Checkin | null>(null);
  const [filters, setFilters] = useState({
    from: toDateInputValue(addDays(new Date(), -14)),
    to: toDateInputValue(new Date()),
    participantId: lockedParticipantId ?? "",
    type: "",
    status: "",
  });

  const participantMap = useMemo(() => {
    return new Map(participants.map((participant) => [participant.id, participant.name]));
  }, [participants]);

  const filtered = useMemo(() => {
    return checkins.filter((checkin) => {
      if (filters.from && checkin.checkin_date < filters.from) {
        return false;
      }

      if (filters.to && checkin.checkin_date > filters.to) {
        return false;
      }

      if (lockedParticipantId && checkin.participant_id !== lockedParticipantId) {
        return false;
      }

      if (!lockedParticipantId && filters.participantId && checkin.participant_id !== filters.participantId) {
        return false;
      }

      if (filters.type && checkin.type !== filters.type) {
        return false;
      }

      if (filters.status && checkin.status !== filters.status) {
        return false;
      }

      return true;
    });
  }, [checkins, filters, lockedParticipantId]);

  async function saveCheckin(payload: {
    participant_id: string;
    checkin_date: string;
    type: string;
    status: "confirmed" | "pending" | "failed" | "day_off";
    description: string | null;
    image_url: string | null;
  }) {
    const endpoint = editing ? `/api/checkins/${editing.id}` : "/api/checkins";
    const method = editing ? "PATCH" : "POST";

    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        participant_id: lockedParticipantId ?? payload.participant_id,
      }),
    });

    const json = (await response.json()) as { error?: string };

    if (!response.ok) {
      throw new Error(json.error ?? "Não foi possível salvar o check-in.");
    }

    setEditing(null);
    router.refresh();
  }

  return (
    <section className="space-y-4">
      <CheckinForm
        participants={participants}
        types={types}
        lockedParticipantId={lockedParticipantId}
        canEditAll={canEditAll}
        initial={editing}
        onSubmit={saveCheckin}
        onCancel={editing ? () => setEditing(null) : undefined}
      />

      <FiltersBar
        {...filters}
        participants={participants}
        types={types}
        lockedParticipantId={lockedParticipantId}
        onChange={(next) =>
          setFilters({
            ...next,
            participantId: lockedParticipantId ?? next.participantId,
          })}
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Histórico de check-ins</h3>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {filtered.length} registro(s)
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Nenhum check-in encontrado"
            description="Ajuste os filtros ou registre um novo check-in para começar."
          />
        ) : (
          <div className="space-y-2">
            <div className="space-y-2 md:hidden">
              {filtered.map((checkin) => (
                <article key={checkin.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {participantMap.get(checkin.participant_id) ?? "Participante"}
                      </p>
                      <p className="text-xs text-slate-600">
                        {checkin.checkin_date} · {typeLabel(checkin.type)}
                      </p>
                    </div>
                    <StatusBadge status={checkin.status} />
                  </div>

                  <div className="mt-2 text-sm text-slate-700">
                    {checkin.description ?? "Sem observacao"}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    {checkin.image_url ? (
                      <a
                        href={checkin.image_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-sky-700 hover:text-sky-900"
                      >
                        Ver foto
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">Sem foto</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditing(checkin)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Editar
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
              <table className="w-full min-w-[980px] border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
                    <th className="px-3 py-2">Data</th>
                    <th className="px-3 py-2">Participante</th>
                    <th className="px-3 py-2">Tipo</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Descrição</th>
                    <th className="px-3 py-2">Foto</th>
                    <th className="px-3 py-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((checkin) => (
                    <tr key={checkin.id} className="border-t border-slate-200">
                      <td className="px-3 py-2 text-slate-700">{checkin.checkin_date}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        {participantMap.get(checkin.participant_id) ?? "Participante"}
                      </td>
                      <td className="px-3 py-2 text-slate-700">{typeLabel(checkin.type)}</td>
                      <td className="px-3 py-2">
                        <StatusBadge status={checkin.status} />
                      </td>
                      <td className="px-3 py-2 text-slate-600">{checkin.description ?? "-"}</td>
                      <td className="px-3 py-2">
                        {checkin.image_url ? (
                          <a
                            href={checkin.image_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-sky-700 hover:text-sky-900"
                          >
                            Ver foto
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">Sem foto</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => setEditing(checkin)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

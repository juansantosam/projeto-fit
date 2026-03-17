"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ParticipantForm } from "@/components/forms/ParticipantForm";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { MOCK_AVATAR_COLORS } from "@/lib/constants";
import { getInitials } from "@/lib/ui";
import { Participant } from "@/types";

interface ParticipantsManagerProps {
  participants: Participant[];
}

export function ParticipantsManager({ participants }: ParticipantsManagerProps) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Participant | null>(null);
  const [toggleTarget, setToggleTarget] = useState<Participant | null>(null);
  const [busy, setBusy] = useState(false);

  const sorted = useMemo(
    () => [...participants].sort((a, b) => a.name.localeCompare(b.name)),
    [participants],
  );

  async function handleCreate(payload: { name: string; is_active: boolean }) {
    const response = await fetch("/api/participants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = (await response.json()) as { error?: string };

    if (!response.ok) {
      throw new Error(json.error ?? "Não foi possível criar participante.");
    }

    setCreating(false);
    router.refresh();
  }

  async function handleUpdate(payload: { name: string; is_active: boolean }) {
    if (!editing) {
      return;
    }

    const response = await fetch(`/api/participants/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = (await response.json()) as { error?: string };

    if (!response.ok) {
      throw new Error(json.error ?? "Não foi possível atualizar participante.");
    }

    setEditing(null);
    router.refresh();
  }

  async function handleToggle() {
    if (!toggleTarget) {
      return;
    }

    try {
      setBusy(true);
      const response = await fetch(`/api/participants/${toggleTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !toggleTarget.is_active }),
      });

      const json = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(json.error ?? "Não foi possível alterar status.");
      }

      setToggleTarget(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Cadastro de participantes</h3>
          <p className="text-sm text-slate-500">Crie, edite e ative/desative participantes do desafio.</p>
        </div>

        <button
          type="button"
          onClick={() => setCreating(true)}
          className="w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 sm:w-auto"
        >
          Novo participante
        </button>
      </div>

      <div className="space-y-2 md:hidden">
        {sorted.map((participant, index) => (
          <article key={participant.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                  MOCK_AVATAR_COLORS[index % MOCK_AVATAR_COLORS.length]
                }`}
              >
                {getInitials(participant.name)}
              </span>
              <div>
                <p className="font-semibold text-slate-900">{participant.name}</p>
                <p className="text-xs text-slate-500">{participant.slug}</p>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
              <span
                className={`rounded-full px-2 py-1 text-xs font-semibold ${
                  participant.is_active
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {participant.is_active ? "Ativo" : "Inativo"}
              </span>
              <span>{participant.created_at.slice(0, 10)}</span>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(participant)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => setToggleTarget(participant)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {participant.is_active ? "Desativar" : "Ativar"}
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <th className="px-3 py-2">Participante</th>
              <th className="px-3 py-2">Slug</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Criado em</th>
              <th className="px-3 py-2">Ações</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((participant, index) => (
              <tr key={participant.id} className="border-t border-slate-200">
                <td className="px-3 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                        MOCK_AVATAR_COLORS[index % MOCK_AVATAR_COLORS.length]
                      }`}
                    >
                      {getInitials(participant.name)}
                    </span>
                    <span className="font-semibold text-slate-900">{participant.name}</span>
                  </div>
                </td>
                <td className="px-3 py-3 text-slate-600">{participant.slug}</td>
                <td className="px-3 py-3">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      participant.is_active
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {participant.is_active ? "Ativo" : "Inativo"}
                  </span>
                </td>
                <td className="px-3 py-3 text-slate-600">{participant.created_at.slice(0, 10)}</td>
                <td className="px-3 py-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(participant)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setToggleTarget(participant)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {participant.is_active ? "Desativar" : "Ativar"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(creating || editing) && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl">
            <ParticipantForm
              initial={editing}
              onSubmit={editing ? handleUpdate : handleCreate}
              onCancel={() => {
                setCreating(false);
                setEditing(null);
              }}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.is_active ? "Desativar participante" : "Ativar participante"}
        description={
          toggleTarget?.is_active
            ? "O participante ficará fora dos filtros padrão, mas os dados históricos permanecem."
            : "O participante voltará a aparecer normalmente no painel."
        }
        confirmLabel={toggleTarget?.is_active ? "Desativar" : "Ativar"}
        onCancel={() => setToggleTarget(null)}
        onConfirm={handleToggle}
        loading={busy}
      />
    </section>
  );
}

"use client";

import { FormEvent, useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { AppSettings } from "@/types";

interface AdminSettingsFormProps {
  settings: AppSettings;
  usingSupabase: boolean;
}

export function AdminSettingsForm({ settings, usingSupabase }: AdminSettingsFormProps) {
  const [mealPoints, setMealPoints] = useState(settings.meal_day_points);
  const [workoutPoints, setWorkoutPoints] = useState(settings.workout_points);
  const [extraTypes, setExtraTypes] = useState(settings.extra_types.join(", "));
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    try {
      setSaving(true);
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meal_day_points: Number(mealPoints),
          workout_points: Number(workoutPoints),
          extra_types: extraTypes
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        }),
      });

      const json = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(json.error ?? "Não foi possível salvar configurações.");
      }

      setMessage("Configurações salvas com sucesso.");
    } catch (saveError) {
      const details =
        saveError instanceof Error ? saveError.message : "Falha ao salvar configurações.";
      setError(details);
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setError(null);
    setMessage(null);

    try {
      setSaving(true);
      const response = await fetch("/api/settings/reset-weekly", {
        method: "POST",
      });

      const json = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(json.error ?? "Não foi possível resetar ranking semanal.");
      }

      setMessage("Ranking semanal resetado para hoje.");
      setResetOpen(false);
    } catch (resetError) {
      const details =
        resetError instanceof Error ? resetError.message : "Falha ao resetar ranking.";
      setError(details);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">Regras de pontuação</h3>
        <p className="text-sm text-slate-500">
          Ajuste a lógica sem alterar código. Modo atual: {usingSupabase ? "Supabase" : "Mock local"}.
        </p>
      </div>

      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">
            Pontos por alimentação completa
            <input
              type="number"
              min={0}
              value={mealPoints}
              onChange={(event) => setMealPoints(Number(event.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>

          <label className="text-sm font-semibold text-slate-700">
            Pontos por treino confirmado
            <input
              type="number"
              min={0}
              value={workoutPoints}
              onChange={(event) => setWorkoutPoints(Number(event.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
        </div>

        <label className="block text-sm font-semibold text-slate-700">
          Tipos extras (separados por vírgula)
          <input
            type="text"
            value={extraTypes}
            onChange={(event) => setExtraTypes(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            placeholder="Ex.: mobilidade, água"
          />
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {saving ? "Salvando..." : "Salvar regras"}
          </button>

          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="rounded-xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
            disabled={saving}
          >
            Resetar ranking semanal
          </button>
        </div>
      </form>

      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <ConfirmDialog
        open={resetOpen}
        title="Resetar ranking semanal"
        description="Isso move o início da semana para hoje nas métricas do ranking. O histórico de check-ins não é apagado."
        confirmLabel="Resetar agora"
        onCancel={() => setResetOpen(false)}
        onConfirm={handleReset}
        loading={saving}
      />
    </section>
  );
}

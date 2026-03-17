"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { STATUS_LABELS, TYPE_LABELS } from "@/lib/constants";
import { toDateInputValue } from "@/lib/date";
import { Checkin, CheckinStatus, Participant } from "@/types";

interface CheckinFormPayload {
  participant_id: string;
  checkin_date: string;
  type: string;
  status: CheckinStatus;
  description: string | null;
  image_url: string | null;
}

interface CheckinFormProps {
  participants: Participant[];
  types: string[];
  lockedParticipantId?: string;
  canEditAll?: boolean;
  initial?: Checkin | null;
  onSubmit: (payload: CheckinFormPayload) => Promise<void>;
  onCancel?: () => void;
}

const hasSupabaseConfig =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

function getTypeLabel(type: string): string {
  return TYPE_LABELS[type] ?? type;
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Falha ao converter imagem."));
    reader.readAsDataURL(file);
  });
}

export function CheckinForm({
  participants,
  types,
  lockedParticipantId,
  canEditAll,
  initial,
  onSubmit,
  onCancel,
}: CheckinFormProps) {
  const [participantId, setParticipantId] = useState(
    lockedParticipantId ?? initial?.participant_id ?? participants[0]?.id ?? "",
  );
  const [checkinDate, setCheckinDate] = useState(
    initial?.checkin_date ?? toDateInputValue(new Date()),
  );
  const [type, setType] = useState(initial?.type ?? types[0] ?? "breakfast");
  const [status, setStatus] = useState<CheckinStatus>(initial?.status ?? "confirmed");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(initial?.image_url ?? "");
  const [removeCurrentImage, setRemoveCurrentImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const statusOptions = useMemo(
    () => Object.keys(STATUS_LABELS) as CheckinStatus[],
    [],
  );
  const selectedParticipant =
    participants.find((participant) => participant.id === participantId) ?? null;

  useEffect(() => {
    if (lockedParticipantId) {
      setParticipantId(lockedParticipantId);
    }
  }, [lockedParticipantId]);

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleImageChange(file: File | null) {
    if (!file) {
      return;
    }

    if (previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setRemoveCurrentImage(false);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function uploadIfNeeded(): Promise<string | null> {
    const effectiveParticipantId = lockedParticipantId ?? participantId;

    if (!selectedFile) {
      if (removeCurrentImage) {
        return null;
      }

      return initial?.image_url ?? null;
    }

    if (!hasSupabaseConfig) {
      return fileToDataUrl(selectedFile);
    }

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("participant_id", effectiveParticipantId);
    formData.append("checkin_date", checkinDate);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const json = (await response.json()) as { url?: string; error?: string };

    if (!response.ok || !json.url) {
      throw new Error(json.error ?? "Falha no upload da imagem.");
    }

    return json.url;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!participantId) {
      setError("Selecione um participante.");
      return;
    }

    try {
      setSaving(true);

      const imageUrl = await uploadIfNeeded();

      await onSubmit({
        participant_id: lockedParticipantId ?? participantId,
        checkin_date: checkinDate,
        type,
        status,
        description: description.trim() || null,
        image_url: imageUrl,
      });

      if (!initial) {
        setDescription("");
        setStatus("confirmed");
        setType(types[0] ?? "breakfast");
        setSelectedFile(null);
        setPreviewUrl("");
      }
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível salvar o check-in.";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">
        {initial ? "Editar check-in" : "Novo check-in"}
      </h3>

      {canEditAll && !lockedParticipantId ? (
        <p className="text-xs text-slate-500">
          Modo admin: voce pode selecionar qualquer participante.
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {lockedParticipantId ? (
          <label className="text-sm font-semibold text-slate-700">
            Participante
            <input
              type="text"
              value={selectedParticipant?.name ?? "Seu perfil"}
              readOnly
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-700"
            />
          </label>
        ) : (
          <label className="text-sm font-semibold text-slate-700">
            Participante
            <select
              value={participantId}
              onChange={(event) => setParticipantId(event.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
              required
            >
              {participants.map((participant) => (
                <option key={participant.id} value={participant.id}>
                  {participant.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="text-sm font-semibold text-slate-700">
          Data
          <input
            type="date"
            value={checkinDate}
            onChange={(event) => setCheckinDate(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
            required
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">
          Tipo
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
            required
          >
            {types.map((item) => (
              <option key={item} value={item}>
                {getTypeLabel(item)}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-semibold text-slate-700">
          Status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as CheckinStatus)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
            required
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {STATUS_LABELS[option]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block text-sm font-semibold text-slate-700">
        Descrição / observação
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
          placeholder="Ex.: treino conta como futebol?"
        />
      </label>

      <label className="block text-sm font-semibold text-slate-700">
        Foto opcional
        <input
          type="file"
          accept="image/*"
          onChange={(event) => handleImageChange(event.target.files?.[0] ?? null)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
        />
      </label>

      {previewUrl ? (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          {/* Preview local/base64/URL dinâmica. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-56 w-full rounded-lg object-cover"
          />
          <button
            type="button"
            onClick={() => {
              if (previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(previewUrl);
              }

              setSelectedFile(null);
              setPreviewUrl("");
              setRemoveCurrentImage(true);
            }}
            className="text-sm font-semibold text-rose-600 hover:text-rose-700"
          >
            Remover imagem
          </button>
        </div>
      ) : null}

      {!hasSupabaseConfig ? (
        <p className="text-xs text-slate-500">
          Sem Supabase configurado, a foto é salva localmente em base64 para o modo de demonstração.
        </p>
      ) : null}

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Salvar check-in"}
        </button>

        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancelar
          </button>
        ) : null}
      </div>
    </form>
  );
}

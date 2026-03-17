import { ParticipantSummaryCard } from "@/components/participants/ParticipantSummaryCard";
import { ParticipantsManager } from "@/components/participants/ParticipantsManager";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireServerSession } from "@/lib/auth-server";
import { buildDashboardBundle } from "@/lib/dashboard";
import { getCheckins, getParticipants, getSettings } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function ParticipantsPage() {
  const session = await requireServerSession();

  const [participants, checkins, settings] = await Promise.all([
    getParticipants(true),
    getCheckins(),
    getSettings(),
  ]);

  const dashboard = buildDashboardBundle(
    participants.filter((participant) => participant.is_active),
    checkins,
    settings,
  );

  return (
    <div className="space-y-4">
      {dashboard.participantTable.length === 0 ? (
        <EmptyState
          title="Nenhum participante ativo"
          description="Cadastre pelo menos um participante para visualizar o painel desta secao."
        />
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {dashboard.participantTable.map((participant, index) => (
            <ParticipantSummaryCard
              key={participant.id}
              participant={participant}
              index={index}
            />
          ))}
        </section>
      )}

      {session.isAdmin ? (
        <ParticipantsManager participants={participants} />
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-sm">
          Apenas administradores podem cadastrar e editar participantes.
        </section>
      )}
    </div>
  );
}

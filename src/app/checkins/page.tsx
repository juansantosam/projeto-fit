import { CheckinsManager } from "@/components/checkins/CheckinsManager";
import { requireServerSession } from "@/lib/auth-server";
import { getCheckins, getParticipants, getSettings } from "@/lib/repository";
import { getAllTypes } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export default async function CheckinsPage() {
  const session = await requireServerSession();

  const [participants, checkins, settings] = await Promise.all([
    getParticipants(false),
    session.isAdmin ? getCheckins() : getCheckins({ participantId: session.participantId }),
    getSettings(),
  ]);

  const currentParticipant = participants.find(
    (participant) => participant.id === session.participantId,
  );

  const allowedParticipants = session.isAdmin
    ? participants
    : currentParticipant
      ? [currentParticipant]
      : [];

  return (
    <CheckinsManager
      participants={allowedParticipants}
      checkins={checkins}
      types={getAllTypes(settings)}
      lockedParticipantId={session.isAdmin ? undefined : session.participantId}
      canEditAll={session.isAdmin}
    />
  );
}

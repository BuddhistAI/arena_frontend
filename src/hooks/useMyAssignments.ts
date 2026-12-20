import { useAuth } from "../auth/use-auth-hook";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { useArenaChallenges } from "./useArenaChallenges";
import { useCurrentUser } from "./useUsers";

// Where an evaluator goes to vote in an Arena Challenge. `start=1` opens its
// first (or next) preset question at once, instead of an empty page.
export const arenaVoteLink = (arenaChallengeId: string) =>
  `/arena?${new URLSearchParams({ arena: arenaChallengeId, start: "1" })}`;

// The Live Arena Challenges an admin assigned the signed-in user to: those
// restricted to their Arena Evaluators that the user may battle in. Admins
// may battle in every one, so none of them is "assigned" to an admin.
// `known` is false until the user's role and the list have loaded.
export const useMyAssignments = () => {
  const { isAuthenticated, currentUser } = useAuth();
  const challenges = useArenaChallenges();
  const me = useCurrentUser();
  const role = me.data?.data?.role;
  const isAdmin = role === "admin";
  const known = isAuthenticated && challenges.isSuccess && role !== undefined;
  const assignments: ArenaChallenge[] =
    known && !isAdmin
      ? (challenges.data ?? []).filter(
          (challenge) => challenge.status === "live" && challenge.access === "evaluators" && challenge.can_battle
        )
      : [];
  return { known, isAdmin, assignments, email: currentUser?.email ?? null };
};

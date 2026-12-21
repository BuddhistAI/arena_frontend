import { useAuth } from "../auth/use-auth-hook";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { useArenaChallenges } from "./useArenaChallenges";
import { useCreatedByMe } from "./useCreatedByMe";
import { useCurrentUser } from "./useUsers";

// Where an evaluator goes to vote in an Arena Challenge. `start=1` opens its
// first (or next) preset question at once, instead of an empty page.
export const arenaVoteLink = (arenaChallengeId: string) =>
  `/arena?${new URLSearchParams({ arena: arenaChallengeId, start: "1" })}`;

// The Live Arena Challenges an admin assigned the signed-in user to: those
// restricted to their Arena Evaluators that the user may battle in. Admins
// may battle in every one, so none of them is "assigned" to an admin.
// `known` is false until the user's role and the list have loaded;
// `failed` is true when one of them could not be loaded.
// What is left to do: not finished, and not the person's own evaluation
// (published by them, or by someone else for them: `ownArenas`, the arenas
// of their latest evaluations). Known limit: an evaluation where graders type
// their own texts (no preset questions) has no end, so it always counts.
export const leftToGrade = (assignments: ArenaChallenge[], userId: string | undefined, ownArenas: ReadonlySet<string> = new Set()) =>
  assignments.filter((challenge) =>
    challenge.created_by !== userId && !ownArenas.has(challenge.id) &&
    !(challenge.question_count > 0 && challenge.questions_done >= challenge.question_count));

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
  // The list could not be loaded: say nothing rather than "none".
  const failed = isAuthenticated && (challenges.isError || me.isError);
  // Asked only when there is something to check it against.
  const created = useCreatedByMe(known && assignments.length > 0);
  const ownArenas = new Set((created.data?.items ?? []).flatMap((evaluation) => evaluation.arena_id ? [evaluation.arena_id] : []));
  // Count only once the person's own list has answered (or failed), so the
  // numbers do not change twice; after a failure, their own are not left out.
  const settled = assignments.length === 0 || created.isSuccess || created.isError;
  const toGrade = settled ? leftToGrade(assignments, currentUser?.id, ownArenas) : [];
  return { known, failed, isAdmin, assignments, toGrade, email: currentUser?.email ?? null };
};

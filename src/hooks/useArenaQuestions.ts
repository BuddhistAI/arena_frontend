import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { arenaQuestionsApi } from "../api/arenaQuestions";
import { arenaChallengeKeys } from "./useArenaChallenges";

export const arenaQuestionKeys = {
  all: ["arenaQuestions"] as const,
  of: (arenaChallengeId: string) => [...arenaQuestionKeys.all, arenaChallengeId] as const,
};

// One Arena Challenge's preset questions, with their Battles and Votes.
export const useArenaQuestions = (arenaChallengeId: string, enabled = true) =>
  useQuery({
    queryKey: arenaQuestionKeys.of(arenaChallengeId),
    queryFn: () => arenaQuestionsApi.list(arenaChallengeId),
    enabled,
    retry: false,
  });

// A change refreshes the questions and the Arena Challenges, whose
// question_count decides whether users type the input text.
const useQuestionMutation = <TVariables, TResult>(
  arenaChallengeId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    retry: false,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: arenaQuestionKeys.of(arenaChallengeId) });
      queryClient.invalidateQueries({ queryKey: arenaChallengeKeys.all });
    },
  });
};

export const useAddArenaQuestions = (arenaChallengeId: string) =>
  useQuestionMutation(arenaChallengeId, (texts: string[]) =>
    arenaQuestionsApi.add(arenaChallengeId, texts)
  );

export const useRemoveArenaQuestion = (arenaChallengeId: string) =>
  useQuestionMutation(arenaChallengeId, (questionId: string) =>
    arenaQuestionsApi.remove(arenaChallengeId, questionId)
  );

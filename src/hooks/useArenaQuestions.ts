import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { arenaQuestionsApi } from "../api/arenaQuestions";
import { arenaChallengeKeys } from "./useArenaChallenges";
import { isTranslating } from "../types/arenaQuestion";

// While questions are being translated, how often the list is asked again.
const TRANSLATION_POLL_MS = 3000;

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
    refetchInterval: (query) =>
      query.state.data?.some(isTranslating) ? TRANSLATION_POLL_MS : false,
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

export const useTranslateMissingQuestions = (arenaChallengeId: string) =>
  useQuestionMutation<void, { translating: number }>(arenaChallengeId, () =>
    arenaQuestionsApi.translateMissing(arenaChallengeId)
  );

export const useSetQuestionEnglish = (arenaChallengeId: string) =>
  useQuestionMutation(arenaChallengeId, ({ id, textEn }: { id: string; textEn: string }) =>
    arenaQuestionsApi.setEnglish(arenaChallengeId, id, textEn)
  );

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LockKeyhole, UserPlus, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/use-auth-hook";
import { contributionsApi } from "../../api/contributions";
import type { ManagedEvaluation } from "../../types/contributions";
import { EmptyState, QueryState } from "../platform/PlatformUI";
import { Field, FormFeedback, SubmitButton } from "./FormUI";
import { formStyles } from "./formUtils";

export default function TeamPanel({
  evaluation,
}: {
  evaluation: ManagedEvaluation;
}) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [identity, setIdentity] = useState("");
  const members = useQuery({
    queryKey: ["platform", "members", currentUser?.id, evaluation.id],
    queryFn: () => contributionsApi.members(evaluation.id),
    retry: 1,
  });
  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: ["platform", "members", currentUser?.id, evaluation.id],
    });
  };
  const add = useMutation({
    mutationFn: () =>
      contributionsApi.addMember(evaluation.id, identity.trim()),
    onSuccess: () => {
      setIdentity("");
      invalidate();
    },
  });
  const remove = useMutation({
    mutationFn: (userId: string) =>
      contributionsApi.removeMember(evaluation.id, userId),
    onSuccess: invalidate,
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    add.mutate();
  };
  return (
    <section
      className={formStyles.card}
      aria-labelledby="evaluation-team-title"
    >
      <div className="flex items-center gap-2.5">
        <Users
          className="size-5 text-primary-600 dark:text-primary-400"
          aria-hidden
        />
        <h2 id="evaluation-team-title" className="text-lg font-semibold">
          {t("studio.team.title")}
        </h2>
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
        {evaluation.methods.includes("human") ? t("studio.team.introVoting") : t("studio.team.intro")}
      </p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm text-neutral-600 dark:text-neutral-400">
        <span className="inline-flex items-center gap-1.5">
          <LockKeyhole className="size-4" aria-hidden />
          {evaluation.participant_access === "team"
            ? t("studio.team.participationTeam")
            : t("studio.team.participationOpen")}
        </span>
        <span>
          {evaluation.status === "draft" ? t("studio.team.visibilityDraft") : evaluation.result_visibility === "public" ? t("studio.team.visibilityPublic") : t("studio.team.visibilityPrivate")}
        </span>
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field label={t("studio.team.identity")} htmlFor="team-member">
              <input
                id="team-member"
                value={identity}
                onChange={(event) => setIdentity(event.target.value)}
                required
                maxLength={320}
                autoComplete="off"
                className={formStyles.input}
                placeholder={t("studio.team.identityPlaceholder")}
              />
            </Field>
          </div>
          <SubmitButton pending={add.isPending} disabled={!identity.trim()}>
            <UserPlus className="size-4" aria-hidden />
            {t("studio.team.assign")}
          </SubmitButton>
        </div>
        <FormFeedback
          error={add.error}
          success={
            add.isSuccess
              ? t("studio.team.assigned")
              : undefined
          }
        />
      </form>
      <div className="mt-6">
        <QueryState
          loading={members.isLoading}
          error={members.error}
          onRetry={() => void members.refetch()}
        >
          {members.data?.length ? (
            <ul className="divide-y divide-neutral-200 dark:divide-neutral-700">
              {members.data.map((member) => (
                <li
                  key={member.user_id}
                  className="flex items-center justify-between gap-3 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-500 dark:bg-neutral-800">
                      <Users className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        {member.name ||
                          member.username ||
                          member.email ||
                          t("studio.team.reviewer")}
                      </p>
                      {member.email && member.email !== member.name && (
                        <p className="truncate text-xs text-neutral-500">
                          {member.email}
                        </p>
                      )}
                    </div>
                  </div>
                  {member.role === "owner" ? (
                    <span className="text-xs text-neutral-500">{t("studio.team.owner")}</span>
                  ) : (
                    <button
                      type="button"
                      className={formStyles.quiet}
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(member.user_id)}
                      aria-label={t("studio.team.removeLabel", { name: member.username || member.name || t("studio.team.reviewerLower") })}
                    >
                      {t("studio.team.remove")}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={t("studio.team.emptyTitle")}
              description={t("studio.team.emptyHint")}
              icon={<Users className="size-6" aria-hidden />}
            />
          )}
        </QueryState>
      </div>
      <FormFeedback
        error={remove.error}
        success={remove.isSuccess ? t("studio.team.removed") : undefined}
      />
    </section>
  );
}

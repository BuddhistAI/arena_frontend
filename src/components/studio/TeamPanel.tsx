import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, LockKeyhole, UserPlus, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { scholarSummary } from "../profile/scholarSummary";
import { useAuth } from "../../auth/use-auth-hook";
import { contributionsApi } from "../../api/contributions";
import type { EvaluationMember, ManagedEvaluation } from "../../types/contributions";
import { programOnly } from "../platform/platformUtils";
import { EmptyState, QueryState } from "../platform/PlatformUI";
import { Field, FormFeedback, SubmitButton } from "./FormUI";
import { formStyles } from "./formUtils";
import { PHOTO_TYPES, photoProblem } from "../../lib/photos";

export default function TeamPanel({
  evaluation,
}: {
  evaluation: ManagedEvaluation;
}) {
  const { t } = useTranslation();
  // A program grades: the people here send in answers, they grade nothing.
  const word = (key: string) => t(`studio.${programOnly(evaluation) ? "builders" : "team"}.${key}`);
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [identity, setIdentity] = useState("");
  // Reviewers assigned in this visit, so a missing photo can be pointed out.
  const [justAdded, setJustAdded] = useState<string[]>([]);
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
    onSuccess: (response) => {
      const before = new Set((members.data ?? []).map((m) => m.user_id));
      setJustAdded((ids) => [
        ...ids,
        ...response.items.map((m) => m.user_id).filter((id) => !before.has(id)),
      ]);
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
          {word("title")}
        </h2>
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
        {evaluation.methods.includes("human") ? t("studio.team.introVoting") : word("intro")}
      </p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm text-neutral-600 dark:text-neutral-400">
        <span className="inline-flex items-center gap-1.5">
          <LockKeyhole className="size-4" aria-hidden />
          {evaluation.participant_access === "team"
            ? word("participationTeam")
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
            {word("assign")}
          </SubmitButton>
        </div>
        <FormFeedback
          error={add.error}
          success={
            add.isSuccess
              ? word("assigned")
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
                    <ReviewerAvatar member={member} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        {member.name ||
                          member.username ||
                          member.email ||
                          word("reviewer")}
                      </p>
                      {member.email && member.email !== member.name && (
                        <p className="truncate text-xs text-neutral-500">
                          {member.email}
                        </p>
                      )}
                      {member.background && (
                        <div className="mt-1 space-y-0.5 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
                          {scholarSummary(t, member.background).map((line) => (
                            <p key={line} className="break-words">{line}</p>
                          ))}
                        </div>
                      )}
                      {!member.photo_url &&
                        member.can_change_photo &&
                        justAdded.includes(member.user_id) && (
                          <p className="text-xs text-amber-700 dark:text-amber-400">
                            {t("studio.team.photo.missing")}
                          </p>
                        )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                  {member.can_change_photo && (
                    <PhotoControls
                      evaluationId={evaluation.id}
                      member={member}
                      onChanged={invalidate}
                    />
                  )}
                  {member.role === "owner" ? (
                    <span className="text-xs text-neutral-500">{t("studio.team.owner")}</span>
                  ) : (
                    <button
                      type="button"
                      className={formStyles.quiet}
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(member.user_id)}
                      aria-label={t("studio.team.removeLabel", { name: member.username || member.name || word("reviewerLower") })}
                    >
                      {t("studio.team.remove")}
                    </button>
                  )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={word("emptyTitle")}
              description={word("emptyHint")}
              icon={<Users className="size-6" aria-hidden />}
            />
          )}
        </QueryState>
      </div>
      <FormFeedback
        error={remove.error}
        success={remove.isSuccess ? word("removed") : undefined}
      />
    </section>
  );
}

const reviewerName = (member: EvaluationMember) =>
  member.name || member.username || member.email || "";

function ReviewerAvatar({ member }: { member: EvaluationMember }) {
  if (member.photo_url)
    return (
      <img
        src={member.photo_url}
        alt=""
        className="size-9 shrink-0 rounded-full object-cover"
      />
    );
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-500 dark:bg-neutral-800">
      <Users className="size-4" aria-hidden />
    </span>
  );
}

function PhotoControls({
  evaluationId,
  member,
  onChanged,
}: {
  evaluationId: string;
  member: EvaluationMember;
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const name = reviewerName(member) || t("studio.team.reviewerLower");
  const upload = useMutation({
    mutationFn: (photo: File) =>
      contributionsApi.uploadMemberPhoto(evaluationId, member.user_id, photo),
    onSuccess: onChanged,
  });
  const remove = useMutation({
    mutationFn: () =>
      contributionsApi.removeMemberPhoto(evaluationId, member.user_id),
    onSuccess: onChanged,
  });
  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const photo = event.target.files?.[0];
    event.target.value = "";
    if (!photo) return;
    const refused = photoProblem(photo);
    if (refused) {
      setProblem(t(`studio.team.photo.${refused}`));
      return;
    }
    setProblem(null);
    remove.reset();
    upload.mutate(photo);
  };
  const busy = upload.isPending || remove.isPending;
  const error = problem ?? upload.error ?? remove.error;
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={choose}
      />
      <button
        type="button"
        className={formStyles.quiet}
        disabled={busy}
        onClick={() => input.current?.click()}
        aria-label={t(
          member.photo_url ? "studio.team.photo.changeLabel" : "studio.team.photo.addLabel",
          { name },
        )}
      >
        <Camera className="size-4" aria-hidden />
        {upload.isPending
          ? t("studio.team.photo.uploading")
          : member.photo_url
            ? t("studio.team.photo.change")
            : t("studio.team.photo.add")}
      </button>
      {member.photo_url && (
        <button
          type="button"
          className={formStyles.quiet}
          disabled={busy}
          onClick={() => {
            setProblem(null);
            upload.reset();
            remove.mutate();
          }}
          aria-label={t("studio.team.photo.removeLabel", { name })}
        >
          {t("studio.team.photo.remove")}
        </button>
      )}
      {error && (
        <p role="alert" className="w-full text-right text-xs text-red-600 dark:text-red-400">
          {error instanceof Error ? error.message : String(error)}
        </p>
      )}
    </>
  );
}

import { isSegmentation } from "../platform/platformUtils";
import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Download, FileUp, Plus, Upload } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { contributionsApi } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import type { ManagedEvaluation } from "../../types/contributions";
import { EmptyState, QueryState } from "../platform/PlatformUI";
import { Field, FormFeedback, SelectedFile, SubmitButton } from "./FormUI";
import { caseKind, formStyles, formatDate } from "./formUtils";
import { PassageList } from "./PassageInputs";
import QuestionDetailsFields from "./QuestionDetailsFields";
import { compactQuestionDetails, type QuestionDetailsInput } from "./questionSource";
import { QuestionDetailsChips } from "../QuestionSource";
import { readPassages, type Passage } from "./passages";
import { scriptLang } from "../../lib/script";

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function TestCasesPanel({
  evaluation,
}: {
  evaluation: ManagedEvaluation;
}) {
  const { currentUser } = useAuth();
  const { t } = useTranslation();
  const kind = caseKind(evaluation.task);
  const viewer = currentUser?.id;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"text" | "file">("text");
  const [input, setInput] = useState("");
  const [reference, setReference] = useState("");
  const [referenceFormat, setReferenceFormat] = useState<"text" | "json">(
    "text",
  );
  const [note, setNote] = useState("");
  const [details, setDetails] = useState<QuestionDetailsInput>({});
  const [file, setFile] = useState<File | null>(null);
  // Segmentation: what the chosen text files hold, one passage each.
  const segmentation = isSegmentation(evaluation.task);
  const [passages, setPassages] = useState<Passage[]>([]);
  const reading = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const singleCaseId = useRef(crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const canContribute = evaluation.can_manage || evaluation.can_participate;
  const needsReference =
    evaluation.methods.includes("script") ||
    evaluation.reference_mode === "reference";
  const maxInputLength = evaluation.methods.some(
    (method) => method === "human" || method === "ai",
  )
    ? 2000
    : 20000;
  const contributions = useQuery({
    queryKey: ["platform", "contributions", viewer, evaluation.id],
    queryFn: () => contributionsApi.contributions(evaluation.id),
    retry: 1,
  });
  const versions = useQuery({
    queryKey: ["platform", "versions", viewer, evaluation.id],
    queryFn: () => contributionsApi.versions(evaluation.id),
    enabled: evaluation.can_manage,
    retry: 1,
  });
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["platform"] });
  };
  const submitMutation = useMutation({
    mutationFn: (data: FormData) =>
      contributionsApi.addContribution(evaluation.id, data),
    onSuccess: () => {
      setInput("");
      setReference("");
      setDetails({});
      setNote("");
      setFile(null);
      setPassages([]);
      singleCaseId.current = crypto.randomUUID();
      if (fileInput.current) fileInput.current.value = "";
      invalidate();
    },
  });
  const reviewMutation = useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: string;
      decision: "accepted" | "rejected";
    }) =>
      contributionsApi.reviewContribution(id, decision, reviewNotes[id] || ""),
    onSuccess: invalidate,
  });
  const downloadMutation = useMutation({
    mutationFn: (version?: number) =>
      contributionsApi.downloadDataset(evaluation.id, version),
    onSuccess: (blob, version) =>
      saveBlob(
        blob,
        `evaluation-${evaluation.id.slice(0, 8)}-inputs${version == null ? "" : `-v${version}`}.jsonl`,
      ),
  });
  const nextVersion = useMutation({
    mutationFn: () => contributionsApi.nextVersion(evaluation.id),
    onSuccess: (next) => {
      invalidate();
      navigate(
        `/studio?evaluation=${encodeURIComponent(next.id)}&action=manage${next.status === "draft" ? "&created=1" : ""}`,
      );
    },
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (mode === "file" && !file) {
      setError(t("studioSetup.testCases.errors.noFile"));
      return;
    }
    if (mode === "text" && !input.trim()) {
      setError(t("studioSetup.testCases.errors.noInput"));
      return;
    }
    if (mode === "text" && needsReference && !reference.trim()) {
      setError(t("studioSetup.testCases.errors.noReference"));
      return;
    }
    let referenceValue: unknown = reference.trim();
    if (mode === "text" && referenceFormat === "json" && reference.trim()) {
      try {
        referenceValue = JSON.parse(reference);
      } catch {
        setError(t("studioSetup.testCases.errors.invalidJson"));
        return;
      }
    }
    const data = new FormData();
    if (mode === "file" && file) data.append("file", file);
    else
      data.append(
        "file",
        new Blob(
          [
            JSON.stringify({
              id: singleCaseId.current,
              input: input.trim(),
              ...(reference.trim() ? { reference: referenceValue } : {}),
              ...(!segmentation && compactQuestionDetails(details) ? { details: compactQuestionDetails(details) } : {}),
            }) + "\n",
          ],
          { type: "application/x-ndjson" },
        ),
        "test-case.jsonl",
      );
    data.append("note", note.trim());
    submitMutation.mutate(data);
  };
  return (
    <div className="space-y-6">
      <section className={formStyles.card} aria-labelledby="test-cases-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="test-cases-title" className="text-lg font-semibold">
              {t("studioSetup.cases.title", { context: kind })}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
              {t("studioSetup.testCases.intro")}
            </p>
          </div>
          {(evaluation.question_count > 0 ||
            (versions.data?.length || 0) > 0) && (
            <button
              type="button"
              onClick={() => downloadMutation.mutate(undefined)}
              disabled={downloadMutation.isPending}
              className={formStyles.secondary}
            >
              <Download className="size-4" aria-hidden />
              {t("studioSetup.testCases.download")}
            </button>
          )}
        </div>
        {canContribute ? (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={t("studioSetup.testCases.howToContribute")}
            >
              <button
                type="button"
                onClick={() => setMode("text")}
                aria-pressed={mode === "text"}
                className={
                  mode === "text" ? formStyles.primary : formStyles.secondary
                }
              >
                <Plus className="size-4" aria-hidden />
                {t("studioSetup.cases.add", { context: kind })}
              </button>
              <button
                type="button"
                onClick={() => setMode("file")}
                aria-pressed={mode === "file"}
                className={
                  mode === "file" ? formStyles.primary : formStyles.secondary
                }
              >
                <FileUp className="size-4" aria-hidden />
                {t("studioSetup.cases.upload", { context: kind })}
              </button>
            </div>
            {mode === "text" ? (
              <>
                <Field
                  label={segmentation ? t("studioSetup.passages.rawText") : t("studioSetup.testCases.input")}
                  htmlFor="case-input"
                  hint={t("studioSetup.testCases.counter", { length: input.length, max: maxInputLength })}
                >
                  <textarea
                    id="case-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    required
                    maxLength={maxInputLength}
                    rows={5}
                    className={formStyles.input}
                    placeholder={t("studioSetup.testCases.inputPlaceholder")}
                  />
                </Field>
                <Field
                  label={
                    needsReference
                      ? t("studioSetup.testCases.reference")
                      : t("studioSetup.testCases.referenceOptional")
                  }
                  htmlFor="case-reference"
                  hint={t("studioSetup.testCases.referenceHint")}
                >
                  <textarea
                    id="case-reference"
                    value={reference}
                    required={needsReference}
                    onChange={(event) => setReference(event.target.value)}
                    maxLength={30000}
                    rows={3}
                    className={formStyles.input}
                    placeholder={t("studioSetup.testCases.referencePlaceholder")}
                  />
                </Field>
                {!segmentation && <QuestionDetailsFields value={details} onChange={setDetails} />}
                {evaluation.methods.includes("script") && (
                  <Field
                    label={t("studioSetup.testCases.referenceFormat")}
                    htmlFor="case-reference-format"
                  >
                    <select
                      id="case-reference-format"
                      value={referenceFormat}
                      onChange={(event) =>
                        setReferenceFormat(
                          event.target.value as "text" | "json",
                        )
                      }
                      className={formStyles.input}
                    >
                      <option value="text">{t("studioSetup.testCases.plainText")}</option>
                      <option value="json">{t("studioSetup.testCases.structuredJson")}</option>
                    </select>
                  </Field>
                )}
              </>
            ) : (
              <div>
                <label htmlFor="case-file" className={formStyles.label}>
                  {t("studioSetup.cases.file", { context: kind })}
                </label>
                {file && (
                  <div className="mb-3">
                    <SelectedFile
                      file={file}
                      onRemove={() => {
                        setFile(null);
                        setPassages([]);
                        if (fileInput.current) fileInput.current.value = "";
                      }}
                    />
                  </div>
                )}
                <input
                  ref={fileInput}
                  id="case-file"
                  type="file"
                  multiple={segmentation}
                  accept=".jsonl,.json,.csv,.txt,.md,application/x-ndjson,text/csv,text/plain,text/markdown"
                  onChange={async (event) => {
                    setError(null);
                    if (segmentation) {
                      const current = ++reading.current;
                      setFile(null);
                      setPassages([]);
                      const chosen = [...(event.target.files ?? [])];
                      const read = chosen.length ? await readPassages(chosen) : {};
                      if (current !== reading.current) return;
                      setFile(read.file ?? null);
                      setPassages(read.passages ?? []);
                      setError(read.error ?? null);
                      return;
                    }
                    const selected = event.target.files?.[0] || null;
                    if (selected && selected.size > 2 * 1024 * 1024) {
                      setError(t("studioSetup.testCases.errors.fileTooLarge"));
                      event.target.value = "";
                      setFile(null);
                    } else setFile(selected);
                  }}
                  className={`${formStyles.input} file:mr-3 file:rounded-md file:border-0 file:bg-neutral-100 file:px-3 file:py-1 file:text-sm dark:file:bg-neutral-700 dark:file:text-neutral-100`}
                />
                <p className={formStyles.hint}>
                  <Trans
                    i18nKey={`studioSetup.testCases.fileHint.${needsReference ? "required" : "optional"}${segmentation ? "Passages" : "Lines"}`}
                    components={{ code: <code /> }}
                  />
                  {!segmentation && (
                    <>
                      {" "}
                      <Trans i18nKey="studioSetup.testCases.details.fileHint" components={{ code: <code /> }} />
                    </>
                  )}
                </p>
                {passages.length > 0 && <div className="mt-3"><PassageList passages={passages} /></div>}
              </div>
            )}
            <Field label={t("studioSetup.testCases.note")} htmlFor="case-note">
              <textarea
                id="case-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={3000}
                rows={2}
                className={formStyles.input}
                placeholder={t("studioSetup.testCases.notePlaceholder")}
              />
            </Field>
            <FormFeedback
              error={error || submitMutation.error}
              success={
                submitMutation.isSuccess
                  ? t("studioSetup.testCases.submitted")
                  : undefined
              }
            />
            <SubmitButton pending={submitMutation.isPending}>
              <Upload className="size-4" aria-hidden />
              {t("studioSetup.testCases.submit")}
            </SubmitButton>
          </form>
        ) : (
          <p className="mt-5 rounded-lg bg-neutral-50 p-4 text-sm leading-6 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
            {t("studioSetup.testCases.teamOnly")}
          </p>
        )}
        <div className="mt-3">
          <FormFeedback error={downloadMutation.error} />
        </div>
      </section>
      <section
        className={formStyles.card}
        aria-labelledby="contribution-review-title"
      >
        <h2
          id="contribution-review-title"
          className="mb-4 text-lg font-semibold"
        >
          {evaluation.can_manage
            ? t("studioSetup.testCases.toReview")
            : t("studioSetup.testCases.yours")}
        </h2>
        <QueryState
          loading={contributions.isLoading}
          error={contributions.error}
          onRetry={() => void contributions.refetch()}
        >
          {contributions.data?.length === 0 ? (
            <EmptyState
              title={t("studioSetup.testCases.emptyTitle")}
              description={t("studioSetup.testCases.emptyDescription")}
              icon={<FileUp className="size-6" aria-hidden />}
            />
          ) : (
            <ul className="space-y-4">
              {contributions.data?.map((contribution) => (
                <li
                  key={contribution.id}
                  className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-700"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-medium text-neutral-900 dark:text-neutral-100">
                        {contribution.filename ||
                          contribution.file_name ||
                          (contribution.case_count === 1
                            ? t("studioSetup.cases.single", { context: kind })
                            : contribution.case_count == null
                              ? t("studioSetup.cases.new", { context: kind })
                              : t("studioSetup.cases.count", { context: kind, count: contribution.case_count }))}
                      </h3>
                      <p className="mt-1 text-xs text-neutral-500">
                        {formatDate(contribution.created_at)}
                        {contribution.dataset_version != null
                          ? ` · ${t("studioSetup.testCases.addedToVersion", { version: contribution.dataset_version })}`
                          : ""}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${contribution.status === "accepted" ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300" : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"}`}
                    >
                      {contribution.status === "pending"
                        ? t("studioSetup.testCases.status.pending")
                        : contribution.status === "accepted"
                          ? t("studioSetup.testCases.status.accepted")
                          : t("studioSetup.testCases.status.rejected")}
                    </span>
                  </div>
                  {contribution.note && (
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                      {contribution.note}
                    </p>
                  )}
                  {contribution.cases && contribution.cases.length > 0 && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm font-medium text-primary-700 dark:text-primary-300">
                        {t("studioSetup.cases.view", { context: kind, count: contribution.cases.length })}
                      </summary>
                      <ol className="mt-3 max-h-96 space-y-3 overflow-y-auto">
                        {contribution.cases.map((testCase) => (
                          <li
                            key={testCase.id}
                            className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800"
                          >
                            <p lang={scriptLang(testCase.input)} className="whitespace-pre-wrap break-words text-sm leading-6">
                              {testCase.input}
                            </p>
                            <QuestionDetailsChips details={testCase.details} showPrivate className="mt-2" />
                            {testCase.reference != null && (
                              <div className="mt-3 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                                <p className="mb-1 text-xs font-semibold text-neutral-500">
                                  {t("studioSetup.testCases.privateReference")}
                                </p>
                                <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                  {typeof testCase.reference === "string"
                                    ? testCase.reference
                                    : JSON.stringify(
                                        testCase.reference,
                                        null,
                                        2,
                                      )}
                                </p>
                              </div>
                            )}
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                  {contribution.review_note && (
                    <p className="mt-3 text-sm leading-6 text-neutral-500">
                      {t("studioSetup.testCases.reviewNote", { note: contribution.review_note })}
                    </p>
                  )}
                  {evaluation.can_manage &&
                    contribution.status === "pending" && (
                      <div className="mt-4 space-y-3">
                        <Field
                          label={t("studioSetup.testCases.reviewNoteLabel")}
                          htmlFor={`case-review-${contribution.id}`}
                        >
                          <input
                            id={`case-review-${contribution.id}`}
                            value={reviewNotes[contribution.id] || ""}
                            onChange={(event) =>
                              setReviewNotes((current) => ({
                                ...current,
                                [contribution.id]: event.target.value,
                              }))
                            }
                            maxLength={3000}
                            className={formStyles.input}
                          />
                        </Field>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              reviewMutation.mutate({
                                id: contribution.id,
                                decision: "accepted",
                              })
                            }
                            className={formStyles.primary}
                          >
                            <Check className="size-4" aria-hidden />
                            {t("studioSetup.testCases.accept")}
                          </button>
                          <button
                            type="button"
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              reviewMutation.mutate({
                                id: contribution.id,
                                decision: "rejected",
                              })
                            }
                            className={formStyles.secondary}
                          >
                            {t("studioSetup.testCases.decline")}
                          </button>
                        </div>
                      </div>
                    )}
                </li>
              ))}
            </ul>
          )}
        </QueryState>
        <div className="mt-4">
          <FormFeedback
            error={reviewMutation.error}
            success={
              reviewMutation.isSuccess
                ? t("studioSetup.testCases.reviewSaved")
                : undefined
            }
          />
        </div>
      </section>
      {evaluation.can_manage && (
        <section className={formStyles.card}>
          <h2 className="mb-4 text-lg font-semibold">{t("studioSetup.testCases.versions")}</h2>
          <QueryState
            loading={versions.isLoading}
            error={versions.error}
            onRetry={() => void versions.refetch()}
          >
            {versions.data?.length ? (
              <ul className="divide-y divide-neutral-200 dark:divide-neutral-700">
                {versions.data.map((version) => (
                  <li
                    key={version.version}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {t("studioSetup.testCases.version", { version: version.version })} ·{" "}
                        {t("studioSetup.cases.count", { context: kind, count: version.case_count })}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {formatDate(version.created_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      className={formStyles.quiet}
                      disabled={downloadMutation.isPending}
                      onClick={() => downloadMutation.mutate(version.version)}
                    >
                      <Download className="size-4" aria-hidden />
                      {t("studioSetup.testCases.download")}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-6 text-neutral-500">
                {t("studioSetup.testCases.noVersions")}
              </p>
            )}
          </QueryState>
          {(evaluation.dataset_version || 0) > 0 && (
            <div className="mt-5 border-t border-neutral-200 pt-5 dark:border-neutral-700">
              <h3 className="text-base font-semibold">
                {t("studioSetup.testCases.nextTitle")}
              </h3>
              <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                {t("studioSetup.testCases.nextIntro")}
              </p>
              {evaluation.methods.includes("script") && (
                <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                  {t("studioSetup.testCases.nextScript")}
                </p>
              )}
              <button
                type="button"
                disabled={nextVersion.isPending}
                onClick={() => nextVersion.mutate()}
                className={`${formStyles.secondary} mt-4`}
              >
                <Plus className="size-4" aria-hidden />
                {nextVersion.isPending
                  ? t("studioSetup.testCases.creatingVersion")
                  : t("studioSetup.testCases.createVersion")}
              </button>
              <div className="mt-3">
                <FormFeedback error={nextVersion.error} />
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Code2, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import { contributionsApi } from "../../api/contributions";
import { useCategories, useScorers } from "../../hooks/useChallenges";
import type { ScorerParameter } from "../../types/challenge";
import type { ManagedEvaluation } from "../../types/contributions";
import { QueryState } from "../platform/PlatformUI";
import { Field, FormFeedback, SelectedFile, SubmitButton } from "./FormUI";
import { formStyles } from "./formUtils";

function DatasetFile({
  name,
  title,
  hint,
  accept,
  file,
  onChange,
}: {
  name: string;
  title: string;
  hint: string;
  accept: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <label htmlFor={name} className={formStyles.label}>
        {title}
      </label>
      {file && (
        <div className="mb-2">
          <SelectedFile
            file={file}
            onRemove={() => {
              onChange(null);
              if (input.current) input.current.value = "";
            }}
          />
        </div>
      )}
      <input
        ref={input}
        id={name}
        type="file"
        accept={accept}
        onChange={(event) => onChange(event.target.files?.[0] || null)}
        className={`${formStyles.input} file:mr-3 file:rounded-md file:border-0 file:bg-neutral-100 file:px-3 file:py-1 file:text-sm dark:file:bg-neutral-700 dark:file:text-neutral-100`}
      />
      <p className={formStyles.hint}>{hint}</p>
    </div>
  );
}

export default function BenchmarkSetup({
  evaluation,
  onSaved,
}: {
  evaluation: ManagedEvaluation;
  onSaved: (evaluation: ManagedEvaluation) => void;
}) {
  const queryClient = useQueryClient();
  const categories = useCategories();
  const scorers = useScorers();
  const [categoryId, setCategoryId] = useState("");
  const [scorerName, setScorerName] = useState("");
  const [parameters, setParameters] = useState<
    Record<string, string | boolean>
  >({});
  const [inputs, setInputs] = useState<File | null>(null);
  const [references, setReferences] = useState<File | null>(null);
  const [media, setMedia] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scorer = scorers.data?.find((item) => item.name === scorerName);
  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      contributionsApi.attachBenchmark(evaluation.id, data),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
      onSaved(data);
    },
  });
  if (evaluation.benchmark_id)
    return (
      <section className={formStyles.card}>
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="mt-1 size-5 text-green-600 dark:text-green-400"
            aria-hidden
          />
          <div>
            <h2 className="text-lg font-semibold">
              Scoring benchmark attached
            </h2>
            <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
              The scoring method and reference data are connected to this
              evaluation. Submissions use the existing benchmark scoring flow.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to={`/submit/${evaluation.benchmark_id}`}
                className={formStyles.secondary}
              >
                Submit a model or skill
              </Link>
              <Link
                to={`/leaderboard/${evaluation.benchmark_id}`}
                className={formStyles.quiet}
              >
                Benchmark details
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  const parameterControl = (name: string, spec: ScorerParameter) => {
    const value =
      parameters[name] ??
      (spec.type === "boolean"
        ? Boolean(spec.default)
        : spec.default == null
          ? ""
          : String(spec.default));
    const update = (next: string | boolean) =>
      setParameters((current) => ({ ...current, [name]: next }));
    if (spec.type === "boolean")
      return (
        <select
          id={`scorer-param-${name}`}
          value={String(value)}
          onChange={(event) => update(event.target.value === "true")}
          className={formStyles.input}
        >
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      );
    if (spec.enum)
      return (
        <select
          id={`scorer-param-${name}`}
          value={String(value)}
          onChange={(event) => update(event.target.value)}
          className={formStyles.input}
        >
          <option value="">Use default</option>
          {spec.enum.map((option) => (
            <option key={String(option)} value={String(option)}>
              {String(option)}
            </option>
          ))}
        </select>
      );
    return (
      <input
        id={`scorer-param-${name}`}
        value={String(value)}
        onChange={(event) => update(event.target.value)}
        type={
          spec.type === "number" || spec.type === "integer" ? "number" : "text"
        }
        min={spec.minimum}
        max={spec.maximum}
        step={spec.type === "integer" ? "1" : "any"}
        className={formStyles.input}
      />
    );
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!categoryId || !scorerName || !inputs || !references) {
      setError(
        "Choose a category and scorer, and attach both the inputs and reference-answer files.",
      );
      return;
    }
    const scorerParams: Record<string, unknown> = {};
    for (const [name, spec] of Object.entries(
      scorer?.parameter_schema.properties || {},
    )) {
      const value = parameters[name];
      if (value === undefined || value === "") continue;
      scorerParams[name] =
        spec.type === "number" || spec.type === "integer"
          ? Number(value)
          : value;
    }
    const data = new FormData();
    data.append("category_id", categoryId);
    data.append("scorer_name", scorerName);
    data.append("scorer_params", JSON.stringify(scorerParams));
    data.append("inputs_file", inputs);
    data.append("ground_truth_file", references);
    if (media) data.append("media_archive_file", media);
    mutation.mutate(data);
  };
  return (
    <section
      className={formStyles.card}
      aria-labelledby="benchmark-setup-title"
    >
      <div className="flex items-center gap-2.5">
        <Code2
          className="size-5 text-primary-600 dark:text-primary-400"
          aria-hidden
        />
        <h2 id="benchmark-setup-title" className="text-lg font-semibold">
          Set up script scoring
        </h2>
      </div>
      <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
        Attach a scorer, test inputs, and private reference answers before
        publishing.
      </p>
      <div className="mt-5">
        <QueryState
          loading={categories.isLoading || scorers.isLoading}
          error={categories.error || scorers.error}
          onRetry={() => {
            void categories.refetch();
            void scorers.refetch();
          }}
        >
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Benchmark category" htmlFor="benchmark-category">
                <select
                  id="benchmark-category"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  required
                  className={formStyles.input}
                >
                  <option value="">Choose a category</option>
                  {categories.data?.data.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Scoring method" htmlFor="benchmark-scorer">
                <select
                  id="benchmark-scorer"
                  value={scorerName}
                  onChange={(event) => {
                    setScorerName(event.target.value);
                    setParameters({});
                  }}
                  required
                  className={formStyles.input}
                >
                  <option value="">Choose a scorer</option>
                  {scorers.data?.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {scorer && (
              <p className="rounded-lg bg-neutral-50 p-3 text-sm leading-6 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                {scorer.label}:{" "}
                {scorer.direction === "lower_is_better"
                  ? "lower scores rank higher"
                  : "higher scores rank higher"}
                .
              </p>
            )}
            {scorer &&
              Object.keys(scorer.parameter_schema.properties || {}).length >
                0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {Object.entries(scorer.parameter_schema.properties || {}).map(
                    ([name, spec]) => (
                      <Field
                        key={name}
                        label={name.replace(/_/g, " ")}
                        htmlFor={`scorer-param-${name}`}
                        hint={spec.description}
                      >
                        {parameterControl(name, spec)}
                      </Field>
                    ),
                  )}
                </div>
              )}
            <DatasetFile
              name="benchmark-inputs"
              title="Test inputs (JSONL)"
              file={inputs}
              onChange={setInputs}
              accept=".jsonl,application/jsonl,application/x-ndjson"
              hint={
                'One {"id", "input"} object per line. Media inputs can also contain a "media" path inside the media archive.'
              }
            />
            <DatasetFile
              name="benchmark-references"
              title="Reference answers (JSONL)"
              file={references}
              onChange={setReferences}
              accept=".jsonl,application/jsonl,application/x-ndjson"
              hint={
                'Private. One {"id", "reference"} object per line, with the same IDs as the test inputs. The reference format depends on the scorer.'
              }
            />
            <DatasetFile
              name="benchmark-media"
              title="Media archive (ZIP, optional)"
              file={media}
              onChange={setMedia}
              accept=".zip,application/zip"
              hint="Images or audio referenced by the test inputs, for OCR and transcription tasks."
            />
            <FormFeedback error={error || mutation.error} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SubmitButton pending={mutation.isPending}>
                <Upload className="size-4" aria-hidden />
                Attach scoring benchmark
              </SubmitButton>
              <Link to="/docs" className={formStyles.quiet}>
                File formats and scorers
              </Link>
            </div>
          </form>
        </QueryState>
      </div>
    </section>
  );
}

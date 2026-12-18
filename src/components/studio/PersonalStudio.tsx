import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Copy, Download, LockKeyhole } from "lucide-react";
import { arenaRequest } from "../../api/arenaRequest";
import { contributionsApi } from "../../api/contributions";
import type { OpenRouterModel } from "../../types/arenaModel";
import ModelCombobox from "../ModelCombobox";
import { formStyles as s } from "./formUtils";
import { FormFeedback } from "./FormUI";
import PrivateReview from "./PrivateReview";
import {
  assignment,
  downloadText,
  parseAnswers,
  sources,
  type Comparison,
  type Profile,
} from "./personalInputs";

const root = "/platform/personal";
// Sent to the model as is, so it stays in English whatever the UI language.
const defaultPrompt =
  "Translate the following Tibetan into English. Preserve the meaning, register and Buddhist terminology. Return only the translation.";
type Library = { profiles: Profile[]; studies: Comparison[] };

function ProfileEditor({
  profile,
  models,
  saved,
  cancel,
}: {
  profile?: Profile;
  models: OpenRouterModel[];
  saved: (profile: Profile) => void;
  cancel?: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(profile?.name ?? t("studio.personal.defaultProfileName"));
  const [base, setBase] = useState(profile?.base_model ?? "");
  const [notes, setNotes] = useState(profile?.notes ?? "");
  const save = useMutation({
    mutationFn: () =>
      arenaRequest<Profile>(
        root + "/profiles" + (profile ? "/" + profile.id : ""),
        {
          method: profile ? "PUT" : "POST",
          body: JSON.stringify({ name, base_model: base, notes }),
        },
      ),
    onSuccess: saved,
    gcTime: 0,
    retry: false,
  });
  return (
    <section className={s.card + " space-y-4"}>
      <h2 className="text-lg font-semibold">
        {profile ? t("studio.personal.editProfile") : t("studio.personal.nameProfile")}
      </h2>
      <label className="block">
        <span className={s.label}>{t("studio.personal.profileName")}</span>
        <input
          className={s.input}
          value={name}
          maxLength={180}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div>
        <label className={s.label} htmlFor="profile-model">
          {t("studio.personal.whichModel")}
        </label>
        <ModelCombobox
          id="profile-model"
          models={models}
          value={base}
          onChange={setBase}
        />
        <p className={s.hint}>
          {t("studio.personal.whichModelHint")}
        </p>
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-medium">
          {t("studio.personal.privateNotes")}
        </summary>
        <textarea
          aria-label={t("studio.personal.privateNotes")}
          className={s.input + " mt-2"}
          rows={3}
          value={notes}
          maxLength={2000}
          placeholder={t("studio.personal.notesPlaceholder")}
          onChange={(e) => setNotes(e.target.value)}
        />
      </details>
      <p className={s.hint}>
        {t("studio.personal.profileHint")}
      </p>
      <FormFeedback error={save.error} />
      <button
        className={s.primary}
        disabled={!name.trim() || save.isPending}
        onClick={() => save.mutate()}
      >
        {t("studio.personal.saveProfile")}
      </button>
      {cancel && (
        <button className={s.quiet} disabled={save.isPending} onClick={cancel}>
          {t("common.cancel")}
        </button>
      )}
    </section>
  );
}

function PasteBox({
  label,
  value,
  update,
  placeholder,
  accept,
}: {
  label: string;
  value: string;
  update: (value: string) => void;
  placeholder: string;
  accept: string;
}) {
  const { t } = useTranslation();
  const [error, setError] = useState("");
  return (
    <div>
      <label className="block">
        <span className={s.label}>{label}</span>
        <textarea
          aria-label={label}
          rows={4}
          className={s.input}
          value={value}
          placeholder={placeholder}
          onChange={(e) => update(e.target.value)}
        />
      </label>
      <label
        className={
          s.quiet + " relative cursor-pointer !px-0 focus-within:ring-2"
        }
      >
        {accept.includes("json") ? t("studio.personal.uploadTxtJson") : t("studio.personal.uploadTxt")}
        <input
          type="file"
          className="sr-only"
          aria-label={t("studio.personal.uploadLabel", { label })}
          accept={accept}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (file.size > 2000000)
              return setError(t("studio.personal.fileTooLarge"));
            try {
              update(await file.text());
              setError("");
            } catch {
              setError(t("studio.personal.fileUnreadable"));
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

function Setup({
  profile,
  models,
  previous,
  open,
}: {
  profile: Profile;
  models: OpenRouterModel[];
  previous?: Comparison;
  open: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(previous?.prompt ?? defaultPrompt);
  const [source, setSource] = useState(
    previous?.results?.map((p) => p.source).join("\n") ?? "",
  );
  const [answers, setAnswers] = useState(() => {
    if (!previous?.results) return "";
    if (previous.results.length === 1) return previous.results[0].personal;
    return JSON.stringify(
      previous.results.map((p, i) => ({ id: i + 1, response: p.personal })),
      null,
      2,
    );
  });
  const [manual, setManual] = useState(previous?.manual ?? true);
  const [model, setModel] = useState(previous ? "" : profile.base_model);
  const [manualName, setManualName] = useState(
    previous ? "" : profile.base_model,
  );
  const [baseline, setBaseline] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [ack, setAck] = useState(false);
  const inputs = sources(source);
  const packet = assignment(prompt, inputs);
  const selected = models.find((m) => m.id === model);
  function changeAnswers(value: string) {
    setAnswers(value);
    setAck(false);
  }
  function changeBaseline(value: string) {
    setBaseline(value);
    setAck(false);
  }
  const create = useMutation({
    mutationFn: () => {
      if (inputs.length < 1 || inputs.length > 100)
        throw new Error(t("studio.personal.passageRange"));
      const personal = parseAnswers(answers, inputs.length, profile.name);
      const raw = manual
        ? parseAnswers(baseline, inputs.length, t("studio.personal.theBaseline"))
        : undefined;
      return arenaRequest<Comparison>(root + "/comparisons", {
        method: "POST",
        body: JSON.stringify({
          profile_id: profile.id,
          model: manual ? manualName : model,
          prompt,
          passages: inputs.map((source, i) => ({
            source,
            personal: personal[i],
            raw: raw?.[i],
          })),
        }),
      });
    },
    onSuccess: (study) => open(study.id),
    retry: false,
    gcTime: 0,
  });
  function changeInputs(next: string) {
    setSource(next);
    setCopyStatus("");
    setAck(false);
  }
  return (
    <div className="space-y-4">
      {previous && (
        <p role="status">
          {t("studio.personal.ready")}
        </p>
      )}
      <section className={s.card + " space-y-3"}>
        <h2 className="text-lg font-semibold">{t("studio.personal.step1")}</h2>
        <label className="block">
          <span className={s.label}>{t("studio.personal.sharedInstruction")}</span>
          <textarea
            className={s.input}
            rows={3}
            value={prompt}
            maxLength={2000}
            onChange={(e) => {
              setPrompt(e.target.value);
              setCopyStatus("");
              setAck(false);
            }}
          />
        </label>
        <PasteBox
          label={t("studio.personal.sourcePassages")}
          value={source}
          update={changeInputs}
          accept=".txt"
          placeholder={t("studio.personal.sourcePlaceholder")}
        />
        {inputs.length > 0 && (
          <p className={s.hint}>
            {t("studio.personal.passageCount", { count: inputs.length })}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            className={s.secondary}
            disabled={!inputs.length || !prompt.trim()}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(packet);
                setCopyStatus(t("studio.personal.copied"));
              } catch {
                setCopyStatus(t("studio.personal.clipboardUnavailable"));
              }
            }}
          >
            <Copy size={16} />
            {t("studio.personal.copyPrompt", { name: profile.name })}
          </button>
          <button
            className={s.quiet}
            disabled={!inputs.length || !prompt.trim()}
            onClick={() => downloadText("translation-task.txt", packet)}
          >
            <Download size={16} />
            {t("studio.personal.downloadPrompt")}
          </button>
        </div>
        <p role="status" className={s.hint}>
          {copyStatus}
        </p>
      </section>
      <section className={s.card + " space-y-3"}>
        <h2 className="text-lg font-semibold">{t("studio.personal.step2")}</h2>
        <p className={s.hint}>
          {t("studio.personal.step2Hint")}
        </p>
        <PasteBox
          label={t("studio.personal.responseFrom", { name: profile.name })}
          value={answers}
          update={changeAnswers}
          accept=".txt,.json"
          placeholder={
            inputs.length > 1
              ? t("studio.personal.answersPlaceholderMany")
              : t("studio.personal.answersPlaceholderOne")
          }
        />
        {!!(answers || baseline) && !ack && (
          <p className={s.hint}>
            {t("studio.personal.updateAnswers")}
          </p>
        )}
      </section>
      <section className={s.card + " space-y-4"}>
        <h2 className="text-lg font-semibold">{t("studio.personal.step3")}</h2>
        <div className="flex flex-wrap gap-2">
          <button
            aria-pressed={!manual}
            className={manual ? s.secondary : s.primary}
            onClick={() => {
              setManual(false);
              setAck(false);
            }}
          >
            {t("studio.personal.useApiKey")}
          </button>
          <button
            aria-pressed={manual}
            className={manual ? s.primary : s.secondary}
            onClick={() => {
              setManual(true);
              setAck(false);
            }}
          >
            {t("studio.personal.pasteResponses")}
          </button>
        </div>
        {manual ? (
          <>
            <p className={s.hint}>
              {t("studio.personal.manualHint")}
            </p>
            <label className="block">
              <span className={s.label}>{t("studio.personal.baselineName")}</span>
              <input
                className={s.input}
                value={manualName}
                maxLength={180}
                placeholder={t("studio.personal.baselineNamePlaceholder")}
                onChange={(e) => setManualName(e.target.value)}
              />
            </label>
            <PasteBox
              label={t("studio.personal.baselineResponses")}
              value={baseline}
              update={changeBaseline}
              accept=".txt,.json"
              placeholder={t("studio.personal.baselinePlaceholder")}
            />
          </>
        ) : (
          <>
            <div>
              <label className={s.label} htmlFor="raw-model">
                {t("studio.personal.rawModel")}
              </label>
              <ModelCombobox
                id="raw-model"
                models={models}
                value={model}
                onChange={setModel}
              />
              {profile.base_model && model !== profile.base_model && (
                <button
                  className={s.quiet}
                  onClick={() => setModel(profile.base_model)}
                >
                  {t("studio.personal.useModel", { model: profile.base_model })}
                </button>
              )}
            </div>
            <p className={s.hint}>
              {selected?.provider
                ? t("studio.personal.paidHint", { provider: selected.provider })
                : t("studio.personal.paidHintNoProvider")}{" "}
              <Link
                className="underline"
                target="_blank"
                rel="noopener"
                to="/studio?action=wallet"
              >
                {t("studio.personal.manageKeys")}
              </Link>
            </p>
          </>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
          />
          {t("studio.personal.ack")}
        </label>
        <FormFeedback error={create.error} />
        <button
          className={s.primary + " w-full sm:w-auto"}
          disabled={
            create.isPending ||
            !ack ||
            !answers.trim() ||
            !prompt.trim() ||
            !inputs.length ||
            (manual ? !manualName.trim() || !baseline.trim() : !selected)
          }
          onClick={() => create.mutate()}
        >
          {t("studio.personal.start")}
        </button>
      </section>
    </div>
  );
}

export default function PersonalStudio({ owner }: { owner: string }) {
  const { t, i18n } = useTranslation();
  const cache = useQueryClient();
  const key = ["personal", owner, "library"];
  const library = useQuery({
    queryKey: key,
    queryFn: ({ signal }) =>
      arenaRequest<Library>(root, { signal, cache: "no-store" }),
    retry: false,
    gcTime: 0,
  });
  const catalogue = useQuery({
    queryKey: ["platform", "availableModels", owner],
    queryFn: contributionsApi.availableModels,
    retry: false,
    staleTime: 300000,
  });
  const models = catalogue.data?.models ?? [];
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState<"new" | "edit" | null>(null);
  const [study, setStudy] = useState("");
  const [repeat, setRepeat] = useState<Comparison>();
  const [revision, setRevision] = useState(0);
  const dirty = useRef(false);
  function canLeaveSetup() {
    return (
      !dirty.current ||
      window.confirm(t("studio.personal.discardConfirm"))
    );
  }
  const profiles = library.data?.profiles ?? [];
  const profile = profiles.find((p) => p.id === selected) ?? profiles[0];
  function refresh() {
    void cache.invalidateQueries({ queryKey: key });
  }
  function start(id: string, previous?: Comparison) {
    dirty.current = false;
    setSelected(id);
    setEditing(null);
    setStudy("");
    setRepeat(previous);
    setRevision((v) => v + 1);
    document.getElementById("main-content")?.scrollTo?.(0, 0);
  }
  const remove = useMutation({
    mutationFn: (path: string) =>
      arenaRequest(root + path, { method: "DELETE" }),
    onSuccess: () => {
      refresh();
    },
    retry: false,
  });
  if (study)
    return (
      <PrivateReview
        owner={owner}
        id={study}
        back={() => {
          start(selected);
          refresh();
        }}
        repeat={(result) => {
          if (!profiles.some((p) => p.id === result.profile_id)) {
            window.alert(t("studio.personal.profileDeleted"));
            return;
          }
          start(result.profile_id, result);
        }}
      />
    );
  if (!library.data)
    return library.isLoading ? (
      <p role="status">{t("studio.personal.loading")}</p>
    ) : (
      <FormFeedback error={library.error} />
    );
  return (
    <div className="mx-auto max-w-3xl space-y-5 [overflow-wrap:anywhere]">
      <p className={s.hint}>
        <LockKeyhole className="inline" size={15} /> {t("studio.personal.privacy")}
      </p>
      {library.data.studies.length > 0 && (
        <details className={s.card}>
          <summary className="cursor-pointer font-semibold">
            {t("studio.personal.myComparisonsCount", { number: library.data.studies.length })}
          </summary>
          {library.data.studies.map((item) => (
            <div
              key={item.id}
              className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3"
            >
              <div>
                <strong>
                  {t("studio.versus", { a: item.name, b: item.model })}
                </strong>
                <p className={s.hint}>
                  {t("studio.personal.studyMeta", {
                    date: new Date(item.created_at + "Z").toLocaleDateString(i18n.language),
                    reviewed: item.reviewed,
                    total: item.total,
                  })}
                </p>
              </div>
              <div>
                <button
                  className={s.secondary}
                  onClick={() => {
                    if (canLeaveSetup()) setStudy(item.id);
                  }}
                >
                  {item.reviewed === item.total ? t("studio.personal.results") : t("studio.personal.resume")}
                </button>
                <button
                  className={s.quiet}
                  onClick={() => {
                    if (
                      window.confirm(t("studio.personal.deleteComparisonConfirm"))
                    )
                      remove.mutate("/comparisons/" + item.id);
                  }}
                >
                  {t("common.delete")}
                </button>
              </div>
            </div>
          ))}
        </details>
      )}
      <FormFeedback error={remove.error} />
      {catalogue.isError && (
        <p className={s.hint}>
          {t("studio.personal.catalogueUnavailable")}
        </p>
      )}
      {editing || !profile ? (
        <ProfileEditor
          key={editing ?? "first"}
          profile={editing === "edit" ? profile : undefined}
          models={models}
          cancel={profile ? () => setEditing(null) : undefined}
          saved={(p) => {
            cache.setQueryData<Library>(
              key,
              (old) =>
                old && {
                  ...old,
                  profiles: [
                    p,
                    ...old.profiles.filter((item) => item.id !== p.id),
                  ],
                },
            );
            start(p.id);
          }}
        />
      ) : (
        <>
          <section className={s.card}>
            <label className={s.label} htmlFor="my-ai">
              {t("studio.personal.myAi")}
            </label>
            <select
              className={s.input}
              id="my-ai"
              value={profile.id}
              onChange={(e) => {
                if (canLeaveSetup()) start(e.target.value);
              }}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {profile.base_model && (
              <p className={s.hint}>{profile.base_model}</p>
            )}
            <div className="flex flex-wrap">
              <button
                className={s.quiet}
                onClick={() => {
                  if (canLeaveSetup()) {
                    dirty.current = false;
                    setEditing("new");
                  }
                }}
              >
                {t("studio.personal.newProfile")}
              </button>
              <button
                className={s.quiet}
                onClick={() => {
                  if (canLeaveSetup()) {
                    dirty.current = false;
                    setEditing("edit");
                  }
                }}
              >
                {t("common.edit")}
              </button>
              <button
                className={s.quiet}
                onClick={() => {
                  if (
                    window.confirm(t("studio.personal.deleteProfileConfirm"))
                  )
                    remove.mutate("/profiles/" + profile.id);
                }}
              >
                {t("studio.personal.deleteProfile")}
              </button>
            </div>
          </section>
          <div
            onChangeCapture={() => {
              dirty.current = true;
            }}
          >
            <Setup
              key={profile.id + revision}
              profile={profile}
              models={models}
              previous={repeat?.profile_id === profile.id ? repeat : undefined}
              open={(id) => {
                dirty.current = false;
                refresh();
                setStudy(id);
                document.getElementById("main-content")?.scrollTo?.(0, 0);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

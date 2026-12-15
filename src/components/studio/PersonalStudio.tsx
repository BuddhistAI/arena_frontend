import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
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
  const [name, setName] = useState(profile?.name ?? "My Claude");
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
        {profile ? "Edit private profile" : "Name your personalized AI"}
      </h2>
      <label className="block">
        <span className={s.label}>Profile name</span>
        <input
          className={s.input}
          value={name}
          maxLength={180}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div>
        <label className={s.label} htmlFor="profile-model">
          Which model do you use? (optional)
        </label>
        <ModelCombobox
          id="profile-model"
          models={models}
          value={base}
          onChange={setBase}
        />
        <p className={s.hint}>
          Choose the version shown in Claude to compare it with the same model
          without your preferences.
        </p>
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-medium">
          Private notes
        </summary>
        <textarea
          aria-label="Private notes"
          className={s.input + " mt-2"}
          rows={3}
          value={notes}
          maxLength={2000}
          placeholder="Glossary version, skills or project name. Never paste API keys."
          onChange={(e) => setNotes(e.target.value)}
        />
      </details>
      <p className={s.hint}>
        This profile labels answers you bring from your own chat. It cannot
        access Claude’s memory or conversations.
      </p>
      <FormFeedback error={save.error} />
      <button
        className={s.primary}
        disabled={!name.trim() || save.isPending}
        onClick={() => save.mutate()}
      >
        Save profile
      </button>
      {cancel && (
        <button className={s.quiet} disabled={save.isPending} onClick={cancel}>
          Cancel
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
        Upload {accept.includes("json") ? "TXT or JSON" : "TXT"}
        <input
          type="file"
          className="sr-only"
          aria-label={`Upload ${label}`}
          accept={accept}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (file.size > 2000000)
              return setError("Choose a file smaller than 2 MB.");
            try {
              update(await file.text());
              setError("");
            } catch {
              setError("Could not read the file. Try pasting the text.");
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
        throw new Error("Add between 1 and 100 passages.");
      const personal = parseAnswers(answers, inputs.length, profile.name);
      const raw = manual
        ? parseAnswers(baseline, inputs.length, "The baseline")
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
          Your passages and answers are ready. Choose another baseline below.
        </p>
      )}
      <section className={s.card + " space-y-3"}>
        <h2 className="text-lg font-semibold">1. Prepare the translation</h2>
        <label className="block">
          <span className={s.label}>Shared instruction</span>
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
          label="Source passages"
          value={source}
          update={changeInputs}
          accept=".txt"
          placeholder="Paste one passage per line. Start with a single sentence."
        />
        {inputs.length > 0 && (
          <p className={s.hint}>
            {inputs.length} {inputs.length === 1 ? "passage" : "passages"} ·
            Maximum 100
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            className={s.secondary}
            disabled={!inputs.length || !prompt.trim()}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(packet);
                setCopyStatus("Copied. Paste into your usual chat.");
              } catch {
                setCopyStatus(
                  "Clipboard unavailable. Download the prompt instead.",
                );
              }
            }}
          >
            <Copy size={16} />
            Copy prompt for {profile.name}
          </button>
          <button
            className={s.quiet}
            disabled={!inputs.length || !prompt.trim()}
            onClick={() => downloadText("translation-task.txt", packet)}
          >
            <Download size={16} />
            Download prompt
          </button>
        </div>
        <p role="status" className={s.hint}>
          {copyStatus}
        </p>
      </section>
      <section className={s.card + " space-y-3"}>
        <h2 className="text-lg font-semibold">2. Bring back the answers</h2>
        <p className={s.hint}>
          Paste the prompt into your usual Claude project or chat. Copy the
          reply back unchanged.
        </p>
        <PasteBox
          label={`Response from ${profile.name}`}
          value={answers}
          update={changeAnswers}
          accept=".txt,.json"
          placeholder={
            inputs.length > 1
              ? "Paste the JSON reply or one translation per line in source order."
              : "Paste the translation here"
          }
        />
        {!!(answers || baseline) && !ack && (
          <p className={s.hint}>
            If you change the instructions or source, update the answers too.
          </p>
        )}
      </section>
      <section className={s.card + " space-y-4"}>
        <h2 className="text-lg font-semibold">3. Choose the baseline</h2>
        <div className="flex flex-wrap gap-2">
          <button
            aria-pressed={!manual}
            className={manual ? s.secondary : s.primary}
            onClick={() => {
              setManual(false);
              setAck(false);
            }}
          >
            Use my API key
          </button>
          <button
            aria-pressed={manual}
            className={manual ? s.primary : s.secondary}
            onClick={() => {
              setManual(true);
              setAck(false);
            }}
          >
            Paste responses
          </button>
        </div>
        {manual ? (
          <>
            <p className={s.hint}>
              Use the same prompt in a clean session with personalization,
              memory and project instructions turned off. No API key required.
            </p>
            <label className="block">
              <span className={s.label}>Baseline model name</span>
              <input
                className={s.input}
                value={manualName}
                maxLength={180}
                placeholder="Claude, default settings"
                onChange={(e) => setManualName(e.target.value)}
              />
            </label>
            <PasteBox
              label="Baseline responses"
              value={baseline}
              update={changeBaseline}
              accept=".txt,.json"
              placeholder="Paste in the same order as the source passages"
            />
          </>
        ) : (
          <>
            <div>
              <label className={s.label} htmlFor="raw-model">
                Raw model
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
                  Use {profile.base_model}
                </button>
              )}
            </div>
            <p className={s.hint}>
              You approve each paid translation separately. Only the shared
              instruction and source passage go to{" "}
              {selected?.provider || "the provider"}.{" "}
              <Link
                className="underline"
                target="_blank"
                rel="noopener"
                to="/studio?action=wallet"
              >
                Manage keys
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
          My pasted answers match the current instruction and passages, in
          order.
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
          Start private comparison
        </button>
      </section>
    </div>
  );
}

export default function PersonalStudio({ owner }: { owner: string }) {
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
      window.confirm("Discard your unsaved passages and responses?")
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
            window.alert(
              "This profile was deleted. Download your results to keep the original responses.",
            );
            return;
          }
          start(result.profile_id, result);
        }}
      />
    );
  if (!library.data)
    return library.isLoading ? (
      <p role="status">Loading private profiles…</p>
    ) : (
      <FormFeedback error={library.error} />
    );
  return (
    <div className="mx-auto max-w-3xl space-y-5 [overflow-wrap:anywhere]">
      <p className={s.hint}>
        <LockKeyhole className="inline" size={15} /> Only you can see these
        profiles, passages and results. Nothing appears on public leaderboards.
      </p>
      {library.data.studies.length > 0 && (
        <details className={s.card}>
          <summary className="cursor-pointer font-semibold">
            My comparisons ({library.data.studies.length})
          </summary>
          {library.data.studies.map((item) => (
            <div
              key={item.id}
              className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3"
            >
              <div>
                <strong>
                  {item.name} vs {item.model}
                </strong>
                <p className={s.hint}>
                  {new Date(item.created_at + "Z").toLocaleDateString()} ·{" "}
                  {item.reviewed}/{item.total} reviewed
                </p>
              </div>
              <div>
                <button
                  className={s.secondary}
                  onClick={() => {
                    if (canLeaveSetup()) setStudy(item.id);
                  }}
                >
                  {item.reviewed === item.total ? "Results" : "Resume"}
                </button>
                <button
                  className={s.quiet}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Delete this comparison, its passages, responses and votes?",
                      )
                    )
                      remove.mutate("/comparisons/" + item.id);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </details>
      )}
      <FormFeedback error={remove.error} />
      {catalogue.isError && (
        <p className={s.hint}>
          The model catalogue is unavailable. You can still paste both answers.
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
              My AI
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
                New profile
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
                Edit
              </button>
              <button
                className={s.quiet}
                onClick={() => {
                  if (
                    window.confirm(
                      "Delete this profile, notes and unsaved responses? Saved comparisons retain their original labels and answers.",
                    )
                  )
                    remove.mutate("/profiles/" + profile.id);
                }}
              >
                Delete profile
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

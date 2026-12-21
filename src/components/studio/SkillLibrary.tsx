import { useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { contributionsApi as api } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import type { PackageVersion } from "../../types/contributions";
import { Field, FormFeedback, SelectedFile } from "./FormUI";
import { formatDate, formStyles as s } from "./formUtils";
import { nextVersionName, suggestedName } from "./skillNames";
import { hasScripts, skillProblem } from "./skillScripts";
import { OfficialBadge } from "./SkillsAdmin";

const SHOWN = 5;

/** Saved skills, each with a way to add its next version. A new version never replaces a saved one. */
export default function SkillLibrary({ onDeleted, canRunScripts = false }: {
  onDeleted?: (id: string) => void;
  canRunScripts?: boolean;
}) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const cache = useQueryClient();
  const key = ["packages", currentUser?.id];
  const { data: skills = [] } = useQuery({ queryKey: key, queryFn: api.packages, retry: false });
  // The skill a new version is being added for, or "new" for a first version.
  const [adding, setAdding] = useState<PackageVersion | "new" | null>(null);
  const [saved, setSaved] = useState<PackageVersion>();
  const [all, setAll] = useState(false);
  const remove = useMutation({
    mutationFn: (item: PackageVersion) => api.deletePackage(item.id),
    onSuccess: (_, item) => {
      cache.setQueryData<PackageVersion[]>(key, (current = []) => current.filter(other => other.id !== item.id));
      onDeleted?.(item.id);
    },
  });
  const status = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const heading = useId();
  const visible = all ? skills : skills.slice(0, SHOWN);

  useEffect(() => {
    // The button that was pressed is gone, so keep keyboard users here.
    if (saved || remove.isSuccess) status.current?.focus();
  }, [saved, remove.isSuccess]);

  function open(target: PackageVersion | "new") {
    opener.current = document.activeElement as HTMLElement | null;
    setSaved(undefined);
    remove.reset();
    setAdding(target);
  }

  function confirmDelete(item: PackageVersion) {
    const question = item.shared ? "studio.skills.deleteSharedConfirm" : "studio.skills.deleteConfirm";
    if (!window.confirm(t(question, { name: item.name }))) return;
    setSaved(undefined);
    remove.mutate(item);
  }

  return (
    <section aria-labelledby={heading} className="rounded-xl border border-neutral-300 p-4 dark:border-neutral-700">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <h3 id={heading} className="font-semibold">{t("studio.skills.title")}</h3>
          <p className={s.hint}>
            {skills.length
              ? t("studio.skills.hint")
              : t("studio.skills.emptyHint")}
          </p>
        </div>
        {!adding && (
          <button ref={addButton} type="button" className={s.secondary} onClick={() => open("new")}>
            <Plus className="size-4" aria-hidden />
            {t("studio.skills.add")}
          </button>
        )}
      </div>

      {saved && (
        <div ref={status} tabIndex={-1} className="mt-4 outline-none">
          <FormFeedback success={skillProblem(saved, canRunScripts)
            ? t("studio.skills.savedUnusable", { name: saved.name, problem: skillProblem(saved, canRunScripts) })
            : t("studio.skills.saved", { name: saved.name })} />
        </div>
      )}

      {remove.isSuccess && (
        <div ref={status} tabIndex={-1} className="mt-4 outline-none">
          <FormFeedback success={t("studio.skills.deleted", { name: remove.variables.name })} />
        </div>
      )}
      {remove.isError && <div className="mt-4"><FormFeedback error={remove.error} /></div>}

      {adding && (
        <SkillForm
          canRunScripts={canRunScripts}
          key={adding === "new" ? "new" : adding.id}
          previous={adding === "new" ? undefined : adding}
          taken={skills.map(item => item.name)}
          onCancel={() => {
            setAdding(null);
            // Wait for the buttons the open form hid or disabled to return.
            setTimeout(() => (opener.current?.isConnected ? opener.current : addButton.current)?.focus());
          }}
          onSaved={item => {
            cache.setQueryData<PackageVersion[]>(key, (current = []) =>
              [item, ...current.filter(other => other.id !== item.id)]);
            setAdding(null);
            setSaved(item);
          }}
        />
      )}

      {!!skills.length && (
        <ul className="mt-4 divide-y divide-neutral-200 border-t border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
          {visible.map(item => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
              <div className="min-w-0 flex-1 basis-32">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <span className="[overflow-wrap:anywhere]">{item.name}</span>
                  {item.official && <OfficialBadge />}
                </p>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  {[
                    item.created_at && t("studio.skills.savedOn", { date: formatDate(item.created_at) }),
                    t("studio.skills.files", { count: item.manifest.length }),
                    item.shared && !item.official && t("studio.skills.shared"),
                    !item.official && !item.owned && item.owner && `@${item.owner}`,
                  ].filter(Boolean).join(" · ")}
                  {skillProblem(item, canRunScripts)
                    ? <span className="text-amber-800 dark:text-amber-300"> · {t("studio.skills.unusable", { problem: skillProblem(item, canRunScripts) })}</span>
                    : hasScripts(item) && ` · ${t("studio.skills.runsScripts")}`}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" className={s.quiet} disabled={!!adding || remove.isPending}
                  aria-label={t("studio.skills.newVersionLabel", { name: item.name })} onClick={() => open(item)}>
                  {t("studio.skills.newVersion")}
                </button>
                {item.owned && (
                  <button type="button" disabled={!!adding || remove.isPending}
                    aria-label={t("studio.skills.deleteLabel", { name: item.name })} title={t("common.delete")}
                    className="rounded-lg p-2 text-neutral-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:hover:bg-red-950 dark:hover:text-red-300"
                    onClick={() => confirmDelete(item)}>
                    {remove.isPending && remove.variables.id === item.id
                      ? <LoaderCircle className="size-4 animate-spin" aria-hidden />
                      : <Trash2 className="size-4" aria-hidden />}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {skills.length > SHOWN && (
        <button type="button" className={s.quiet} aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? t("studio.skills.showFewer") : t("studio.skills.showAll", { count: skills.length })}
        </button>
      )}
    </section>
  );
}

function SkillForm({ previous, taken, canRunScripts, onCancel, onSaved }: {
  canRunScripts: boolean;
  previous?: PackageVersion;
  taken: string[];
  onCancel: () => void;
  onSaved: (item: PackageVersion) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const [source, setSource] = useState<"zip" | "github">("zip");
  const [file, setFile] = useState<File>();
  const [github, setGithub] = useState("");
  // Follows the file or folder until the user types a name.
  const [typed, setTyped] = useState<string>();
  const [share, setShare] = useState(false);
  const from = source === "zip" ? file?.name ?? "" : github;
  const name = typed ?? (previous ? nextVersionName(previous.name, taken) : suggestedName(from, taken));
  const duplicate = taken.some(item => item.trim().toLowerCase() === name.trim().toLowerCase());
  const save = useMutation({
    mutationFn: () => {
      const data = new FormData();
      data.set("name", name.trim());
      data.set("share_consent", String(share));
      if (source === "zip") data.set("file", file!);
      else data.set("github", github.trim());
      return api.uploadPackage(data);
    },
    onSuccess: onSaved,
  });
  const ready = !!name.trim() && !duplicate && (source === "zip" ? !!file : !!github.trim());

  useEffect(() => title.current?.focus(), []);

  return (
    // Not a <form>: this sits inside the evaluation's own form.
    <div
      role="group"
      aria-labelledby={`${id}-title`}
      className="mt-4 space-y-4 rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800/50"
      onKeyDown={event => {
        if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
        if (event.target.type !== "text" && event.target.type !== "url") return;
        event.preventDefault();
        if (ready && !save.isPending) save.mutate();
      }}
    >
      <div>
        <h4 id={`${id}-title`} ref={title} tabIndex={-1} className="font-semibold outline-none [overflow-wrap:anywhere]">
          {previous ? t("studio.skills.newVersionOf", { name: previous.name }) : t("studio.skills.add")}
        </h4>
        {previous && <p className={s.hint}>{t("studio.skills.staysSaved", { name: previous.name })}</p>}
      </div>
      <fieldset disabled={save.isPending} className="min-w-0 space-y-4">
        <div role="group" aria-label={t("studio.skills.source")} className="flex flex-wrap gap-2">
          {([["zip", t("studio.skills.zipFile")], ["github", t("studio.skills.githubFolder")]] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={source === value}
              className={source === value ? s.primary : s.secondary}
              onClick={() => { setSource(value); save.reset(); }}>
              {label}
            </button>
          ))}
        </div>
        {source === "github" ? (
          <Field label={t("studio.skills.githubLabel")} htmlFor={`${id}-github`}
            hint={t("studio.skills.githubHint")}>
            <input id={`${id}-github`} type="url" className={s.input} value={github}
              placeholder="https://github.com/organization/repository/tree/main/skills/your-skill"
              onChange={event => setGithub(event.target.value)} />
          </Field>
        ) : file ? (
          <SelectedFile file={file} onRemove={() => { setFile(undefined); save.reset(); }} />
        ) : (
          <Field label={t("studio.skills.zipFile")} htmlFor={`${id}-file`} hint={t("studio.skills.zipHint")}>
            <input id={`${id}-file`} type="file" accept=".zip" className={s.input}
              onChange={event => setFile(event.target.files?.[0])} />
          </Field>
        )}
        <Field label={t("studio.skills.name")} htmlFor={`${id}-name`}
          hint={duplicate ? undefined : t("studio.skills.nameHint")}>
          <input id={`${id}-name`} type="text" className={s.input} value={name} maxLength={100}
            aria-invalid={duplicate || undefined} aria-describedby={duplicate ? `${id}-duplicate` : undefined}
            onChange={event => setTyped(event.target.value)} />
        </Field>
        {duplicate && (
          <p id={`${id}-duplicate`} role="alert" className="text-sm text-amber-800 dark:text-amber-300">
            {t("studio.skills.duplicate")}{" "}
            <button type="button" className="font-medium underline" onClick={() => setTyped(nextVersionName(name, taken))}>
              {t("studio.skills.useName", { name: nextVersionName(name, taken) })}
            </button>
          </p>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={share} onChange={event => setShare(event.target.checked)} />
          <span>{t("studio.skills.share")}</span>
        </label>
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">{t("studio.skills.rules.title")}</summary>
          <ul className={`${s.hint} list-inside list-disc`}>
            <li>{t("studio.skills.rules.formats")}</li>
            <li>{t("studio.skills.rules.mainFile")}</li>
            <li>{canRunScripts
              ? t("studio.skills.rules.scripts")
              : t("studio.skills.rules.noScripts")}</li>
            <li>{t("studio.skills.rules.privacy")}</li>
            <li>{t("studio.skills.rules.public")}</li>
          </ul>
        </details>
      </fieldset>
      <FormFeedback error={save.error} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={s.primary} disabled={!ready || save.isPending} onClick={() => save.mutate()}>
          {save.isPending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
          {save.isPending ? t("studio.skills.saving") : previous ? t("studio.skills.saveVersion") : t("studio.skills.save")}
        </button>
        <button type="button" className={s.secondary} disabled={save.isPending} onClick={onCancel}>{t("common.cancel")}</button>
      </div>
    </div>
  );
}

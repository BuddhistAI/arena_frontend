import { useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, LoaderCircle, Trash2, Upload, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { contributionsApi as api } from "../../api/contributions";
import type { OfficialPackage, OfficialUpload } from "../../types/contributions";
import { FormFeedback } from "./FormUI";
import { formatDate, formStyles as s } from "./formUtils";
import { nextVersionName, suggestedName } from "./skillNames";

const KEY = ["admin", "officialPackages"];
const MAX_FILES = 20;

type Chosen = { file: File; name: string };

/** Names for new files: from each file name, never one already used. */
function named(files: File[], taken: string[], chosen: Chosen[]): Chosen[] {
  const used = [...taken, ...chosen.map(item => item.name)];
  return files.map(file => {
    const name = suggestedName(file.name, used) || nextVersionName("skill", used);
    used.push(name);
    return { file, name };
  });
}

/** A switch between every signed-in user and admins only. */
export function VisibilitySwitch({ on, label, busy, onChange }: {
  on: boolean;
  label: string;
  busy?: boolean;
  onChange: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy}
      className="inline-flex min-h-9 items-center gap-2 rounded-lg px-1 text-sm text-neutral-700 disabled:opacity-60 dark:text-neutral-300"
      onClick={() => onChange(!on)}>
      <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? "bg-primary-600" : "bg-neutral-300 dark:bg-neutral-600"}`}>
        <span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {on ? t("studio.admin.skills.allUsers") : t("studio.admin.skills.adminsOnly")}
    </button>
  );
}

/** Official skills: admins upload them here, and choose who may use each. */
export function SkillsAdmin() {
  const { t } = useTranslation();
  const cache = useQueryClient();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useQuery({ queryKey: KEY, queryFn: api.officialPackages });
  const skills = list.data ?? [];
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [github, setGithub] = useState("");
  const [shared, setShared] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<OfficialUpload>();
  const count = chosen.length + (github.trim() ? 1 : 0);
  const taken = skills.map(item => item.name);

  function add(files: File[]) {
    const zips = files.filter(file => file.name.toLowerCase().endsWith(".zip"));
    setResult(undefined);
    setChosen(current => [...current, ...named(zips, taken, current)].slice(0, MAX_FILES));
  }

  const refresh = (changed: OfficialPackage[]) => {
    cache.setQueryData<OfficialPackage[]>(KEY, (current = []) =>
      [...changed, ...current.filter(item => !changed.some(other => other.id === item.id))]);
    // The pickers list official skills too.
    void cache.invalidateQueries({ queryKey: ["packages"] });
  };

  const upload = useMutation({
    mutationFn: () => {
      const data = new FormData();
      for (const item of chosen) {
        data.append("files", item.file);
        data.append("names", item.name.trim());
      }
      if (github.trim()) {
        data.set("github", github.trim());
        data.set("github_name", suggestedName(github, [...taken, ...chosen.map(item => item.name)]));
      }
      data.set("shared", String(shared));
      return api.uploadOfficialPackages(data);
    },
    onSuccess: body => {
      refresh(body.created);
      setResult(body);
      const failed = new Set(body.failed.map(item => item.name));
      setChosen(current => current.filter(item => failed.has(item.name.trim())));
      if (!body.failed.length) setGithub("");
    },
  });

  const visibility = useMutation({
    mutationFn: ({ item, on }: { item: OfficialPackage; on: boolean }) => api.setOfficialVisibility(item.id, on),
    onSuccess: item => refresh([item]),
  });

  const remove = useMutation({
    mutationFn: (item: OfficialPackage) => api.deletePackage(item.id),
    onSuccess: (_, item) => {
      cache.setQueryData<OfficialPackage[]>(KEY, (current = []) => current.filter(other => other.id !== item.id));
      void cache.invalidateQueries({ queryKey: ["packages"] });
    },
  });
  const download = useMutation({ mutationFn: api.downloadPackage });

  const duplicate = (name: string, index: number) =>
    [...taken, ...chosen.filter((_, i) => i !== index).map(item => item.name)]
      .some(other => other.trim().toLowerCase() === name.trim().toLowerCase());
  const ready = count > 0 && chosen.every((item, index) => item.name.trim() && !duplicate(item.name, index));

  return (
    <div className="space-y-4">
      <section aria-labelledby={`${id}-add`} className={s.card}>
        <h2 id={`${id}-add`} className="text-lg font-semibold">{t("studio.admin.skills.addTitle")}</h2>
        <p className={s.hint}>{t("studio.admin.skills.addHint")}</p>

        <div
          className={`mt-4 rounded-xl border border-dashed p-5 text-center text-sm transition-colors ${dragging ? "border-primary-500 bg-primary-50 dark:bg-primary-900/30" : "border-neutral-300 dark:border-neutral-600"}`}
          onDragOver={event => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => { event.preventDefault(); setDragging(false); add(Array.from(event.dataTransfer.files)); }}
        >
          <Upload className="mx-auto size-5 text-neutral-500" aria-hidden />
          <p className="mt-2 text-neutral-700 dark:text-neutral-300">
            {t("studio.admin.skills.drop")}{" "}
            <button type="button" className="font-medium text-primary-700 underline-offset-4 hover:underline dark:text-primary-300"
              onClick={() => input.current?.click()}>
              {t("studio.admin.skills.choose")}
            </button>
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{t("studio.admin.skills.limits", { count: MAX_FILES })}</p>
          <input ref={input} type="file" accept=".zip" multiple className="sr-only" tabIndex={-1}
            aria-label={t("studio.admin.skills.choose")}
            onChange={event => { add(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
        </div>

        {chosen.length > 0 && (
          <ul className="mt-3 space-y-2" aria-label={t("studio.admin.skills.chosen")}>
            {chosen.map((item, index) => (
              <li key={`${item.file.name}:${index}`} className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 basis-40 truncate text-xs text-neutral-500 dark:text-neutral-400">{item.file.name}</span>
                <input type="text" className={`${s.input} min-w-0 flex-1 !py-1.5 !text-sm`} maxLength={100}
                  aria-label={t("studio.admin.skills.nameFor", { file: item.file.name })}
                  aria-invalid={duplicate(item.name, index) || undefined}
                  value={item.name}
                  onChange={event => setChosen(current => current.map((other, i) => i === index ? { ...other, name: event.target.value } : other))} />
                <button type="button" className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  aria-label={t("studio.admin.skills.removeFile", { file: item.file.name })}
                  onClick={() => setChosen(current => current.filter((_, i) => i !== index))}>
                  <X className="size-4" aria-hidden />
                </button>
                {duplicate(item.name, index) && (
                  <p role="alert" className="basis-full text-xs text-amber-800 dark:text-amber-300">{t("studio.skills.duplicate")}</p>
                )}
              </li>
            ))}
          </ul>
        )}

        <label className="mt-4 block text-sm font-medium" htmlFor={`${id}-github`}>{t("studio.admin.skills.github")}</label>
        <input id={`${id}-github`} type="url" className={`${s.input} mt-1`} value={github}
          placeholder="https://github.com/organization/repository/tree/main/skills/your-skill"
          onChange={event => { setGithub(event.target.value); setResult(undefined); }} />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <VisibilitySwitch on={shared} label={t("studio.admin.skills.newUploadsVisibility")} onChange={setShared} />
          <button type="button" className={s.primary} disabled={!ready || upload.isPending} onClick={() => upload.mutate()}>
            {upload.isPending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
            {upload.isPending ? t("studio.skills.saving") : count ? t("studio.admin.skills.upload", { count }) : t("studio.admin.skills.uploadNone")}
          </button>
        </div>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          {shared ? t("studio.admin.skills.newUploadsShared") : t("studio.admin.skills.newUploadsHidden")}
        </p>

        <div className="mt-3" aria-live="polite">
          {upload.isError && <FormFeedback error={upload.error} />}
          {result && result.created.length > 0 && (
            <FormFeedback success={t("studio.admin.skills.uploaded", { count: result.created.length })} />
          )}
          {result && result.failed.length > 0 && (
            <div role="alert" className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <p className="font-medium">{t("studio.admin.skills.failed", { count: result.failed.length })}</p>
              <ul className="mt-1 list-inside list-disc">
                {result.failed.map(item => <li key={item.name}><span className="font-medium">{item.name}</span>: {item.error}</li>)}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby={`${id}-list`} className={`${s.card} !p-0 overflow-hidden`}>
        <h2 id={`${id}-list`} className="px-5 pt-5 text-lg font-semibold sm:px-6">{t("studio.admin.skills.listTitle")}</h2>
        <p className={`${s.hint} px-5 sm:px-6`}>{t("studio.admin.skills.listHint")}</p>
        {list.isLoading ? (
          <p role="status" className={`${s.hint} px-5 py-4 sm:px-6`}>{t("studio.admin.skills.loading")}</p>
        ) : list.isError ? (
          <div className="px-5 py-4 sm:px-6"><FormFeedback error={list.error} /></div>
        ) : skills.length === 0 ? (
          <p className={`${s.hint} px-5 py-4 sm:px-6`}>{t("studio.admin.skills.empty")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-200 border-t border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
            {skills.map(item => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 sm:px-6">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    <span className="[overflow-wrap:anywhere]">{item.name}</span>
                    <OfficialBadge />
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                    {[
                      item.created_at && t("studio.skills.savedOn", { date: formatDate(item.created_at) }),
                      t("studio.skills.files", { count: item.manifest.length }),
                      item.owner && `@${item.owner}`,
                    ].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <p className="w-32 text-xs text-neutral-600 dark:text-neutral-400">
                  {item.used_in ? t("studio.admin.skills.usedIn", { count: item.used_in }) : t("studio.admin.skills.notUsed")}
                </p>
                <VisibilitySwitch on={item.shared}
                  label={t("studio.admin.skills.visibilityFor", { name: item.name })}
                  busy={visibility.isPending && visibility.variables.item.id === item.id}
                  onChange={on => visibility.mutate({ item, on })} />
                <div className="flex items-center gap-1">
                  <button type="button" className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    aria-label={t("studio.admin.skills.downloadLabel", { name: item.name })} title={t("studio.admin.skills.download")}
                    onClick={() => download.mutate(item.id)}>
                    <Download className="size-4" aria-hidden />
                  </button>
                  {item.owned && (
                    <button type="button" disabled={remove.isPending}
                      aria-label={t("studio.skills.deleteLabel", { name: item.name })} title={t("common.delete")}
                      className="rounded-lg p-2 text-neutral-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:hover:bg-red-950 dark:hover:text-red-300"
                      onClick={() => { if (window.confirm(t("studio.skills.deleteSharedConfirm", { name: item.name }))) remove.mutate(item); }}>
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
        {(visibility.isError || remove.isError || download.isError) && (
          <div className="px-5 pb-4 sm:px-6"><FormFeedback error={visibility.error ?? remove.error ?? download.error} /></div>
        )}
      </section>
    </div>
  );
}

export function OfficialBadge() {
  const { t } = useTranslation();
  return (
    <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
      {t("studio.admin.skills.official")}
    </span>
  );
}

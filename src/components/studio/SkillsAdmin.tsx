import { useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, LoaderCircle, Plus, Trash2, Upload, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { contributionsApi as api } from "../../api/contributions";
import type { OfficialPackage, OfficialUpload, SkillCollection } from "../../types/contributions";
import type { TermNames } from "../../types/platform";
import { filledNames } from "../platform/termNames";
import { FormFeedback } from "./FormUI";
import { formatDate, formStyles as s } from "./formUtils";
import { NEW_COLLECTION, SkillCollectionForm } from "./SkillCollectionForm";
import { collectionName, sortCollections } from "./skillGroups";
import { nextVersionName, suggestedName } from "./skillNames";
import { TermNamesFields } from "./TermNamesFields";

const KEY = ["admin", "officialPackages"];
const COLLECTIONS = ["admin", "skillCollections"];
const MAX_FILES = 20;

type Chosen = { file: File; name: string };
/** The open form: a new collection (for ``skill``, when a row asked for it), or new names for one. */
type Editing = { skill?: OfficialPackage; collection?: SkillCollection };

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

/** The collections, "No collection" and a way to make a new one, as options. */
function CollectionOptions({ collections }: { collections: SkillCollection[] }) {
  const { t } = useTranslation();
  return (
    <>
      <option value="">{t("studio.admin.skills.collections.none")}</option>
      {collections.map(item => <option key={item.id} value={item.id}>{collectionName(item)}</option>)}
      <option value={NEW_COLLECTION}>{t("studio.admin.skills.collections.newOption")}</option>
    </>
  );
}

/** Official skills: admins upload them here, sort them into collections, and
 * choose who may use each. */
export function SkillsAdmin() {
  const { t, i18n } = useTranslation();
  const cache = useQueryClient();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useQuery({ queryKey: KEY, queryFn: api.officialPackages });
  const skills = list.data ?? [];
  const collectionList = useQuery({ queryKey: COLLECTIONS, queryFn: api.skillCollections });
  const collections = sortCollections(collectionList.data ?? []);
  // Where uploads go: a collection's ID, none, or a new one named below.
  const [target, setTarget] = useState("");
  const [newNames, setNewNames] = useState<TermNames>({});
  const [editing, setEditing] = useState<Editing | null>(null);
  const [message, setMessage] = useState("");
  const status = useRef<HTMLDivElement>(null);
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

  const saveCollection = (saved: SkillCollection) => {
    cache.setQueryData<SkillCollection[]>(COLLECTIONS, (current = []) =>
      [...current.filter(item => item.id !== saved.id), saved]);
    // The pickers show the names too.
    void cache.invalidateQueries({ queryKey: ["packages"] });
  };

  const upload = useMutation({
    mutationFn: async () => {
      let collection = target;
      if (target === NEW_COLLECTION) {
        const created = await api.createSkillCollection(filledNames(newNames));
        saveCollection(created);
        // It exists now, so trying a refused upload again must not make it twice.
        collection = created.id;
        setTarget(created.id);
        setNewNames({});
      }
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
      if (collection) data.set("collection_id", collection);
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

  const move = useMutation({
    mutationFn: ({ item, collection }: { item: OfficialPackage; collection: SkillCollection | null }) =>
      api.setOfficialCollection(item.id, collection?.id ?? null),
    onSuccess: (item, { collection }) => {
      refresh([item]);
      setMessage(collection
        ? t("studio.admin.skills.collections.moved", { skill: item.name, name: collectionName(collection) })
        : t("studio.admin.skills.collections.movedOut", { skill: item.name }));
    },
  });

  const removeCollection = useMutation({
    mutationFn: (collection: SkillCollection) => api.deleteSkillCollection(collection.id),
    onSuccess: (_, collection) => {
      cache.setQueryData<SkillCollection[]>(COLLECTIONS, (current = []) => current.filter(item => item.id !== collection.id));
      cache.setQueryData<OfficialPackage[]>(KEY, (current = []) =>
        current.map(item => item.collection?.id === collection.id ? { ...item, collection: null } : item));
      void cache.invalidateQueries({ queryKey: ["packages"] });
      if (target === collection.id) setTarget("");
      setMessage(t("studio.admin.skills.collections.deleted", { name: collectionName(collection) }));
    },
  });

  // What was pressed has moved or gone, so keep keyboard users in the list.
  useEffect(() => { if (message) status.current?.focus({ preventScroll: true }); }, [message]);

  function edit(next: Editing | null) {
    setMessage("");
    move.reset();
    removeCollection.reset();
    setEditing(next);
  }

  function choose(item: OfficialPackage, value: string) {
    if (value === NEW_COLLECTION) return edit({ skill: item });
    edit(null);
    move.mutate({ item, collection: collections.find(other => other.id === value) ?? null });
  }

  function collectionSaved(saved: SkillCollection) {
    const skill = editing?.skill;
    saveCollection(saved);
    setEditing(null);
    setMessage(t(editing?.collection ? "studio.admin.skills.collections.saved" : "studio.admin.skills.collections.created", { name: collectionName(saved) }));
    if (skill) move.mutate({ item: skill, collection: saved });
  }

  const loose = skills.filter(item => !collections.some(other => other.id === item.collection?.id));
  const groups: { collection?: SkillCollection; items: OfficialPackage[] }[] = [
    ...collections.map(collection => ({ collection, items: skills.filter(item => item.collection?.id === collection.id) })),
    ...(loose.length ? [{ items: loose }] : []),
  ];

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
  const hasTarget = target !== NEW_COLLECTION || Object.keys(filledNames(newNames)).length > 0;
  const ready = count > 0 && hasTarget && chosen.every((item, index) => item.name.trim() && !duplicate(item.name, index));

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

        <label className="mt-4 block text-sm font-medium" htmlFor={`${id}-collection`}>{t("studio.admin.skills.collections.label")}</label>
        <select id={`${id}-collection`} className={`${s.input} mt-1`} value={target} disabled={upload.isPending}
          aria-describedby={`${id}-collection-hint`} onChange={event => setTarget(event.target.value)}>
          <CollectionOptions collections={collections} />
        </select>
        <p id={`${id}-collection-hint`} className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{t("studio.admin.skills.collections.uploadHint")}</p>
        {target === NEW_COLLECTION && (
          <div className="mt-3">
            <TermNamesFields value={newNames} onChange={setNewNames} primary={i18n.language}
              label={t("studio.admin.skills.collections.name")} disabled={upload.isPending} />
          </div>
        )}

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
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-3 sm:px-6">
          <div className="min-w-0 flex-1 basis-72">
            <h2 id={`${id}-list`} className="text-lg font-semibold">{t("studio.admin.skills.listTitle")}</h2>
            <p className={s.hint}>{t("studio.admin.skills.listHint")} {t("studio.admin.skills.collections.safe")}</p>
          </div>
          {collections.length > 0 && (
            <button type="button" className={s.secondary} onClick={() => edit({})}>
              <Plus className="size-4" aria-hidden />
              {t("studio.admin.skills.collections.new")}
            </button>
          )}
        </div>
        <div ref={status} tabIndex={-1} className="outline-none">
          {message && <div className="px-5 pb-4 sm:px-6"><FormFeedback success={message} /></div>}
        </div>
        {(move.isError || removeCollection.isError) && (
          <div className="px-5 pb-4 sm:px-6"><FormFeedback error={move.error ?? removeCollection.error} /></div>
        )}
        {collectionList.isSuccess && !collections.length && !editing && (
          <div className="border-t border-neutral-200 bg-neutral-50 px-5 py-6 text-center sm:px-6 dark:border-neutral-700 dark:bg-neutral-800/50">
            <h3 className="font-semibold">{t("studio.admin.skills.collections.emptyTitle")}</h3>
            <p className={`${s.hint} mb-3`}>{t("studio.admin.skills.collections.emptyHint")}</p>
            <button type="button" className={s.primary} onClick={() => edit({})}>{t("studio.admin.skills.collections.createFirst")}</button>
          </div>
        )}
        {editing && !editing.collection && (
          <SkillCollectionForm key={editing.skill?.id ?? "new"} onSaved={collectionSaved} onCancel={() => edit(null)}
            title={editing.skill
              ? t("studio.admin.skills.collections.newFor", { name: editing.skill.name })
              : t("studio.admin.skills.collections.new")} />
        )}
        {list.isLoading || collectionList.isLoading ? (
          <p role="status" className={`${s.hint} px-5 py-4 sm:px-6`}>{t("studio.admin.skills.loading")}</p>
        ) : list.isError || collectionList.isError ? (
          <div className="px-5 py-4 sm:px-6"><FormFeedback error={list.error ?? collectionList.error} /></div>
        ) : (
          <>
          {!skills.length && <p className={`${s.hint} px-5 pb-4 sm:px-6`}>{t("studio.admin.skills.empty")}</p>}
          {groups.map(({ collection, items }) => (
          <section key={collection?.id ?? "none"} aria-labelledby={`${id}-group-${collection?.id ?? "none"}`} className="border-t border-neutral-200 dark:border-neutral-700">
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 bg-neutral-100 px-5 py-1 sm:px-6 dark:bg-neutral-800">
              <h3 id={`${id}-group-${collection?.id ?? "none"}`} className="text-sm font-semibold [overflow-wrap:anywhere]">
                {collection ? collectionName(collection) : t("studio.admin.skills.collections.none")}{" "}
                <span className="font-normal text-neutral-600 dark:text-neutral-400">{t("studio.admin.skills.collections.count", { count: items.length })}</span>
              </h3>
              {collection && (
                <div className="flex">
                  <button type="button" className={s.quiet} aria-label={t("studio.admin.skills.collections.renameLabel", { name: collectionName(collection) })}
                    onClick={() => edit({ collection })}>
                    {t("studio.admin.skills.collections.rename")}
                  </button>
                  <button type="button" disabled={removeCollection.isPending}
                    aria-label={t("studio.admin.skills.collections.deleteLabel", { name: collectionName(collection) })} title={t("common.delete")}
                    className="rounded-lg p-2 text-neutral-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:hover:bg-red-950 dark:hover:text-red-300"
                    onClick={() => {
                      if (!window.confirm(t("studio.admin.skills.collections.deleteConfirm", { name: collectionName(collection) }))) return;
                      edit(null);
                      removeCollection.mutate(collection);
                    }}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              )}
            </div>
            {collection && editing?.collection?.id === collection.id && (
              <SkillCollectionForm collection={collection} onSaved={collectionSaved} onCancel={() => edit(null)}
                title={t("studio.admin.skills.collections.renameLabel", { name: collectionName(collection) })} />
            )}
            {!items.length && <p className={`${s.hint} px-5 pb-3 sm:px-6`}>{t("studio.admin.skills.collections.noSkills")}</p>}
          {items.length > 0 && <ul className="divide-y divide-neutral-200 border-t border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
            {items.map(item => (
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
                <select className={`${s.input} !w-44 !text-sm`} disabled={move.isPending}
                  aria-label={t("studio.admin.skills.collections.collectionOf", { name: item.name })}
                  value={move.isPending && move.variables.item.id === item.id ? move.variables.collection?.id ?? "" : collection?.id ?? ""}
                  onChange={event => choose(item, event.target.value)}>
                  <CollectionOptions collections={collections} />
                </select>
                <div className="w-36">
                  <VisibilitySwitch on={item.shared}
                    label={t("studio.admin.skills.visibilityFor", { name: item.name })}
                    busy={visibility.isPending && visibility.variables.item.id === item.id}
                    onChange={on => visibility.mutate({ item, on })} />
                </div>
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
          </ul>}
          </section>
          ))}
          </>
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

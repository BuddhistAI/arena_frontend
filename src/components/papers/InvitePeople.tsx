// The people whom an owner lets check texts or grade answers.
import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormFeedback } from "../studio/FormUI";
import { formStyles as s } from "../studio/formUtils";

export function InvitePeople({ title, access, path, people, queryKey, onAdd, onRemove }: {
  title: string;
  /** What they get to see; the link to `path` follows it. */
  access: string;
  path: string;
  people: { user_id: string; username: string }[];
  queryKey: string;
  onAdd: (person: string) => Promise<unknown>;
  onRemove: (user: string) => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const id = useId();
  const queryClient = useQueryClient();
  const [person, setPerson] = useState("");
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["platform", queryKey] });
  const add = useMutation({ mutationFn: () => onAdd(person.trim()), onSuccess: () => { setPerson(""); refresh(); } });
  const remove = useMutation({ mutationFn: onRemove, onSuccess: refresh });
  return (
    <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (person.trim()) add.mutate(); }}>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm leading-6">{access} <span className="font-medium [overflow-wrap:anywhere]">{`${window.location.origin}${path}`}</span></p>
      {people.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {people.map((entry) => (
            <li key={entry.user_id} className="inline-flex items-center rounded-lg border border-neutral-200 pl-3 text-sm dark:border-neutral-700">
              {entry.username}
              <button type="button" className={s.quiet} disabled={remove.isPending} aria-label={t("papers.fix.removePerson", { name: entry.username })}
                onClick={() => remove.mutate(entry.user_id)}><X size={16} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <label htmlFor={`${id}-person`} className={s.label}>{t("papers.fix.person")}</label>
        <div className="flex flex-wrap gap-2">
          <input id={`${id}-person`} className={`${s.input} max-w-sm flex-1`} maxLength={320} value={person} onChange={(event) => setPerson(event.target.value)} />
          <button type="submit" className={s.secondary} disabled={add.isPending || !person.trim()}><UserPlus size={17} aria-hidden="true" />{t("papers.fix.addPerson")}</button>
        </div>
      </div>
      <FormFeedback error={add.error ?? remove.error} />
    </form>
  );
}

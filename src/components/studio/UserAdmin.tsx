import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFunding } from "./useFunding";
import { formStyles as s, money } from "./formUtils";

interface Member {
  id: string;
  email: string;
  username: string;
  role: "admin" | "user" | "blocked";
  is_self: boolean;
  in_house: boolean;
}

interface Directory {
  total: number;
  member_count: number;
  usd: number;
  credits: number;
  items: Member[];
}

// Translation keys of each action's button and of its explanation.
const actions = {
  promote: ["studio.users.actions.promote", "studio.users.actions.promoteHint"],
  demote: ["studio.users.actions.demote", "studio.users.actions.demoteHint"],
  block: ["studio.users.actions.block", "studio.users.actions.blockHint"],
  unblock: ["studio.users.actions.unblock", "studio.users.actions.unblockHint"],
  grant: ["studio.users.actions.grant", "studio.users.actions.grantHint"],
  revoke: ["studio.users.actions.revoke", "studio.users.actions.revokeHint"],
};
type Action = keyof typeof actions;

export function UserAdmin() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [pending, setPending] = useState<{ person: Member; action: Action }>();
  const { data, isLoading, save, feedback } = useFunding<Directory>(
    "/admin/users?" +
      new URLSearchParams({ q: search, offset: String(offset) }),
  );

  function control(person: Member, action: Action) {
    return (
      <button
        type="button"
        className={
          s.quiet +
          (action === "block" ? " !text-red-700 dark:!text-red-300" : "")
        }
        disabled={save.isPending}
        onClick={() => {
          save.reset();
          setPending({ person, action });
        }}
      >
        {t(actions[action][0])}
      </button>
    );
  }

  return (
    <section aria-label={t("studio.admin.users")} className={s.card}>
      <h2 className="sr-only">{t("studio.admin.users")}</h2>
      <p className={s.hint}>{t("studio.users.intro")}</p>
      {data && (
        <div className="my-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-xl bg-neutral-50 p-4 text-sm dark:bg-neutral-800">
          <strong>{t("studio.users.inHouseBudget")}</strong>
          <span>{t("studio.users.available", { amount: money(data.usd) })}</span>
          <span>{t("studio.battles", { count: data.credits })}</span>
          <span>{t("studio.users.withAccess", { count: data.member_count })}</span>
        </div>
      )}
      <form
        className="my-4 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(
            String(new FormData(e.currentTarget).get("query") || "").trim(),
          );
          setOffset(0);
          setPending(undefined);
          save.reset();
        }}
      >
        <label className="min-w-0 flex-1 text-sm font-medium">
          {t("studio.users.find")}
          <input
            className={s.input + " mt-2"}
            name="query"
            type="search"
            maxLength={150}
            placeholder={t("studio.users.findPlaceholder")}
          />
        </label>
        <button disabled={save.isPending} className={s.primary}>
          {t("common.search")}
        </button>
      </form>
      {isLoading && <p role="status">{t("studio.users.loading")}</p>}
      {!pending && feedback}
      {data && (
        <>
          {!data.total && <p role="status">{t("studio.users.noMatches")}</p>}
          <ul className="divide-y divide-neutral-200 dark:divide-neutral-700">
            {data.items.map((person) => (
              <li key={person.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <h3 className="font-semibold">
                      {person.is_self
                        ? t("studio.users.self", { name: person.username })
                        : person.username}
                    </h3>
                    <p className="text-sm">{person.email}</p>
                    <p className={s.hint}>
                      {person.role === "admin"
                        ? t("studio.users.roles.admin")
                        : person.role === "blocked"
                          ? t("studio.users.roles.blocked")
                          : t("studio.users.roles.user")}
                      {person.in_house && ` · ${t("studio.users.inHouseAccess")}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap">
                    {person.role === "blocked" ? (
                      control(person, "unblock")
                    ) : (
                      <>
                        {!person.is_self &&
                          control(
                            person,
                            person.role === "admin" ? "demote" : "promote",
                          )}
                        {control(person, person.in_house ? "revoke" : "grant")}
                        {!person.is_self && control(person, "block")}
                      </>
                    )}
                  </div>
                </div>
                {pending?.person.id === person.id && (
                  <div
                    role="group"
                    aria-label={t("studio.users.confirmChange")}
                    className="mt-3 rounded-xl border border-neutral-300 p-4 text-sm [overflow-wrap:anywhere]"
                  >
                    <strong>
                      {t(actions[pending.action][0])} · {person.email}
                    </strong>
                    <p className="my-2">{t(actions[pending.action][1])}</p>
                    <button
                      disabled={save.isPending}
                      className={s.primary}
                      onClick={() =>
                        save.mutate(
                          {
                            route: "/admin/users",
                            body: {
                              user_id: person.id,
                              action: pending.action,
                            },
                          },
                          { onSuccess: () => setPending(undefined) },
                        )
                      }
                    >
                      {t(actions[pending.action][0])}
                    </button>
                    <button
                      disabled={save.isPending}
                      className={s.quiet}
                      onClick={() => {
                        save.reset();
                        setPending(undefined);
                      }}
                    >
                      {t("common.cancel")}
                    </button>
                    {feedback}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {data.total > 20 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                className={s.secondary}
                disabled={!offset || save.isPending}
                onClick={() => {
                  setPending(undefined);
                  setOffset(offset - 20);
                }}
              >
                {t("studio.users.previous")}
              </button>
              <span>
                {t("studio.users.range", { from: offset + 1, to: offset + data.items.length, total: data.total })}
              </span>
              <button
                className={s.secondary}
                disabled={offset + 20 >= data.total || save.isPending}
                onClick={() => {
                  setPending(undefined);
                  setOffset(offset + 20);
                }}
              >
                {t("studio.users.next")}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

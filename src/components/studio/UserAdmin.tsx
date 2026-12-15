import { useState } from "react";
import { Link } from "react-router-dom";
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

const actions = {
  promote: [
    "Make admin",
    "This gives full staff access, including user management, provider keys and funding controls.",
  ],
  demote: [
    "Remove admin",
    "This removes staff permissions. Shared budget access stays unchanged.",
  ],
  block: [
    "Block account",
    "This stops signed-in access, removes admin rights and removes all team memberships.",
  ],
  unblock: [
    "Unblock account",
    "This restores regular user access. Staff rights and team memberships must be granted separately.",
  ],
  grant: [
    "Grant budget access",
    "This person can transfer funds from the shared In-house balance to their evaluations.",
  ],
  revoke: [
    "Revoke budget access",
    "This stops future transfers. Funds already allocated to evaluations stay in place.",
  ],
};
type Action = keyof typeof actions;

export function UserAdmin() {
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
        {actions[action][0]}
      </button>
    );
  }

  return (
    <section aria-label="Users and access" className={s.card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Users and access</h2>
          <p className={s.hint}>
            Admin rights and access to the In-house budget are separate.
          </p>
        </div>
        <Link className={s.secondary} to="/studio?action=funding">
          Manage funding
        </Link>
      </div>
      {data && (
        <div className="my-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-xl bg-neutral-50 p-4 text-sm dark:bg-neutral-800">
          <strong>In-house budget</strong>
          <span>{money(data.usd)} available</span>
          <span>{data.credits} battles</span>
          <span>{data.member_count} with access</span>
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
          Find a user
          <input
            className={s.input + " mt-2"}
            name="query"
            type="search"
            maxLength={150}
            placeholder="Name, email or user ID"
          />
        </label>
        <button disabled={save.isPending} className={s.primary}>
          Search
        </button>
      </form>
      {isLoading && <p role="status">Loading accounts…</p>}
      {!pending && feedback}
      {data && (
        <>
          {!data.total && <p role="status">No matching users.</p>}
          <ul className="divide-y divide-neutral-200 dark:divide-neutral-700">
            {data.items.map((person) => (
              <li key={person.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <h3 className="font-semibold">
                      {person.username}
                      {person.is_self && " (you)"}
                    </h3>
                    <p className="text-sm">{person.email}</p>
                    <p className={s.hint}>
                      {person.role === "admin"
                        ? "Admin"
                        : person.role === "blocked"
                          ? "Blocked"
                          : "User"}
                      {person.in_house && " · In-house budget access"}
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
                    aria-label="Confirm access change"
                    className="mt-3 rounded-xl border border-neutral-300 p-4 text-sm [overflow-wrap:anywhere]"
                  >
                    <strong>
                      {actions[pending.action][0]} · {person.email}
                    </strong>
                    <p className="my-2">{actions[pending.action][1]}</p>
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
                      Confirm
                    </button>
                    <button
                      disabled={save.isPending}
                      className={s.quiet}
                      onClick={() => {
                        save.reset();
                        setPending(undefined);
                      }}
                    >
                      Cancel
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
                Previous
              </button>
              <span>
                {offset + 1}–{offset + data.items.length} of {data.total}
              </span>
              <button
                className={s.secondary}
                disabled={offset + 20 >= data.total || save.isPending}
                onClick={() => {
                  setPending(undefined);
                  setOffset(offset + 20);
                }}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

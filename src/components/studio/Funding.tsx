import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { arenaRequest } from "../../api/arenaRequest";
import { contributionsApi } from "../../api/contributions";
import { useFunding } from "./useFunding";
import { formStyles as s, money } from "./formUtils";
import { FormFeedback } from "./FormUI";

const root = "/platform/funding";
interface Provider {
  name: string;
  endpoint: string;
  key: string | null;
  models: string[];
}
interface Team {
  name: string;
  members?: string[];
  credits: number;
  usd: number;
}
interface WalletData {
  providers: Provider[];
  remaining: number;
  key: string | null;
  requested: boolean;
  active: boolean;
  usage: Record<string, number>;
  models: string[];
  favorites: string[];
}
interface Plan {
  teams: Team[];
  source: string;
  budget: number;
  personal_spent: number;
  sponsored_usd: number;
  remaining: number;
  credits_usd: number;
}
const fields = {
  allowance: "Free battles per new account",
  daily: "Daily sponsored battles per creator",
  monthly_usd: "Platform per month ($)",
  user_usd: "Creator per month ($)",
  evaluation_usd: "Free credits per evaluation ($)",
  input_price: "Input ceiling ($ per million tokens)",
  output_price: "Output ceiling ($ per million tokens)",
};
interface Policy {
  teams: Team[];
  providers: Provider[];
  predictions: string[];
  key: string | null;
  limits: (Record<keyof typeof fields, number> & { models: string[] }) | null;
  requests: string[];
  uncertain: string[];
  usage: number;
}

function KeyEditor({
  mask,
  staff = false,
  provider,
}: {
  mask: string | null;
  staff?: boolean;
  provider?: Provider;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const cache = useQueryClient();
  async function update(action: string, key?: string) {
    setBusy(true);
    setMessage("");
    try {
      await arenaRequest(
        root +
          "/key/" +
          action +
          "?platform=" +
          staff +
          "&provider=" +
          encodeURIComponent(provider?.name ?? ""),
        { method: "POST", body: key ? JSON.stringify({ key }) : undefined },
      );
      setMessage(
        action === "revoke"
          ? "Key revoked."
          : action === "test"
            ? "Key verified."
            : provider
              ? "Key saved. The provider will verify it on first use."
              : "Key verified and saved.",
      );
      await cache.invalidateQueries();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not verify key.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className={s.card}>
      <summary className="cursor-pointer break-words font-semibold">
        {staff ? "Platform" : "Personal"} {provider?.name ?? "OpenRouter"} key
        <span className={s.hint + " ml-2 font-normal"}>{mask || "Add key"}</span>
      </summary>
      <form
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem(
            "secret",
          ) as HTMLInputElement;
          void update("save", input.value.trim());
          input.value = "";
        }}
      >
        {provider && <p className={s.hint + " break-words"}>
          Linked to {provider.models.join(", ")} at {provider.endpoint}.
        </p>}
        {mask && <p className={s.hint}>
          Replacing or revoking stops queued calls. Active calls may still incur charges.
        </p>}
        <input
          className={s.input}
          name="secret"
          aria-label={(provider?.name ?? "OpenRouter") + " API key"}
          type="password"
          autoComplete="off"
          required
          placeholder={"Paste a key for " + (provider?.name ?? "OpenRouter")}
        />
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} className={s.primary}>
            {mask
              ? "Replace key"
              : provider
                ? "Save provider key"
                : "Verify and save"}
          </button>
          {mask && (
            <>
              {!provider && (
                <button
                  type="button"
                  disabled={busy}
                  className={s.secondary}
                  onClick={() => update("test")}
                >
                  Test key
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                className={s.quiet}
                onClick={() => update("revoke")}
              >
                Revoke
              </button>
            </>
          )}
        </div>
        <p role="status" className={s.hint}>
          {message}
        </p>
      </form>
    </details>
  );
}

export function Wallet() {
  const { data, save, feedback } = useFunding<WalletData>("");
  const [search, setSearch] = useState("");
  const models = useQuery({
    queryKey: ["walletModels"],
    queryFn: contributionsApi.availableModels,
    retry: false,
  });
  if (!data) return feedback;
  const found = models.data?.models
    .filter((m) =>
      search.trim()
        ? (m.name + " " + m.id)
            .toLowerCase()
            .includes(search.trim().toLowerCase())
        : data.favorites.includes(m.id) ||
          data.models.includes(m.id) ||
          data.providers?.some((p) => p.key && p.models.includes(m.id)),
    )
    .slice(0, 25);
  return (
    <div className="space-y-5">
      <section className={s.card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">
            {data.remaining} free battles remaining
          </h2>
          <button
            disabled={save.isPending || data.requested}
            className={s.secondary}
            onClick={() => save.mutate({ route: "/request" })}
          >
            {data.requested ? "Credits requested" : "Request more credits"}
          </button>
        </div>
        <p className={s.hint}>
          {data.active
            ? "Creators fund new responses. Voting is free."
            : "Sponsorship is inactive. Link your keys below and choose personal funding on your evaluation."}
        </p>
        {Object.keys(data.usage).length > 0 && <>
        <div className="my-4 grid gap-3 sm:grid-cols-3">
          {Object.entries(data.usage).map(([key, value]) => (
            <div
              className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800"
              key={key}
            >
              <span className="capitalize">{key}</span>
              <strong className="block text-xl">{money(value)}</strong>
            </div>
          ))}
        </div>
        <p className={s.hint}>
          Lifetime usage includes pending and unconfirmed charges.
        </p>
        </>}
        {feedback}
      </section>
      <KeyEditor mask={data.key} />
      {data.providers?.map((p) => (
        <KeyEditor key={p.name} provider={p} mask={p.key} />
      ))}
      <section className={s.card}>
        <h2 className="font-semibold">My models and sponsored models</h2>
        <p className={s.hint}>
          Linked keys work for both participants and judges.
        </p>
        <input
          type="search"
          aria-label="Search models"
          className={s.input + " my-3"}
          placeholder="Search by name, provider or ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <FormFeedback error={models.error} />
        {found?.map((m) => {
          const saved = data.favorites.includes(m.id);
          return (
            <div
              key={m.id}
              className="flex items-center justify-between gap-3 border-t border-neutral-200 py-2 dark:border-neutral-700"
            >
              <div className="min-w-0 break-words">
                {m.name}{" "}
                {data.models.includes(m.id) && (
                  <strong className="text-xs text-primary-600">
                    Sponsored
                  </strong>
                )}
                <p className={s.hint}>
                  {m.id} · {m.provider}
                </p>
              </div>
              <button
                className={s.quiet}
                disabled={save.isPending}
                onClick={() =>
                  save.mutate({
                    route: "/favorites",
                    method: "PUT",
                    body: saved
                      ? data.favorites.filter((id) => id !== m.id)
                      : [...data.favorites, m.id],
                  })
                }
              >
                {saved ? "Remove" : "Save"}
              </button>
            </div>
          );
        })}
        {found?.length === 0 && (
          <p className={s.hint}>
            {search.trim() ? "No matching models. Try a different name or ID." : "Search for a model to add it to your favorites."}
          </p>
        )}
      </section>
    </div>
  );
}

export function EvaluationFunding({ id }: { id: string }) {
  const route = "/evaluation/" + encodeURIComponent(id);
  const { data, save, feedback } = useFunding<Plan>(route);
  const wallet = useFunding<WalletData>("");
  const [source, setSource] = useState("");
  if (!wallet.data) return null;
  if (!data) return feedback;
  const linked = !!wallet.data.key || wallet.data.providers?.some((p) => p.key);
  const selection =
    source || (!wallet.data.active && linked ? "personal" : data.source);
  return (
    <>
      {data.teams?.map((t) => (
        <form
          key={t.name}
          className={s.card + " space-y-3"}
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            save.mutate({
              route: route + "/transfer",
              body: {
                team: t.name,
                credits: Number(form.get("credits")),
                usd: Number(form.get("usd")),
              },
            });
          }}
        >
          <h2 className="font-semibold">
            {t.name} · {t.credits} battles · {money(t.usd)}
          </h2>
          <p className={s.hint}>
            Move part of the team balance to this evaluation, then choose
            dedicated sponsorship.
          </p>
          <label className={s.label}>
            Battles to transfer
            <input
              name="credits"
              type="number"
              min={0}
              max={t.credits}
              defaultValue={0}
              required
              className={s.input}
            />
          </label>
          <label className={s.label}>
            USD to transfer
            <input
              name="usd"
              type="number"
              min={0}
              step="0.01"
              max={t.usd}
              defaultValue={0}
              required
              className={s.input}
            />
          </label>
          <button disabled={save.isPending} className={s.secondary}>
            Transfer to evaluation
          </button>
        </form>
      ))}
      <form
        className={s.card + " space-y-3"}
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({
            route,
            method: "PUT",
            body: {
              source: selection,
              budget: Number(new FormData(e.currentTarget).get("budget") || 0),
            },
          });
        }}
      >
        <h2 className="font-semibold">Evaluation funding</h2>
        <Link className={s.quiet} to="/studio?action=wallet">Link provider keys</Link>
        <p className={s.hint}>
          Current funding ·{" "}
          {data.source === "personal"
            ? "Personal provider keys"
            : data.source === "sponsored"
              ? "Evaluation sponsorship"
              : wallet.data.active
                ? "Credits"
                : "No sponsored allocation"}
          . This source covers generation for every participant. In-flight calls
          may be billed. Unconfirmed charges hold the maximum estimate.
        </p>
        <label className={s.label}>
          Funding source
          <select
            className={s.input}
            value={selection}
            onChange={(e) => setSource(e.target.value)}
          >
            <option disabled={!wallet.data.active} value="credits">
              My free credits · {wallet.data.remaining} battles ·{" "}
              {money(data.credits_usd)} evaluation balance
            </option>
            <option
              value="sponsored"
              disabled={data.remaining <= 0 && data.sponsored_usd <= 0}
            >
              Dedicated sponsorship · {data.remaining} battles ·{" "}
              {money(data.sponsored_usd)}
            </option>
            <option value="personal" disabled={!linked}>
              My provider keys ·{" "}
              {linked ? "Use each model’s linked key" : "Add a key in Studio"}
            </option>
          </select>
        </label>
        {selection === "personal" && (
          <label className={s.label}>
            Lifetime limit in USD · {money(data.personal_spent)} used
            <input
              className={s.input}
              name="budget"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue={data.budget}
              required
            />
          </label>
        )}
        <button className={s.secondary} disabled={save.isPending}>
          Save funding source
        </button>
        {feedback}
      </form>
    </>
  );
}

export function FundingAdmin() {
  const { data, save, feedback } = useFunding<Policy>("/admin");
  const [target, setTarget] = useState("user");
  const grant = useFunding<Policy>("/admin");
  const review = useFunding<Policy>("/admin");
  if (!data) return feedback;
  return (
    <div className="space-y-5">
      <KeyEditor mask={data.key} staff />
      {data.providers?.map((p) => (
        <KeyEditor staff key={p.name} provider={p} mask={p.key} />
      ))}
      <form
        className={s.card + " space-y-4"}
        onSubmit={(e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          save.mutate({
            route: "/admin",
            method: "PUT",
            body: {
              ...Object.fromEntries(
                Object.keys(fields).map((k) => [k, Number(values.get(k))]),
              ),
              models: String(values.get("models"))
                .split(/[,\s]+/)
                .filter(Boolean),
            },
          });
        }}
      >
        <h2 className="font-semibold">Inference limits</h2>
        <p className={s.hint}>
          {money(data.usage)} lifetime sponsored usage including reservations.
          Saving activates metering for all Studio voting evaluations. A zero
          budget blocks new sponsored generation.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
            <label key={k} className={s.label}>
              {fields[k]}
              <input
                required
                className={s.input}
                type="number"
                min={k.endsWith("price") ? 0.000001 : 0}
                step={k === "daily" || k === "allowance" ? 1 : "any"}
                name={k}
                defaultValue={
                  data.limits?.[k] ?? (k === "allowance" ? 20 : undefined)
                }
              />
            </label>
          ))}
        </div>
        <label className={s.label}>
          Sponsored model IDs, one per line
          <textarea
            name="models"
            rows={4}
            className={s.input}
            defaultValue={data.limits?.models.join("\n")}
          />
        </label>
        <button className={s.primary} disabled={save.isPending}>
          Save limits and activate
        </button>
        {feedback}
      </form>
      <form
        className={s.card + " space-y-3"}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          grant.save.mutate({
            route: "/admin/grants",
            body: {
              ...Object.fromEntries(form),
              ...(target === "in-house" ? {target: "team", identifier: "In-house"} : {}),
              members: String(form.get("members") || "")
                .split(/[,\s]+/)
                .filter(Boolean),
              credits: Number(form.get("credits")),
              usd: Number(form.get("usd")),
            },
          });
        }}
      >
        <h2 className="font-semibold">Credit requests and grants</h2>
        <p className={s.hint}>
          Pending requests · {data.requests.join(", ") || "None"}
        </p>
        <select className={s.input} name="target" aria-label="Grant type" value={target} onChange={e => setTarget(e.target.value)}>
          <option value="user">User</option>
          <option value="evaluation">Public or assigned evaluation</option>
          <option value="in-house">In-house budget</option>
          <option value="team">Other team</option>
        </select>
        {target === "in-house" ? (
          <p className={s.hint}>This adds to the shared balance. Manage membership in <Link className="underline" to="/studio?action=users">Users and access</Link>.</p>
        ) : <input
          key={target}
          name="identifier"
          className={s.input}
          required
          aria-label="Recipient ID"
          placeholder="User ID, evaluation ID or team name"
        />}
        {target === "team" && <label className={s.label}>
          Team member IDs (team grants only, replaces the full list)
          <textarea className={s.input} name="members" rows={2} />
        </label>}
        {data.teams?.map((t) => (
          <p key={t.name} className={s.hint}>
            {t.name} · {t.credits} battles · {money(t.usd)} ·{" "}
            {t.members?.join(", ")}
          </p>
        ))}
        <label className={s.label}>
          Additional battles
          <input
            name="credits"
            className={s.input}
            required
            type="number"
            min={0}
          />
        </label>
        <label className={s.label}>
          Additional USD (evaluation or team)
          <input
            name="usd"
            className={s.input}
            type="number"
            min={0}
            step="0.01"
          />
        </label>
        <button disabled={grant.save.isPending} className={s.secondary}>
          Apply grant
        </button>
        {grant.feedback}
      </form>
      {(data.uncertain.length > 0 || !!data.predictions?.length) && (
        <section className={s.card}>
          <h2 className="font-semibold">Billing review</h2>
          <p className={s.hint}>
            Verify the total with the provider. Zero releases the battle credit.
            This decision is final.
          </p>
          {[...data.uncertain, ...(data.predictions ?? [])].map((id) => (
            <form
              key={id}
              className="mt-4 space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                review.save.mutate({
                  route: data.predictions?.includes(id)
                    ? "/admin/predictions/" + id + "/settle"
                    : "/admin/settle/" + id,
                  body: {
                    billed_usd: Number(
                      new FormData(e.currentTarget).get("total"),
                    ),
                  },
                });
              }}
            >
              <label className={s.label}>
                Confirmed USD for {id}
                <input
                  className={s.input}
                  type="number"
                  step="any"
                  min={0}
                  name="total"
                  required
                />
              </label>
              <button className={s.secondary} disabled={review.save.isPending}>
                Settle charge
              </button>
            </form>
          ))}
          {review.feedback}
        </section>
      )}
    </div>
  );
}

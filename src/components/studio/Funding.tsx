import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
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
// Translation keys of the limits' labels.
const fields = {
  allowance: "studio.funding.limits.allowance",
  daily: "studio.funding.limits.daily",
  monthly_usd: "studio.funding.limits.monthlyUsd",
  user_usd: "studio.funding.limits.userUsd",
  evaluation_usd: "studio.funding.limits.evaluationUsd",
  input_price: "studio.funding.limits.inputPrice",
  output_price: "studio.funding.limits.outputPrice",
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
  const { t } = useTranslation();
  const providerName = provider?.name ?? "OpenRouter";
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
          ? t("studio.keys.revoked")
          : action === "test"
            ? t("studio.keys.verified")
            : provider
              ? t("studio.keys.savedUnverified")
              : t("studio.keys.verifiedSaved"),
      );
      await cache.invalidateQueries();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : t("studio.keys.verifyFailed"),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className={s.card}>
      <summary className="cursor-pointer break-words font-semibold">
        {staff
          ? t("studio.keys.platformKey", { provider: providerName })
          : t("studio.keys.personalKey", { provider: providerName })}
        <span className={s.hint + " ml-2 font-normal"}>{mask || t("studio.keys.addKey")}</span>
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
          {t("studio.keys.linkedTo", { models: provider.models.join(", "), endpoint: provider.endpoint })}
        </p>}
        {mask && <p className={s.hint}>
          {t("studio.keys.replaceWarning")}
        </p>}
        <input
          className={s.input}
          name="secret"
          aria-label={t("studio.keys.apiKeyLabel", { provider: providerName })}
          type="password"
          autoComplete="off"
          required
          placeholder={t("studio.keys.pastePlaceholder", { provider: providerName })}
        />
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} className={s.primary}>
            {mask
              ? t("studio.keys.replace")
              : provider
                ? t("studio.keys.saveProvider")
                : t("studio.keys.verifyAndSave")}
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
                  {t("studio.keys.test")}
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                className={s.quiet}
                onClick={() => update("revoke")}
              >
                {t("studio.keys.revoke")}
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
  const { t } = useTranslation();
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
            {t("studio.wallet.freeBattles", { count: data.remaining })}
          </h2>
          <button
            disabled={save.isPending || data.requested}
            className={s.secondary}
            onClick={() => save.mutate({ route: "/request" })}
          >
            {data.requested ? t("studio.wallet.requested") : t("studio.wallet.request")}
          </button>
        </div>
        <p className={s.hint}>
          {data.active
            ? t("studio.wallet.active")
            : t("studio.wallet.inactive")}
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
          {t("studio.wallet.usageHint")}
        </p>
        </>}
        {feedback}
      </section>
      <KeyEditor mask={data.key} />
      {data.providers?.map((p) => (
        <KeyEditor key={p.name} provider={p} mask={p.key} />
      ))}
      <section className={s.card}>
        <h2 className="font-semibold">{t("studio.wallet.modelsTitle")}</h2>
        <p className={s.hint}>
          {t("studio.wallet.modelsHint")}
        </p>
        <input
          type="search"
          aria-label={t("studio.wallet.searchModels")}
          className={s.input + " my-3"}
          placeholder={t("studio.wallet.searchPlaceholder")}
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
                    {t("studio.wallet.sponsored")}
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
                {saved ? t("studio.wallet.remove") : t("common.save")}
              </button>
            </div>
          );
        })}
        {found?.length === 0 && (
          <p className={s.hint}>
            {search.trim() ? t("studio.wallet.noMatches") : t("studio.wallet.searchHint")}
          </p>
        )}
      </section>
    </div>
  );
}

export function EvaluationFunding({ id }: { id: string }) {
  const { t } = useTranslation();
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
      {data.teams?.map((team) => (
        <form
          key={team.name}
          className={s.card + " space-y-3"}
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            save.mutate({
              route: route + "/transfer",
              body: {
                team: team.name,
                credits: Number(form.get("credits")),
                usd: Number(form.get("usd")),
              },
            });
          }}
        >
          <h2 className="font-semibold">
            {t("studio.funding.teamBalance", { name: team.name, count: team.credits, usd: money(team.usd) })}
          </h2>
          <p className={s.hint}>
            {t("studio.funding.transferHint")}
          </p>
          <label className={s.label}>
            {t("studio.funding.battlesToTransfer")}
            <input
              name="credits"
              type="number"
              min={0}
              max={team.credits}
              defaultValue={0}
              required
              className={s.input}
            />
          </label>
          <label className={s.label}>
            {t("studio.funding.usdToTransfer")}
            <input
              name="usd"
              type="number"
              min={0}
              step="0.01"
              max={team.usd}
              defaultValue={0}
              required
              className={s.input}
            />
          </label>
          <button disabled={save.isPending} className={s.secondary}>
            {t("studio.funding.transfer")}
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
        <h2 className="font-semibold">{t("studio.funding.title")}</h2>
        <Link className={s.quiet} to="/studio?action=wallet">{t("studio.funding.linkKeys")}</Link>
        <p className={s.hint}>
          {t("studio.funding.current", {
            source:
              data.source === "personal"
                ? t("studio.funding.sources.personal")
                : data.source === "sponsored"
                  ? t("studio.funding.sources.sponsored")
                  : wallet.data.active
                    ? t("studio.funding.sources.credits")
                    : t("studio.funding.sources.none"),
          })}
        </p>
        <label className={s.label}>
          {t("studio.funding.source")}
          <select
            className={s.input}
            value={selection}
            onChange={(e) => setSource(e.target.value)}
          >
            <option disabled={!wallet.data.active} value="credits">
              {t("studio.funding.options.credits", { count: wallet.data.remaining, usd: money(data.credits_usd) })}
            </option>
            <option
              value="sponsored"
              disabled={data.remaining <= 0 && data.sponsored_usd <= 0}
            >
              {t("studio.funding.options.sponsored", { count: data.remaining, usd: money(data.sponsored_usd) })}
            </option>
            <option value="personal" disabled={!linked}>
              {linked ? t("studio.funding.options.personal") : t("studio.funding.options.personalMissing")}
            </option>
          </select>
        </label>
        {selection === "personal" && (
          <label className={s.label}>
            {t("studio.funding.lifetimeLimit", { used: money(data.personal_spent) })}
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
          {t("studio.funding.save")}
        </button>
        {feedback}
      </form>
    </>
  );
}

export function FundingAdmin() {
  const { t } = useTranslation();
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
        <h2 className="font-semibold">{t("studio.funding.admin.limitsTitle")}</h2>
        <p className={s.hint}>
          {t("studio.funding.admin.limitsHint", { amount: money(data.usage) })}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
            <label key={k} className={s.label}>
              {t(fields[k])}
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
          {t("studio.funding.admin.sponsoredModels")}
          <textarea
            name="models"
            rows={4}
            className={s.input}
            defaultValue={data.limits?.models.join("\n")}
          />
        </label>
        <button className={s.primary} disabled={save.isPending}>
          {t("studio.funding.admin.saveLimits")}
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
        <h2 className="font-semibold">{t("studio.funding.admin.grantsTitle")}</h2>
        <p className={s.hint}>
          {t("studio.funding.admin.pending", { requests: data.requests.join(", ") || t("studio.funding.admin.none") })}
        </p>
        <select className={s.input} name="target" aria-label={t("studio.funding.admin.grantType")} value={target} onChange={e => setTarget(e.target.value)}>
          <option value="user">{t("studio.funding.admin.targets.user")}</option>
          <option value="evaluation">{t("studio.funding.admin.targets.evaluation")}</option>
          <option value="in-house">{t("studio.funding.admin.targets.inHouse")}</option>
          <option value="team">{t("studio.funding.admin.targets.team")}</option>
        </select>
        {target === "in-house" ? (
          <p className={s.hint}><Trans i18nKey="studio.funding.admin.inHouseHint" components={{ link: <Link className="underline" to="/studio?action=users" /> }} /></p>
        ) : <input
          key={target}
          name="identifier"
          className={s.input}
          required
          aria-label={t("studio.funding.admin.recipient")}
          placeholder={t("studio.funding.admin.recipientPlaceholder")}
        />}
        {target === "team" && <label className={s.label}>
          {t("studio.funding.admin.members")}
          <textarea className={s.input} name="members" rows={2} />
        </label>}
        {data.teams?.map((team) => (
          <p key={team.name} className={s.hint}>
            {t("studio.funding.teamBalance", { name: team.name, count: team.credits, usd: money(team.usd) })} ·{" "}
            {team.members?.join(", ")}
          </p>
        ))}
        <label className={s.label}>
          {t("studio.funding.admin.additionalBattles")}
          <input
            name="credits"
            className={s.input}
            required
            type="number"
            min={0}
          />
        </label>
        <label className={s.label}>
          {t("studio.funding.admin.additionalUsd")}
          <input
            name="usd"
            className={s.input}
            type="number"
            min={0}
            step="0.01"
          />
        </label>
        <button disabled={grant.save.isPending} className={s.secondary}>
          {t("studio.funding.admin.applyGrant")}
        </button>
        {grant.feedback}
      </form>
      {(data.uncertain.length > 0 || !!data.predictions?.length) && (
        <section className={s.card}>
          <h2 className="font-semibold">{t("studio.funding.admin.billingTitle")}</h2>
          <p className={s.hint}>
            {t("studio.funding.admin.billingHint")}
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
                {t("studio.funding.admin.confirmedUsd", { id })}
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
                {t("studio.funding.admin.settle")}
              </button>
            </form>
          ))}
          {review.feedback}
        </section>
      )}
    </div>
  );
}

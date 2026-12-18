import { AlertCircle, ArrowDown, ArrowUp, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { useScorers } from "../../hooks/useChallenges";
import type { JsonSchema, Scorer, ScorerParameter } from "../../types/challenge";
import { scorerExplanations } from "../../content/docs/scorerExplanations";
import DocsMarkdown from "./DocsMarkdown";

// JSON Schema type names (string, integer, object) stay as they are.
const typeName = (schema: JsonSchema, t: TFunction): string => {
  if (schema.type === "array") {
    if (!schema.items) return t("docsPage.scorers.list");
    const item = typeName(schema.items, t);
    return t("docsPage.scorers.listOf", {
      item: item === "object" ? t("docsPage.scorers.objects") : item,
    });
  }
  if (schema.type === "object") return "object";
  return schema.type ?? "any";
};

const json = (value: unknown) => JSON.stringify(value);

// The fields of an object, or of each object in a list, one per row.
const FieldList = ({ schema }: { schema: JsonSchema }) => {
  const { t } = useTranslation();
  const fields = Object.entries(schema.properties ?? {});
  if (fields.length === 0) return null;
  const required = new Set(schema.required ?? []);
  return (
    <ul className="mt-1.5 space-y-1 border-l-2 border-neutral-200 dark:border-neutral-700 pl-3">
      {fields.map(([name, field]) => (
        <li key={name} className="text-sm">
          <code className="font-mono font-medium text-neutral-800 dark:text-neutral-100">{name}</code>{" "}
          <span className="text-neutral-500 dark:text-neutral-400">
            {typeName(field, t)}
            {required.has(name) ? "" : t("docsPage.scorers.optional")}
            {field.minimum !== undefined ? `, ≥ ${field.minimum}` : ""}
          </span>
          {field.description && (
            <span className="text-neutral-600 dark:text-neutral-300">: {field.description}</span>
          )}
        </li>
      ))}
    </ul>
  );
};

// The shape of one Input, Reference or Prediction value, read from its JSON Schema.
const ValueShape = ({ label, schema }: { label: string; schema?: JsonSchema }) => {
  const { t } = useTranslation();
  if (!schema) return null;
  const objectSchema = schema.type === "array" ? schema.items : schema;
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-neutral-700 dark:text-neutral-300">
        {schema.type ? (
          <span className="font-mono">{typeName(schema, t)}</span>
        ) : (
          <span className="italic">{t("docsPage.scorers.notRead")}</span>
        )}
        {schema.description && <span>{schema.type ? ": " : " · "}{schema.description}</span>}
        {objectSchema?.type === "object" && <FieldList schema={objectSchema} />}
      </dd>
    </div>
  );
};

const ParameterRow = ({ name, parameter }: { name: string; parameter: ScorerParameter }) => {
  const range = [
    parameter.exclusiveMinimum !== undefined ? `> ${parameter.exclusiveMinimum}` : null,
    parameter.minimum !== undefined ? `≥ ${parameter.minimum}` : null,
    parameter.maximum !== undefined ? `≤ ${parameter.maximum}` : null,
    parameter.exclusiveMaximum !== undefined ? `< ${parameter.exclusiveMaximum}` : null,
  ].filter(Boolean);
  return (
    <tr>
      <td className="border-t border-neutral-200 dark:border-neutral-700 px-3 py-2 align-top">
        <code className="font-mono font-medium text-neutral-800 dark:text-neutral-100">{name}</code>
      </td>
      <td className="border-t border-neutral-200 dark:border-neutral-700 px-3 py-2 align-top whitespace-nowrap">
        <code className="font-mono">{json(parameter.default)}</code>
      </td>
      <td className="border-t border-neutral-200 dark:border-neutral-700 px-3 py-2 align-top">
        {parameter.description}
        {range.length > 0 && (
          <span className="text-neutral-500 dark:text-neutral-400"> ({range.join(", ")})</span>
        )}
      </td>
    </tr>
  );
};

const ScorerCard = ({ scorer }: { scorer: Scorer }) => {
  const { t } = useTranslation();
  const parameters = Object.entries(scorer.parameter_schema.properties ?? {});
  const lowerIsBetter = scorer.direction === "lower_is_better";
  const explanation = scorerExplanations[scorer.name];
  return (
    <article
      id={`scorer-${scorer.name}`}
      className="scroll-mt-6 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-5 shadow-sm"
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-base font-semibold text-neutral-800 dark:text-neutral-100">{scorer.label}</h4>
          <code className="font-mono text-sm text-neutral-500 dark:text-neutral-400">{scorer.name}</code>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
            lowerIsBetter
              ? "bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300"
              : "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300"
          }`}
        >
          {lowerIsBetter ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
          {lowerIsBetter
            ? t("docsPage.scorers.lowerIsBetter")
            : t("docsPage.scorers.higherIsBetter")}
        </span>
      </header>

      {explanation && (
        <div className="mt-3 text-sm">
          <DocsMarkdown text={explanation} />
        </div>
      )}

      <h5 className="mt-4 mb-1.5 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
        {t("docsPage.scorers.parameters")}
      </h5>
      {parameters.length === 0 ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">{t("docsPage.scorers.none")}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
          <table className="w-full text-sm text-neutral-700 dark:text-neutral-300">
            <thead className="bg-neutral-100 dark:bg-neutral-900">
              <tr>
                <th className="px-3 py-2 text-left font-semibold">{t("docsPage.scorers.name")}</th>
                <th className="px-3 py-2 text-left font-semibold">{t("docsPage.scorers.default")}</th>
                <th className="px-3 py-2 text-left font-semibold">{t("docsPage.scorers.meaning")}</th>
              </tr>
            </thead>
            <tbody>
              {parameters.map(([name, parameter]) => (
                <ParameterRow key={name} name={name} parameter={parameter} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {scorer.public_summary.length > 0 && (
        <>
          <h5 className="mt-4 mb-1.5 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {t("docsPage.scorers.publicSummary")}
          </h5>
          <p className="text-sm text-neutral-700 dark:text-neutral-300">
            {scorer.public_summary.map((entry) => entry.label).join(" · ")}
          </p>
        </>
      )}

      {(scorer.input_schema || scorer.reference_schema || scorer.prediction_schema) && (
        <>
          <h5 className="mt-4 mb-1.5 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {t("docsPage.scorers.valueShapes")}
          </h5>
          <dl className="space-y-2.5">
            <ValueShape label={t("docsPage.scorers.input")} schema={scorer.input_schema} />
            <ValueShape label={t("docsPage.scorers.reference")} schema={scorer.reference_schema} />
            <ValueShape label={t("docsPage.scorers.prediction")} schema={scorer.prediction_schema} />
          </dl>
        </>
      )}
    </article>
  );
};

// One card per Scorer the backend lists, so the docs never drift from the registry.
const ScorerCards = () => {
  const { t } = useTranslation();
  const { data: scorers, isLoading, isError } = useScorers();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
        <Loader2 className="h-4 w-4 animate-spin" /> {t("docsPage.scorers.loading")}
      </div>
    );
  }
  if (isError || !scorers) {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-700 dark:text-red-300">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        {t("docsPage.scorers.loadError")}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {scorers.map((scorer) => (
        <ScorerCard key={scorer.name} scorer={scorer} />
      ))}
    </div>
  );
};

export default ScorerCards;

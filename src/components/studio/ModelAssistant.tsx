import { useMutation } from "@tanstack/react-query";
import { RotateCcw, Send, Sparkles } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { contributionsApi } from "../../api/contributions";
import type {
  ModelAssistantContext,
  ModelAssistantRequest,
  ModelSuggestion,
  ModelSuggestions,
} from "../../types/contributions";
import type { SourceDetails } from "../../types/platform";
import { Field } from "./FormUI";
import { errorText, formStyles } from "./formUtils";

// A chat in step 3 that suggests models to compare and, for AI grading,
// judges. Its one question is the app's own, never the model's: where the
// questions come from (the step 4 fields, with their examples). The server
// then picks the models, with no budget or goal to set, and the model only
// explains them and takes follow-ups. Nothing reaches the form until "Add to
// this step". After that it offers to give the models a saved skill: the
// app's own steps too, done by the form.

type Step = "source" | "skillOffer" | "skillPick" | "skillHow";

interface Message {
  role: "user" | "assistant";
  text: string;
  choices?: string[];
  local?: boolean; // the app's own questions: shown, never sent
  step?: Step; // what this question's answers do while it is the last message
  options?: { label: string; value: string }[]; // the answers of a local step
}

// The source fields asked in the chat: the ones suggestions match on, and
// those that place them. The rest stay in step 4.
const SOURCE_STEP_FIELDS: Record<"curriculum" | "text", (keyof SourceDetails)[]> = {
  curriculum: ["tradition", "monastery", "college", "subject", "class_level", "textbook_tradition"],
  text: ["texts_covered", "tradition", "subject"],
};

export interface AssistantChoice {
  models: string[];
  judges: string[];
}

const LOCALES: ModelAssistantRequest["locale"][] = ["en", "bo", "zh-Hans", "zh-Hant"];
const MAX_MESSAGES = 20;
const MAX_TEXT = 2000;

const languageName = (code: string, locale: string) => {
  try {
    return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
};

export default function ModelAssistant({
  context,
  onApply,
  onSourceDetails,
  sourceQuestion,
  sourceVariant = "curriculum",
  skills,
  onSkill,
  onSharedSkill,
}: {
  context: ModelAssistantContext;
  onApply: (choice: AssistantChoice) => void;
  onSourceDetails: (details: SourceDetails) => void;
  sourceQuestion: string; // e.g. "Where do these questions come from?"
  sourceVariant?: "curriculum" | "text";
  /** Saved skills each model may get (human grading), or undefined when all models share one skill. */
  skills?: { id: string; name: string }[];
  /** Gives every model the skill; returns what it did, in words. */
  onSkill?: (id: string, keepRaw: boolean) => string;
  /** With one skill for all models: switch the instructions to importing one. */
  onSharedSkill?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const judging = context.methods.includes("ai");
  const greeting = (): Message => ({
    role: "assistant",
    local: true,
    text: t(judging ? "studioSetup.assistant.greetingJudges" : "studioSetup.assistant.greeting"),
    choices: [t("studioSetup.assistant.start")],
  });
  const [messages, setMessages] = useState<Message[]>(() => [greeting()]);
  const [draft, setDraft] = useState("");
  const [suggestion, setSuggestion] = useState<ModelSuggestions | null>(null);
  const [suggestionAt, setSuggestionAt] = useState(0); // the message the suggestion came with
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null); // what "Add to this step" did
  const [sourceSaved, setSourceSaved] = useState(false);
  const [source, setSource] = useState<SourceDetails>({});
  const [skill, setSkill] = useState<{ id: string; name: string } | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const locale = LOCALES.find((code) => code === i18n.language) ?? "en";
  const sourceFields = SOURCE_STEP_FIELDS[sourceVariant];

  const chat = useMutation({
    mutationFn: ({ history, suggest, details }: {
      history: Message[]; suggest?: ModelAssistantRequest["suggest"]; details?: SourceDetails | null;
    }) =>
      contributionsApi.modelAssistant({
        // Details typed a moment ago are not in the form's context yet.
        context: details === undefined ? context : { ...context, source_details: details },
        locale,
        messages: history
          .filter((message) => !message.local && message.text.trim())
          .slice(-MAX_MESSAGES)
          .map(({ role, text }) => ({ role, text: text.slice(0, MAX_TEXT) })),
        ...(suggest && { suggest }),
      }),
    onSuccess: (reply, { history }) => {
      setMessages((current) => [...current, { role: "assistant", text: reply.reply, choices: reply.choices }]);
      if (reply.suggestion) {
        setSuggestion(reply.suggestion);
        setSuggestionAt(history.length);
        setExcluded(new Set());
        setNotice(null);
      }
      if (reply.source_details && Object.keys(reply.source_details).length) {
        onSourceDetails(reply.source_details);
        setSourceSaved(true);
      }
    },
  });

  useEffect(() => {
    log.current?.scrollTo?.({ top: log.current.scrollHeight });
  }, [messages, suggestion, chat.isPending]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || chat.isPending) return;
    const history = [...messages, { role: "user" as const, text: trimmed }];
    setMessages(history);
    setDraft("");
    chat.mutate({ history });
  };
  // Suggest from what is known: the server picks the models before the
  // model explains them.
  const suggestNow = (history: Message[], details?: SourceDetails | null) => {
    setMessages(history);
    chat.mutate({ history, suggest: { goal: "best" }, details });
  };
  // "Help me choose": ask where the questions come from, unless step 4
  // already says.
  const begin = (choice: string) => {
    const after = [...messages, { role: "user" as const, text: choice }];
    const known = sourceFields.some((key) => context.source_details?.[key]?.trim());
    if (known) return suggestNow(after);
    setSource({});
    setMessages([...after, { role: "assistant", local: true, step: "source", text: sourceQuestion }]);
  };
  const saveSource = (skip: boolean) => {
    const filled = Object.fromEntries(
      sourceFields.map((key) => [key, source[key]?.trim()]).filter(([, value]) => value),
    ) as SourceDetails;
    const saved = !skip && Object.keys(filled).length > 0;
    if (saved) {
      onSourceDetails(filled);
      setSourceSaved(true);
    }
    const text = saved ? sourceFields.map((key) => filled[key]).filter(Boolean).join(" · ") : t("studioSetup.assistant.skipSource");
    suggestNow([...messages, { role: "user", text }], saved ? { ...context.source_details, ...filled } : undefined);
  };
  const startOver = () => {
    chat.reset();
    setMessages([greeting()]);
    setSuggestion(null);
    setExcluded(new Set());
    setNotice(null);
    setSourceSaved(false);
    setDraft("");
    setSource({});
    setSkill(null);
  };
  const toggle = (id: string) =>
    setExcluded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const kept = (items: ModelSuggestion[]) => items.filter((item) => !excluded.has(item.model_id)).map((item) => item.model_id);
  const apply = () => {
    if (!suggestion) return;
    const choice = { models: kept(suggestion.contestants), judges: judging ? kept(suggestion.judges) : [] };
    onApply(choice);
    if (onSkill || onSharedSkill)
      setMessages((current) => {
        const previous = current[current.length - 1];
        if (previous?.step?.startsWith("skill")) return current;
        // Keep the model's follow-ups ("Why these models?") next to the offer.
        return [...current, { ...skillOffer(), choices: previous?.local ? undefined : previous?.choices }];
      });
    setNotice(
      judging
        ? t("studioSetup.assistant.appliedJudges", { models: choice.models.length, judges: choice.judges.length })
        : t("studioSetup.assistant.applied", { count: choice.models.length }),
    );
  };
  const skillOffer = (): Message => ({
    role: "assistant", local: true, step: "skillOffer", text: t("studioSetup.assistant.skill.question"),
    options: [{ label: t("studioSetup.assistant.skill.offer"), value: "offer" }],
  });
  const say = (answer: string, reply: Omit<Message, "role" | "local">) =>
    setMessages((current) => [...current, { role: "user", text: answer }, { role: "assistant", local: true, ...reply }]);
  // The app's own steps for giving the models a skill.
  const answer = (step: Step | undefined, option: { label: string; value: string }) => {
    if (step === "skillOffer") {
      if (!skills) {
        onSharedSkill?.();
        return say(option.label, { text: t("studioSetup.assistant.skill.shared", {
          section: t("studioSetup.setup.instructions"), button: t("studioSetup.setup.importSkill"),
        }) });
      }
      if (!skills.length) return say(option.label, { text: t("studioSetup.assistant.skill.none") });
      return say(option.label, {
        step: "skillPick", text: t("studioSetup.assistant.skill.which"),
        options: skills.map((item) => ({ label: item.name, value: item.id })),
      });
    }
    if (step === "skillPick") {
      setSkill({ id: option.value, name: option.label });
      return say(option.label, {
        step: "skillHow", text: t("studioSetup.assistant.skill.how", { skill: option.label }),
        options: [
          { label: t("studioSetup.assistant.skill.compare"), value: "compare" },
          { label: t("studioSetup.assistant.skill.every"), value: "every" },
        ],
      });
    }
    if (step === "skillHow" && skill) {
      const done = onSkill?.(skill.id, option.value === "compare") ?? "";
      say(option.label, {
        step: "skillOffer", text: [done, t("studioSetup.assistant.skill.changeBelow")].filter(Boolean).join(" "),
        options: [{ label: t("studioSetup.assistant.skill.another"), value: "offer" }],
      });
    }
  };
  const reason = (item: ModelSuggestion) => {
    const params = item.reason.params;
    return t(`studioSetup.assistant.reasons.${item.reason.code}`, {
      ...params,
      count: Number(params.evaluations ?? 0),
      where: params.tier ? t(`studioSetup.assistant.tiers.${params.tier}`) : "",
      language: params.language ? languageName(String(params.language), i18n.language) : "",
      date: params.released_at ?? "",
    });
  };
  const last = messages[messages.length - 1];

  const card = (item: ModelSuggestion) => (
    <li key={item.model_id}>
      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-900">
        <input
          type="checkbox"
          className="mt-1"
          checked={!excluded.has(item.model_id)}
          onChange={() => toggle(item.model_id)}
          aria-label={t("studioSetup.assistant.include", { name: item.name })}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{item.name}</span>
            <span className="text-xs text-neutral-500">{item.provider}</span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              {t(`studioSetup.assistant.tags.${item.tag}`)}
            </span>
          </span>
          <span className="mt-1 block text-neutral-600 dark:text-neutral-300">{reason(item)}</span>
          {item.prompt_price_per_million && item.completion_price_per_million && (
            <span className="mt-0.5 block text-xs text-neutral-500">
              {t("studioSetup.assistant.price", {
                input: item.prompt_price_per_million,
                output: item.completion_price_per_million,
              })}
            </span>
          )}
        </span>
      </label>
    </li>
  );

  return (
    <section
      aria-labelledby="model-assistant-title"
      className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/5"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 id="model-assistant-title" className="flex items-center gap-2 font-semibold">
            <Sparkles className="size-4 text-indigo-600" aria-hidden />
            {t("studioSetup.assistant.title")}
          </h3>
          <p className={formStyles.hint}>
            {t(judging ? "studioSetup.assistant.subtitleJudges" : "studioSetup.assistant.subtitle")}
          </p>
        </div>
        {messages.length > 1 && (
          <button type="button" className={`${formStyles.quiet} shrink-0 whitespace-nowrap`} onClick={startOver}>
            <RotateCcw className="size-4" aria-hidden />
            {t("studioSetup.assistant.startOver")}
          </button>
        )}
      </div>

      <div ref={log} role="log" aria-live="polite" aria-label={t("studioSetup.assistant.log")}
        className="max-h-[28rem] space-y-3 overflow-y-auto pr-1">
        {messages.map((message, index) => (
          <Fragment key={index}>
          <div className={message.role === "user" ? "flex justify-end" : "flex"}>
            <p
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                message.role === "user"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-neutral-800 shadow-sm dark:bg-neutral-800 dark:text-neutral-100"
              }`}
            >
              {message.text || t("studioSetup.assistant.suggestionReady")}
            </p>
          </div>
          {suggestion && index === suggestionAt && (
          <div className="space-y-3 rounded-xl bg-white/70 p-3 dark:bg-neutral-900/60">
            {suggestion.evidence_tier === "none" && (
              <p className={formStyles.hint}>{t("studioSetup.assistant.noEvidence")}</p>
            )}
            <div>
              <h4 className="mb-2 text-sm font-semibold">{t("studioSetup.assistant.contestants")}</h4>
              <ul className="space-y-2">{suggestion.contestants.map(card)}</ul>
            </div>
            {judging && suggestion.judges.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-semibold">{t("studioSetup.assistant.judges")}</h4>
                <ul className="space-y-2">{suggestion.judges.map(card)}</ul>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className={formStyles.primary} onClick={apply}
                disabled={kept(suggestion.contestants).length === 0}>
                {t("studioSetup.assistant.apply")}
              </button>
              <span className={formStyles.hint}>{t("studioSetup.assistant.applyHint")}</span>
            </div>
          </div>
          )}
          </Fragment>
        ))}
        {last.step === "source" && !chat.isPending && (
          <div role="group" aria-label={sourceQuestion}
            className="space-y-3 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900">
            <div className="grid gap-3 sm:grid-cols-2">
              {sourceFields.map((key) => (
                <Field key={key} label={t(`platform.sourceDetails.fields.${key}`)} htmlFor={`assistant-source-${key}`}>
                  <input
                    id={`assistant-source-${key}`}
                    type="text"
                    className={formStyles.input}
                    maxLength={key === "texts_covered" ? 2000 : 200}
                    value={source[key] ?? ""}
                    placeholder={t(`studioSetup.setup.source.${key}Placeholder`)}
                    onChange={(event) => setSource({ ...source, [key]: event.target.value })}
                    onKeyDown={(event) => {
                      // Enter would submit the whole evaluation form.
                      if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        saveSource(false);
                      }
                    }}
                  />
                </Field>
              ))}
            </div>
            <p className={formStyles.hint}>{t("studioSetup.assistant.sourceHint")}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className={formStyles.secondary} onClick={() => saveSource(true)}>
                {t("studioSetup.assistant.skipSource")}
              </button>
              <button type="button" className={formStyles.primary} onClick={() => saveSource(false)}>
                {t("studioSetup.assistant.saveSource")}
              </button>
            </div>
          </div>
        )}
        {chat.isPending && <p className={formStyles.hint}>{t("studioSetup.assistant.thinking")}</p>}

      </div>

      {(notice || sourceSaved) && (
        <p role="status" className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">
          {[sourceSaved && t("studioSetup.assistant.sourceSaved"), notice].filter(Boolean).join(" ")}
        </p>
      )}
      {chat.isError && (
        <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{errorText(chat.error)}</p>
      )}

      {last.role === "assistant" && !chat.isPending && (!!last.options?.length || !!last.choices?.length) && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("studioSetup.assistant.choices")}>
          {last.options?.map((option, index) => (
            <button key={option.value} type="button"
              className={index === 0 ? formStyles.primary : formStyles.secondary}
              onClick={() => answer(last.step, option)}>
              {option.label}
            </button>
          ))}
          {last.choices?.map((choice) => (
            <button key={choice} type="button" className={formStyles.secondary}
              onClick={() => (last.local && !last.step ? begin(choice) : send(choice))}>
              {choice}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <label htmlFor="model-assistant-input" className="sr-only">{t("studioSetup.assistant.inputLabel")}</label>
        <input
          id="model-assistant-input"
          className={formStyles.input}
          value={draft}
          maxLength={MAX_TEXT}
          placeholder={t("studioSetup.assistant.placeholder")}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send(draft);
            }
          }}
        />
        <button type="button" className={formStyles.primary} onClick={() => send(draft)}
          disabled={!draft.trim() || chat.isPending}>
          <Send className="size-4" aria-hidden />
          <span className="sr-only sm:not-sr-only">{t("studioSetup.assistant.send")}</span>
        </button>
      </div>
    </section>
  );
}

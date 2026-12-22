import type { EvaluationMethod } from "../types/platform";

/** Who makes a model, and the logo to show next to the model's name. */
export interface ModelMaker {
  /** A file in public/model-logos. */
  logo: string;
  /** One black shape: turned white on a dark page. */
  mono?: boolean;
  /** Dark lines with no background: on a white tile on a dark page. */
  tile?: boolean;
  /** The first part of a model ID, before the "/". */
  ids: string[];
  /** How the names of the maker's own services start. Never a model that
   * others can train further (Llama, Qwen, Gemma, Whisper...): a name that
   * starts with such a word is often another team's model. */
  names?: RegExp;
}

/** The makers' own models that others can train further. A name that starts
 * with the team that trained it further is that team's model. */
const OPEN_MODEL = /^(?!op-monlam|monlam|mitra).*(whisper|gpt-oss|gemma)/;

const MAKERS: ModelMaker[] = [
  { logo: "openai.svg", mono: true, ids: ["openai"], names: /^(openai|chatgpt|gpt[- ]?[3-9]o?|o[1-9])(?![a-z])/ },
  { logo: "anthropic.svg", mono: true, ids: ["anthropic"], names: /^(anthropic|claude)(?![a-z])/ },
  { logo: "google.svg", ids: ["google"], names: /^(google|gemini)(?![a-z])/ },
  { logo: "meta.svg", ids: ["meta", "meta-llama"] },
  { logo: "mistral.svg", ids: ["mistralai"] },
  { logo: "qwen.svg", ids: ["qwen"] },
  { logo: "deepseek.svg", ids: ["deepseek"] },
  { logo: "kimi.svg", mono: true, ids: ["moonshotai"] },
  { logo: "zai.svg", mono: true, ids: ["z-ai"] },
  { logo: "grok.svg", mono: true, ids: ["x-ai"], names: /^(grok|xai)(?![a-z])/ },
  { logo: "cohere.svg", mono: true, ids: ["cohere"] },
  { logo: "nvidia.svg", ids: ["nvidia"] },
  { logo: "microsoft.svg", ids: ["microsoft"] },
  { logo: "minimax.svg", ids: ["minimax"] },
  { logo: "baidu.svg", ids: ["baidu"] },
  { logo: "tencent.svg", ids: ["tencent"] },
  { logo: "bytedance.svg", ids: ["bytedance", "bytedance-seed"] },
  { logo: "nova.svg", ids: ["amazon"], names: /^amazon nova(?![a-z])/ },
  { logo: "ibm.svg", mono: true, ids: ["ibm-granite"] },
  { logo: "perplexity.svg", ids: ["perplexity"], names: /^perplexity(?![a-z])/ },
  { logo: "ai21.svg", mono: true, ids: ["ai21"] },
  { logo: "nousresearch.svg", mono: true, ids: ["nousresearch"] },
  { logo: "liquid.svg", mono: true, ids: ["liquid"] },
  { logo: "inception.svg", mono: true, ids: ["inception"] },
  { logo: "openrouter.svg", mono: true, ids: ["openrouter"], names: /^openrouter(?![a-z])/ },
  { logo: "xiaomimimo.svg", mono: true, ids: ["xiaomi"] },
  { logo: "stepfun.svg", ids: ["stepfun"] },
  { logo: "ai2.svg", ids: ["allenai"] },
  { logo: "arcee.svg", ids: ["arcee-ai"] },
  { logo: "upstage.svg", ids: ["upstage"] },
  { logo: "reka.svg", mono: true, ids: ["rekaai"] },
  { logo: "elevenlabs.svg", mono: true, ids: ["elevenlabs"], names: /^elevenlabs(?![a-z])/ },
  { logo: "assemblyai.svg", ids: ["assemblyai"], names: /^assemblyai(?![a-z])/ },
  // "OP-Monlam-Whisper-small" and others: OpenPecha's own Tibetan models.
  { logo: "openpecha.png", ids: ["openpecha"], names: /^(openpecha|op-monlam)(?![a-z])/ },
  { logo: "monlam.png", ids: ["monlam"], names: /^monlam(?![a-z])/ },
  // Yigzin is the OCR model of the Buddhist Digital Resource Center.
  { logo: "bdrc.png", mono: true, ids: ["bdrc"], names: /^(bdrc|yigzin)(?![a-z])/ },
  // "Mitra-Qwen": MITRA trained it, Qwen made only the base model.
  { logo: "mitra.png", tile: true, ids: ["buddhist-nlp"], names: /^mitra(?![a-z])/ },
];

/**
 * The maker of a model, or null when we do not know it.
 *
 * The site runs the models of human and AI grading itself, so their ID is
 * exact. For answers graded by a program, people type the model's name and
 * the ID can be another model's, so only the name counts.
 */
export function modelMaker(name: string, modelId: string, method: EvaluationMethod): ModelMaker | null {
  const id = modelId.toLowerCase();
  if (method !== "script" && id.includes("/")) {
    const owner = id.split("/")[0].replace(/^~/, "");
    return MAKERS.find((maker) => maker.ids.includes(owner)) ?? null;
  }
  const start = name.trim().toLowerCase();
  if (OPEN_MODEL.test(start)) return null;
  return MAKERS.find((maker) => maker.names?.test(start)) ?? null;
}

/** The maker at the start of a model's name, "Google: " in "Google: Gemini",
 *  when the maker's logo can say it; "" otherwise. A submitted name stays as
 *  its team wrote it. */
export const makerInName = (name: string, modelId: string, method: EvaluationMethod) =>
  (method !== "script" && modelMaker(name, modelId, method) && /^[^:]{1,40}: (?=\S)/.exec(name)?.[0]) || "";

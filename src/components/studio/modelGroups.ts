import type { OpenRouterModel } from "../../types/arenaModel";

// Developer location, never the location of the inference server or user.
const origins: Record<string, string> = {
  openai: "United States", anthropic: "United States", google: "United States",
  "meta-llama": "United States", nvidia: "United States", microsoft: "United States",
  "x-ai": "United States", amazon: "United States", allenai: "United States",
  qwen: "China", deepseek: "China", moonshotai: "China", "z-ai": "China",
  minimax: "China", baidu: "China", bytedance: "China", tencent: "China",
  alibaba: "China", "mistralai": "France", cohere: "Canada", "ai21": "Israel",
  "upstage": "South Korea", "naver": "South Korea", "sarvamai": "India",
  "rekaai": "United States", "liquid": "United States", "tiiuae": "United Arab Emirates",
};

/** Each country above, as a key of studioSetup.countries. */
export const countryKeys: Record<string, string> = {
  "United States": "us", China: "cn", France: "fr", Canada: "ca", Israel: "il",
  "South Korea": "kr", India: "in", "United Arab Emirates": "ae",
};

// Exact releases only. Do not infer a license from a vendor or model family.
// Model cards: huggingface.co/{openai/gpt-oss-*,Qwen/Qwen3-*,mistralai/*,
// deepseek-ai/DeepSeek-R1,meta-llama/Llama-*,google/gemma-*}.
const licenses = new Map<string, string>([
  ...[
    "openai/gpt-oss-120b", "openai/gpt-oss-20b", "openai/gpt-oss-safeguard-20b",
    "mistralai/mistral-7b-instruct-v0.3", "mistralai/mixtral-8x7b-instruct",
    "mistralai/mixtral-8x22b-instruct", "mistralai/mistral-small-3.1-24b-instruct",
    "mistralai/mistral-small-3.2-24b-instruct", "mistralai/devstral-small-2505",
    "qwen/qwen3-8b", "qwen/qwen3-14b", "qwen/qwen3-32b", "qwen/qwen3-30b-a3b",
    "qwen/qwen3-235b-a22b", "qwen/qwen3-235b-a22b-2507", "qwen/qwen3-coder",
    "qwen/qwen3-coder-30b-a3b-instruct", "qwen/qwen3-next-80b-a3b-instruct",
    "qwen/qwen3-next-80b-a3b-thinking", "qwen/qwen3-30b-a3b-instruct-2507",
    "qwen/qwen3-235b-a22b-thinking-2507", "qwen/qwen3-vl-8b-instruct",
    "qwen/qwen3-vl-32b-instruct", "qwen/qwen-2.5-7b-instruct",
  ].map((id): [string, string] => [id, "Apache 2.0"]),
  ["deepseek/deepseek-r1", "MIT"], ["deepseek/deepseek-r1-0528", "MIT"],
  ["deepseek/deepseek-v3.2", "MIT"], ["deepseek/deepseek-chat-v3-0324", "MIT"],
  ["meta-llama/llama-3.3-70b-instruct", "Llama Community"],
  ["meta-llama/llama-3.1-8b-instruct", "Llama Community"],
  ["meta-llama/llama-4-maverick", "Llama Community"],
  ["meta-llama/llama-4-scout", "Llama Community"],
  ["google/gemma-3-27b-it", "Gemma"], ["google/gemma-3-12b-it", "Gemma"],
  ["google/gemma-3-4b-it", "Gemma"],
]);

export function origin(id: string) {
  const key = id.split("/")[0].toLowerCase();
  return Object.hasOwn(origins, key) ? origins[key] : "";
}
export function license(id: string) {
  return licenses.get(id.toLowerCase().replace(/:(free|nitro|floor)$/, ""));
}

export function shortlist(models: OpenRouterModel[], counts: Record<string, number>,
  country: string, access: string, popular: boolean, provider: string) {
  return models.filter(model => {
    const place = origin(model.id);
    const terms = license(model.id);
    if (country === "outside" ? !place || place === "China" : country && country !== place) return false;
    if (access === "open" && terms !== "Apache 2.0" && terms !== "MIT") return false;
    if (access === "weights" && !terms) return false;
    if (provider && provider !== model.provider) return false;
    return !popular || counts[model.id] > 0;
  }).sort((a,b) => (counts[b.id] || 0) - (counts[a.id] || 0));
}

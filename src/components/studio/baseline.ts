import type { HumanConfiguration } from "../../types/contributions";

export function baseline(model_id = ""): HumanConfiguration {
  return { name: "", model_id, package_id: null, harness: "direct-v1", temperature: 0, max_tokens: 4096 };
}

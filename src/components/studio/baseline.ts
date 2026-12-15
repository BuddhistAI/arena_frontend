import type { HumanConfiguration } from "../../types/contributions";

export function baseline(model_id = ""): HumanConfiguration {
  return { name: "", model_id, package_id: null, harness: "direct-v1", temperature: 0, max_tokens: 4096 };
}

// Keep the skill name intact within the API's 180-character participant limit.
export function participantName(model: string, skill?: string) {
  const suffix = skill ? ` + ${skill}` : "";
  const room = 180 - Array.from(suffix).length;
  const chars = Array.from(model.trim());
  return (chars.length > room ? chars.slice(0, room - 1).join("") + "…" : model.trim()) + suffix;
}

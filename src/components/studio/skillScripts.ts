import i18n from "i18next";
import type { PackageVersion } from "../../types/contributions";

/** One model call with the skill's text files. */
export const DIRECT = "direct-v1";
/** Like DIRECT, and the model may run its own skill's scripts in the sandbox. */
export const SCRIPTS = "scripts-v1";

export const hasScripts = (item: PackageVersion) => item.manifest.some(file => file.role === "script");

/** Why a skill can’t be chosen, or null. `canRunScripts`: whether this user and server may run scripts. */
export function skillProblem(item: PackageVersion, canRunScripts: boolean) {
  if (!hasScripts(item)) return null;
  if (!canRunScripts) return i18n.t("studio.skills.problems.noScripts");
  return item.manifest.some(file => file.role === "script" && /\.(py|sh|js)$/i.test(file.path))
    ? null
    : i18n.t("studio.skills.problems.unsupportedScripts");
}

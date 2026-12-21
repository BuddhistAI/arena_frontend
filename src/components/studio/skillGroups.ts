import i18n from "i18next";
import type { PackageVersion } from "../../types/contributions";

export type SkillGroup = { key: "official" | "yours" | "others"; label: string; items: PackageVersion[] };

/** Skills in the order a picker lists them: official first, then the
 * user's own, then the ones other users shared. Empty groups are left out. */
export function groupSkills(items: PackageVersion[]): SkillGroup[] {
  const groups: SkillGroup[] = [
    { key: "official", label: i18n.t("studio.skills.groups.official"), items: items.filter(item => item.official) },
    { key: "yours", label: i18n.t("studio.skills.groups.yours"), items: items.filter(item => !item.official && item.owned) },
    { key: "others", label: i18n.t("studio.skills.groups.others"), items: items.filter(item => !item.official && !item.owned) },
  ];
  return groups.filter(group => group.items.length > 0);
}

/** Who shared a skill, for one that is neither official nor the user's own. */
export const sharedBy = (item: PackageVersion) =>
  !item.official && !item.owned && item.owner ? ` · @${item.owner}` : "";

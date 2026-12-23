import i18n from "i18next";
import type { PackageVersion, SkillCollection } from "../../types/contributions";
import { termName } from "../platform/termNames";

export type SkillGroup = { key: string; label: string; items: PackageVersion[] };

/** A collection's name in the UI language, or in one it has. */
export const collectionName = (collection: SkillCollection) => termName(collection.names, collection.id);

/** Collections by name, as every list shows them. */
export const sortCollections = (collections: SkillCollection[]) =>
  [...collections].sort((a, b) => collectionName(a).localeCompare(collectionName(b), i18n.language));

/** Skills in the order a picker lists them: official first, by collection,
 * then the user's own, then the ones other users shared. Empty groups are
 * left out. */
export function groupSkills(items: PackageVersion[]): SkillGroup[] {
  const official = items.filter(item => item.official);
  const collections = sortCollections([
    ...new Map(official.flatMap(item => item.collection ? [[item.collection.id, item.collection] as const] : [])).values(),
  ]);
  const groups: SkillGroup[] = [
    ...collections.map(collection => ({
      key: `collection:${collection.id}`,
      label: collectionName(collection),
      items: official.filter(item => item.collection?.id === collection.id),
    })),
    {
      key: "official",
      label: collections.length ? i18n.t("studio.skills.groups.otherOfficial") : i18n.t("studio.skills.groups.official"),
      items: official.filter(item => !item.collection),
    },
    { key: "yours", label: i18n.t("studio.skills.groups.yours"), items: items.filter(item => !item.official && item.owned) },
    { key: "others", label: i18n.t("studio.skills.groups.others"), items: items.filter(item => !item.official && !item.owned) },
  ];
  return groups.filter(group => group.items.length > 0);
}

/** Who shared a skill, for one that is neither official nor the user's own. */
export const sharedBy = (item: PackageVersion) =>
  !item.official && !item.owned && item.owner ? ` · @${item.owner}` : "";

// Who can see a paper, and what a shared paper must say: its maker, its
// license and the permission. Nothing here may stand behind an (i).
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Globe2, LockKeyhole } from "lucide-react";
import type { PaperAccess, PaperKind } from "../../types/papers";
import { formStyles as s } from "../studio/formUtils";
import { ChoiceCards } from "./ChoiceCards";
import { hasMedia, isProgramOnly } from "./kinds";

/** The license as it is saved, and the words that explain it. */
const LICENSES = [["CC BY 4.0", "ccby"], ["CC BY-SA 4.0", "ccbysa"], ["CC0 1.0", "cc0"]] as const;
const OTHER = "other";

export interface Sharing {
  access: PaperAccess;
  maker: string;
  /** One of LICENSES, "other", or empty. */
  license: string;
  otherLicense: string;
  rights: boolean;
}

export const sharingOf = (paper?: { access: PaperAccess; maker: string | null; license: string | null }): Sharing => {
  const known = LICENSES.some(([name]) => name === paper?.license);
  return {
    access: paper?.access ?? "private", maker: paper?.maker ?? "", rights: paper?.access === "public",
    license: !paper?.license ? "" : known ? paper.license : OTHER,
    otherLicense: known ? "" : paper?.license ?? "",
  };
};

/** The fields the server gets. A paper for its owner only needs no credit. */
export const sharingFields = (sharing: Sharing) => sharing.access === "public"
  ? {
      access: sharing.access, maker: sharing.maker.trim(), rights_confirmed: sharing.rights,
      license: sharing.license === OTHER ? sharing.otherLicense.trim() : sharing.license,
    }
  : { access: sharing.access };

export function SharingFields({ kind, value, onChange }: { kind: PaperKind; value: Sharing; onChange: (value: Sharing) => void }) {
  const { t } = useTranslation();
  const id = useId();
  const set = (changes: Partial<Sharing>) => onChange({ ...value, ...changes });
  return (
    <div className="space-y-3">
      <ChoiceCards name={`${id}-access`} legend={t("papers.create.access")} value={value.access} onChange={(access) => set({ access })} columns="grid-cols-2"
        choices={[
          { id: "private", label: t("papers.create.onlyMe"), icon: LockKeyhole },
          { id: "public", label: t("papers.create.everyone"), icon: Globe2 },
        ]} />
      {value.access === "public" && (
        <>
          <p className="text-sm leading-6">{t(isProgramOnly(kind) ? "papers.create.everyoneProgram" : "papers.create.everyoneText")} {hasMedia(kind) && `${t("papers.texts.whoGetsFiles")} `}{t("papers.create.some")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-maker`} className={s.label}>{t("papers.create.maker")}</label>
              <input id={`${id}-maker`} className={s.input} required maxLength={200} value={value.maker} aria-describedby={`${id}-credit`} onChange={(event) => set({ maker: event.target.value })} />
              <p id={`${id}-credit`} className={s.hint}>{t("papers.create.makerHint")}</p>
            </div>
            <div>
              <label htmlFor={`${id}-license`} className={s.label}>{t("papers.create.license")}</label>
              <select id={`${id}-license`} className={s.input} required value={value.license} onChange={(event) => set({ license: event.target.value })}>
                <option value="">{t("papers.create.licenseChoose")}</option>
                {LICENSES.map(([name, key]) => <option key={name} value={name}>{t(`papers.create.licenses.${key}`)}</option>)}
                <option value={OTHER}>{t("papers.create.licenses.other")}</option>
              </select>
              {value.license === OTHER && (
                <input aria-label={t("papers.create.licenseOther")} placeholder={t("papers.create.licenseOther")} className={`${s.input} mt-2`} required maxLength={200}
                  value={value.otherLicense} onChange={(event) => set({ otherLicense: event.target.value })} />
              )}
            </div>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
            <input type="checkbox" required checked={value.rights} onChange={(event) => set({ rights: event.target.checked })} className="size-5 shrink-0 accent-primary-600" />
            {t("papers.create.rights")}
          </label>
        </>
      )}
    </div>
  );
}

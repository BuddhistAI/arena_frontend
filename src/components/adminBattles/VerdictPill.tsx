import { useTranslation } from "react-i18next";
import { VERDICT_PILL, type Verdict } from "./verdict";

// A Battle's Verdict as a short coloured pill ("A better", "Tie", ...).
const VerdictPill = ({ verdict }: { verdict: Verdict }) => {
  const { t } = useTranslation();
  return (
    <span
      className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-xs font-medium ${VERDICT_PILL[verdict]}`}
    >
      {t(`arenaBattles.verdict.${verdict}`)}
    </span>
  );
};

export default VerdictPill;

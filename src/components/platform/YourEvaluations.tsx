import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/use-auth-hook";
import { arenaVoteLink, useMyAssignments } from "../../hooks/useMyAssignments";
import { useCreatedByMe } from "../../hooks/useCreatedByMe";
import { arenaChallengeSummary } from "../../utils/arena";
import { ui } from "../ui/styles";
import { GradingProgress, TestList, TestRow, testSize } from "./TestRows";
import { evaluationLink } from "./platformUtils";
import type { ManagedEvaluation } from "../../types/contributions";

const SHOWN = 3;

const changed = (evaluation: ManagedEvaluation) => Date.parse(evaluation.updated_at || evaluation.created_at || "") || 0;

/**
 * "Your tests" on Test AIs, for a signed-in person: first the tests they
 * were invited to grade and have not finished, then the ones they made, last
 * changed first. Known limits: an administrator gets nothing to grade (they
 * may grade every test), and a test open to everyone is not an invitation.
 */
export default function YourEvaluations() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const assigned = useMyAssignments();
  const created = useCreatedByMe();
  if (!isAuthenticated) return null;
  // Wait for both lists, so the page does not jump twice.
  if (!(assigned.known || assigned.failed) || !(created.isSuccess || created.isError)) return null;

  // The server sends them last changed first; sorting again here keeps the
  // order right while an older server ignores the option.
  const mine = (created.data?.items ?? [])
    .filter((evaluation) => evaluation.status !== "archived")
    .sort((a, b) => changed(b) - changed(a));
  const { toGrade } = assigned;

  return (
    <section aria-labelledby="your-tests" className="mb-8">
      <h2 id="your-tests" className={`${ui.h2} mb-3`}>{t("papers.tests.yours")}</h2>
      {toGrade.length + mine.length > 0 && (
        <TestList label="your-tests">
          {toGrade.slice(0, SHOWN).map((challenge) => (
            <TestRow key={challenge.id} name={challenge.name} to={arenaVoteLink(challenge.id)}
              facts={<>{t("papers.tests.toGrade")} · {arenaChallengeSummary(challenge, t)}
                {challenge.question_count > 0 && ` · ${t("papers.tests.progressPeopleOf", { least: challenge.questions_done, target: challenge.question_count })}`}</>}
              action={<Link to={arenaVoteLink(challenge.id)} className={`${ui.primary} !px-3`} aria-label={t("papers.tests.gradeOne", { name: challenge.name })}>{t("papers.tests.gradeButton")}</Link>} />
          ))}
          {mine.slice(0, SHOWN).map((test) => (
            <TestRow key={test.id} name={`${test.name}${(test.revision || 1) > 1 ? ` · v${test.revision}` : ""}`} to={evaluationLink("/studio", test.id)}
              facts={<><span className="block">{testSize(t, test)}</span><GradingProgress test={test} /></>} />
          ))}
        </TestList>
      )}
      <p className="flex flex-wrap gap-x-2">
        {toGrade.length > SHOWN && <Link to="/evaluate" className={`${ui.quiet} -ml-3 mt-1`}>{t("site.yours.seeAllGrade")}</Link>}
        <Link to="/studio" className={`${ui.quiet} -ml-3 mt-1`}>{t("papers.tests.all")}</Link>
        <Link to="/my-submissions" className={`${ui.quiet} mt-1`}>{t("papers.tests.sent")}</Link>
      </p>
    </section>
  );
}

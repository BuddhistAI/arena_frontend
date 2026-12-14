import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ArenaAdminLayout from "../components/ArenaAdminLayout";
import ArenaChallengeCreateForm, { type PromptHandoff } from "../components/ArenaChallengeCreateForm";
import { cardClass } from "../components/arenaClasses";

// Admin page that only creates an Arena Challenge. A prompt tried on the Try
// prompt page arrives here as router state; once created, the admin is taken
// back to the list, where the new one is at the top.
const AdminArenaChallengeNew = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const handoff = (useLocation().state as PromptHandoff | null) ?? null;

  return (
    <ArenaAdminLayout title={t("arenaAdmin.createTitle")} subtitle={t("arenaAdmin.newSubtitle")}>
      <section className={cardClass}>
        <ArenaChallengeCreateForm
          initial={handoff}
          onCreated={() => navigate("/admin/arena-challenges")}
        />
      </section>
    </ArenaAdminLayout>
  );
};

export default AdminArenaChallengeNew;

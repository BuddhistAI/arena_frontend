import { ui } from "./ui/styles";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

// What an Arena admin page shows to anyone who is not an admin.
const ArenaAccessDenied = ({ description }: { description: string }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className={`${ui.card} p-6 text-center`}>
        <h1 className={`${ui.h1} mb-2`}>
          {t("arena.accessDenied")}
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">{description}</p>
        <button
          onClick={() => navigate("/")}
          className={`${ui.secondary} mt-4`}
        >
          {t("arena.goHome")}
        </button>
      </div>
    </div>
  );
};

export default ArenaAccessDenied;

import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

// What an Arena admin page shows to anyone who is not an admin.
const ArenaAccessDenied = ({ description }: { description: string }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
        <h1 className="text-2xl font-bold text-red-900 dark:text-red-100 mb-2">
          {t("arena.accessDenied")}
        </h1>
        <p className="text-red-700 dark:text-red-300">{description}</p>
        <button
          onClick={() => navigate("/")}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          {t("arena.goHome")}
        </button>
      </div>
    </div>
  );
};

export default ArenaAccessDenied;

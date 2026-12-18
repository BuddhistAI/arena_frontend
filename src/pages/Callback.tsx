import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/use-auth-hook";
import { safeReturnPath } from "../auth/returnPath";
import { useTranslation } from "react-i18next";

const Callback: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, error } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    // Once authentication is complete and not loading, redirect to home
    if (isAuthenticated) {
      const requested = sessionStorage.getItem("auth_return_to") || "/find";
      sessionStorage.removeItem("auth_return_to");
      navigate(safeReturnPath(requested), { replace: true });
    }
  }, [isAuthenticated, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 dark:bg-neutral-900">
      <div className="text-center">
        <h2 className="text-2xl font-semibold mb-4 text-neutral-700 dark:text-neutral-100">
          {error ? t("pages.callback.failed") : t("pages.callback.processing")}
        </h2>
        {error ? <><p className="mb-4 text-neutral-600 dark:text-neutral-300">{t("pages.callback.failedHint")}</p><a className="text-primary-600 underline" href="/find">{t("pages.callback.returnLink")}</a></> : <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 dark:border-primary-400 mx-auto" />}
      </div>
    </div>
  );
};

export default Callback;

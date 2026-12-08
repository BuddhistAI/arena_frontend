import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { BattleQuota } from "../types/battle";

// How often the time left until the reset is worked out again.
const TICK_MS = 30_000;

const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, []);
  return now;
};

// "Daily limit reached. Resets in 5h 12m." `resetsAt` is the next 00:00 UTC
// as the backend gives it.
export const DailyLimitReached = ({ resetsAt }: { resetsAt: string }) => {
  const { t } = useTranslation();
  const now = useNow();
  const minutesLeft = Math.max(
    Math.ceil((new Date(resetsAt).getTime() - now) / 60_000),
    0
  );
  const hours = Math.floor(minutesLeft / 60);
  const minutes = minutesLeft % 60;
  const time =
    hours > 0
      ? t("zeroShotArena.resetsIn.hoursMinutes", { hours, minutes })
      : t("zeroShotArena.resetsIn.minutes", { minutes });
  return (
    <p role="alert" className="text-sm text-amber-700 dark:text-amber-400">
      {t("zeroShotArena.dailyLimitReached", { time })}
    </p>
  );
};

// "7 of 10 battles left today", or the limit message once none are left.
// Admins (exempt) see nothing.
export const BattlesLeft = ({ quota }: { quota: BattleQuota }) => {
  const { t } = useTranslation();
  if (quota.exempt) return null;
  if (quota.remaining === 0) return <DailyLimitReached resetsAt={quota.resets_at} />;
  return (
    <p className="text-sm text-neutral-500 dark:text-neutral-400">
      {t("zeroShotArena.battlesLeft", {
        remaining: quota.remaining,
        limit: quota.limit,
      })}
    </p>
  );
};

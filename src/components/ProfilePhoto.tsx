import { useRef, useState, type ChangeEvent } from "react";
import { Camera, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useMyPhoto } from "../hooks/useUsers";
import { PHOTO_TYPES, photoProblem } from "../lib/photos";

// The signed-in person's own photo on their Profile, with controls to add,
// change or remove it. The same photo is shown in the sidebar and wherever
// they are listed as a reviewer. With none, a placeholder: never the Auth0
// picture.
export default function ProfilePhoto({
  photoUrl,
  name,
}: {
  photoUrl?: string | null;
  name?: string;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { upload, remove } = useMyPhoto();
  const busy = upload.isPending || remove.isPending;
  const error = problem ?? upload.error ?? remove.error;

  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const photo = event.target.files?.[0];
    event.target.value = "";
    if (!photo) return;
    const refused = photoProblem(photo);
    if (refused) {
      setProblem(t(`pages.profile.photo.${refused}`));
      return;
    }
    setProblem(null);
    remove.reset();
    upload.mutate(photo);
  };

  const button =
    "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60";

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      {photoUrl ? (
        <img
          className="h-20 w-20 rounded-full border-4 border-white object-cover shadow-lg dark:border-neutral-700"
          src={photoUrl}
          alt={name || t("pages.profile.avatarAlt")}
        />
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white shadow-lg dark:border-neutral-700 dark:bg-neutral-800">
          <User className="h-10 w-10 text-neutral-400 dark:text-neutral-500" aria-hidden />
        </div>
      )}
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={choose}
      />
      <div className="flex flex-wrap justify-center gap-1">
        <button type="button" className={button} disabled={busy} onClick={() => input.current?.click()}>
          <Camera className="size-4" aria-hidden />
          {upload.isPending
            ? t("pages.profile.photo.uploading")
            : photoUrl
              ? t("pages.profile.photo.change")
              : t("pages.profile.photo.add")}
        </button>
        {photoUrl && (
          <button
            type="button"
            className={button}
            disabled={busy}
            onClick={() => {
              setProblem(null);
              upload.reset();
              remove.mutate();
            }}
          >
            {t("pages.profile.photo.remove")}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="max-w-48 rounded-md bg-white/90 px-2 py-1 text-center text-xs text-red-700">
          {error instanceof Error ? error.message : String(error)}
        </p>
      )}
    </div>
  );
}

// Photos people upload (their own on the Profile, or a reviewer's in Studio).
// The server checks again and re-encodes; this only gives quick feedback.
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export type PhotoProblem = "wrongType" | "tooLarge";

export const photoProblem = (photo: File): PhotoProblem | null =>
  !PHOTO_TYPES.includes(photo.type)
    ? "wrongType"
    : photo.size > MAX_PHOTO_BYTES
      ? "tooLarge"
      : null;

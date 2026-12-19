import { ui } from "../ui/styles";

// The shared styles under the names the platform pages use.
export const platformStyles = {
  card: ui.card,
  input: ui.input,
  label: ui.label,
  button: ui.button,
  primaryButton: ui.primary,
  secondaryButton: ui.secondary,
  textButton: ui.quiet,
  muted: ui.muted,
  pill: ui.pill,
} as const;

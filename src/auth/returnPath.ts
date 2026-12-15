/** Accept app-relative paths only; never redirect authentication to another site. */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || Array.from(value).some(char => char === "\\" || char.charCodeAt(0) <= 32)) return "/find";
  try {
    const parsed = new URL(value, "https://buddhistai.invalid");
    if (parsed.origin !== "https://buddhistai.invalid" || ["/callback", "/login"].includes(parsed.pathname)) return "/find";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/find";
  }
}

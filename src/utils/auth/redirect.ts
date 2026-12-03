/**
 * Validates that a redirect target is a strictly same-origin relative path
 * (prevents open-redirect attacks and `/login` redirect loops).
 */
export function sanitizeInternalRedirectPath(
  value: string | null | undefined,
  fallback: string = "/"
): string {
  if (typeof value !== "string") return fallback;

  const trimmed = value.trim();
  if (!trimmed) return fallback;

  // Reject control characters / CR / LF / NUL / tabs
  if (/[\r\n\t\0]/.test(trimmed)) return fallback;

  // Must start with a single `/` and never `//` or `/\`
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  // Reject backslashes or schemes embedded in the path portion before `?` or `#`
  const pathPart = trimmed.split(/[?#]/, 1)[0] ?? "";
  if (pathPart.includes("\\") || pathPart.includes(":")) {
    return fallback;
  }

  // Prevent redirect loop back into `/login`
  if (pathPart === "/login" || pathPart.startsWith("/login/")) {
    return fallback;
  }

  return trimmed;
}

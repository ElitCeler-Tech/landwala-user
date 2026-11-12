/**
 * Where to send someone after login. Only same site relative paths are
 * allowed ("/land-pricing", "/layouts/abc?plot=4"); anything else, such as
 * "//evil.com", "/\\evil.com" or "https://...", falls back to the home page.
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw) return fallback;
  const path = raw.trim();
  if (!path.startsWith("/")) return fallback;
  if (path.startsWith("//") || path.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(path)) return fallback;
  return path;
}

/** Reads the return path from a login or signup URL: `next`, or the older `redirect`. */
export function nextFromParams(params: { get(name: string): string | null }): string {
  return safeNextPath(params.get("next") ?? params.get("redirect"));
}

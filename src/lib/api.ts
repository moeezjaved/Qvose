// Base URL for the backend proxy. Empty in dev (Vite proxies /api → :8787);
// in production set VITE_API_BASE to the deployed proxy URL (e.g. Render).
const base = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, "") ?? "";

export function apiUrl(path: string): string {
  return base ? `${base}${path}` : path;
}

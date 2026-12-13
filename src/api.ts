import { storage } from "@/src/utils/storage";

const BASE = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;
export const TOKEN_KEY = "oak7_token";

/** FastAPI returns a string detail for HTTPException and an array for 422 validation errors. */
function errorMessage(data: { detail?: unknown }) {
  const d = data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d) && d.length) {
    const msg = (d[0] as { msg?: string })?.msg;
    if (msg) return msg.replace(/^Value error,\s*/, "");
  }
  return "Request failed";
}

export async function api(path: string, options: RequestInit = {}) {
  const token = await storage.secureGet(TOKEN_KEY, null);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(errorMessage(data));
  return data;
}

export const get = (path: string) => api(path);
export const post = (path: string, body?: object) =>
  api(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
export const put = (path: string, body: object) =>
  api(path, { method: "PUT", body: JSON.stringify(body) });
export const del = (path: string) => api(path, { method: "DELETE" });
export const patch = (path: string, body: object) =>
  api(path, { method: "PATCH", body: JSON.stringify(body) });

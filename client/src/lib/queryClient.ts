import { QueryClient, QueryFunction } from "@tanstack/react-query";

export const API_BASE = "__PORT_5000__".startsWith("__") ? "" : "__PORT_5000__";

let authToken: string | null = null;

try {
  authToken = sessionStorage.getItem("envol_auth_token");
} catch {}

export function setAuthToken(t: string | null) {
  authToken = t;

  try {
    if (t) {
      sessionStorage.setItem("envol_auth_token", t);
    } else {
      sessionStorage.removeItem("envol_auth_token");
    }
  } catch {}
}
export function getAuthToken() { return authToken; }

// Random per-tab id used only for the anti-spam limiter (never linked to identity).
export const CLIENT_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    let msg = text;
    try { msg = JSON.parse(text).message || text; } catch {}
    throw new ApiError(res.status, msg);
  }
}

function headers(json: boolean): Record<string, string> {
  const h: Record<string, string> = { "x-client-id": CLIENT_ID };
  if (json) h["Content-Type"] = "application/json";
  if (authToken) h["Authorization"] = `Bearer ${authToken}`;
  return h;
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
  options?: { headers?: Record<string, string> },
): Promise<Response> {
  const res = await fetch(`${API_BASE}${url}`, {
    method,
    headers: {
      ...headers(!!data),
      ...(options?.headers || {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: { on401: UnauthorizedBehavior }) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(`${API_BASE}${queryKey.join("/")}`, { headers: headers(false) });
    if (unauthorizedBehavior === "returnNull" && res.status === 401) return null;
    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
      retry: false,
    },
    mutations: { retry: false },
  },
});

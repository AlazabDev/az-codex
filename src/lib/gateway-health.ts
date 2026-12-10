export const DEFAULT_GATEWAY_URL = "https://codex.alazab.com";

const STORAGE_KEY = "az-codex.gateway-url";
const HEALTH_PATHS = ["healthz", "readyz"] as const;

export type GatewayHealthCheck = {
  path: (typeof HEALTH_PATHS)[number];
  status: number | null;
  ok: boolean;
  detail: string;
};

export type GatewayHealthResult = {
  url: string;
  checks: GatewayHealthCheck[];
};

export function normalizeGatewayUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error("Enter the public HTTPS address of your Codex gateway.");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Enter a complete address, such as https://codex.example.com.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Use an HTTPS address so gateway details are not sent over an unprotected connection.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Remove any username or password from the address; credentials should never be part of a URL.");
  }
  if (parsed.search || parsed.hash) {
    throw new Error("Remove the query string or fragment from the address.");
  }

  const path = parsed.pathname.replace(/\/+$/u, "");
  return `${parsed.origin}${path}`;
}

export function loadGatewayUrl() {
  if (typeof window === "undefined") return DEFAULT_GATEWAY_URL;
  return window.localStorage.getItem(STORAGE_KEY) ?? DEFAULT_GATEWAY_URL;
}

export function saveGatewayUrl(value: string) {
  const normalized = normalizeGatewayUrl(value);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, normalized);
  }
  return normalized;
}

export async function checkGatewayHealth(value: string): Promise<GatewayHealthResult> {
  const url = normalizeGatewayUrl(value);
  const checks = await Promise.all(
    HEALTH_PATHS.map(async (path): Promise<GatewayHealthCheck> => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(`${url}/${path}`, {
          method: "GET",
          mode: "cors",
          cache: "no-store",
          headers: { Accept: "application/json, text/plain" },
          signal: controller.signal,
        });
        const detail = (await response.text()).trim().slice(0, 180);
        return { path, status: response.status, ok: response.ok, detail: detail || response.statusText };
      } catch (error) {
        const detail = error instanceof Error && error.name === "AbortError"
          ? "The request timed out."
          : "The gateway could not be reached from this app.";
        return { path, status: null, ok: false, detail };
      } finally {
        window.clearTimeout(timeout);
      }
    }),
  );

  return { url, checks };
}
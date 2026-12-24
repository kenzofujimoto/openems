import { t } from "@/lib/messages";
import type { z } from "zod";

type FailureKind = "http" | "network" | "invalid";

export class ApiError extends Error {
  readonly status: number;
  readonly kind: FailureKind;

  constructor(status: number, message: string, kind: FailureKind = "http") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.kind = kind;
  }
}

export function apiFailureMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === "network") return t("Sem conexão com o servidor.");
    if (error.kind === "invalid") return t("Resposta inválida do servidor.");
    if (error.status === 401) return t("Sessão expirada.");
    if (error.status === 403) return t("Acesso negado.");
  }
  return t("O servidor não pôde concluir a solicitação.");
}

const LOGIN_PATH = "/api/v1/auth/login";
const SESSION_PATH = "/api/v1/auth/session";
let session: { csrfToken: string; controller: AbortController } | null = null;
let onExpired: (() => void) | undefined;

/** Each authenticated request belongs to one session, including writes and binary downloads. */
export function setCsrfToken(csrfToken: string | null): void {
  if (csrfToken === session?.csrfToken) return;
  session?.controller.abort();
  session = csrfToken ? { csrfToken, controller: new AbortController() } : null;
}

export function watchSessionExpiry(handler: () => void) {
  onExpired = handler;
  return () => {
    onExpired = undefined;
    setCsrfToken(null);
  };
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  json?: unknown;
  signal?: AbortSignal;
  headers?: HeadersInit;
}

async function errorDetail(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && "detail" in body && typeof body.detail === "string") {
      return body.detail;
    }
  } catch {
    // Non-JSON error pages (proxies, gateways) fall through to a generic message.
  }
  return `Request failed (${response.status})`;
}

async function request(path: string, options: RequestOptions): Promise<Response> {
  const current = path === LOGIN_PATH ? null : session;
  if (onExpired && !current && path !== LOGIN_PATH && path !== SESSION_PATH) {
    throw new ApiError(401, "Authentication required");
  }
  const method = options.method ?? "GET";
  const headers = new Headers(options.headers);
  if (method !== "GET") {
    if (current) headers.set("X-CSRF-Token", current.csrfToken);
    if (options.json !== undefined) headers.set("Content-Type", "application/json");
  }
  const sessionSignal = current?.controller.signal;
  const signal = sessionSignal && options.signal ? AbortSignal.any([sessionSignal, options.signal]) : sessionSignal ?? options.signal;
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      credentials: "same-origin",
      body: options.json === undefined ? undefined : JSON.stringify(options.json),
      signal,
    });
  } catch {
    signal?.throwIfAborted();
    throw new ApiError(0, "Server unreachable", "network");
  }
  signal?.throwIfAborted();
  if (!response.ok) {
    const detail = await errorDetail(response);
    // A delayed response from a previous account must never end a new session.
    if (response.status === 401 && current && session === current) onExpired?.();
    throw new ApiError(response.status, detail);
  }
  return response;
}

export async function apiFetch<T>(path: string, schema: z.ZodType<T>, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  const response = await request(path, { ...options, headers });
  const parsed = schema.safeParse(await response.json().catch(() => undefined));
  if (!parsed.success) throw new ApiError(0, "Unexpected server response", "invalid");
  return parsed.data;
}

/** Same-origin authenticated binary download, used for the one-time installer bundle. */
export async function apiDownload(path: string, filename: string, json: unknown): Promise<void> {
  const response = await request(path, { method: "POST", json });
  const url = URL.createObjectURL(await response.blob());
  try { const link = document.createElement("a"); link.href = url; link.download = filename; link.click(); }
  finally { URL.revokeObjectURL(url); }
}

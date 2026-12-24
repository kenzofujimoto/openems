import { getResponse } from "msw";
import { handlers } from "./handlers";

// Resolve requests inside this document. Never depend on a worker surviving
// iframe reloads or fall back to a network request for an unhandled endpoint.
export const demoFetch: typeof fetch = async (input, init) => {
  const target = input instanceof Request ? input : new URL(input.toString(), location.href);
  const request = new Request(target, init);
  request.signal.throwIfAborted();
  const url = new URL(request.url);
  if (url.origin !== location.origin || !url.pathname.startsWith("/api/v1/")) {
    return new Response("Local simulation only", { status: 403 });
  }
  const response = await getResponse(handlers, request);
  request.signal.throwIfAborted();
  return response ?? new Response("Sample unavailable", { status: 404 });
};

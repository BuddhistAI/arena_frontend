import { beforeEach, describe, expect, it, vi } from "vitest";
import { arenaRequest, ArenaRequestError } from "./arenaRequest";
import { setAuthTokenGetter } from "../lib/auth";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  setAuthTokenGetter(null);
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ saved: true }), { status: 200, headers: { "Content-Type": "application/json" } }));
});

describe("platform request transport", () => {
  it("refreshes an authenticated token before sending a saved mutation", async () => {
    localStorage.setItem("access_token", "old-test-token");
    setAuthTokenGetter(async () => "fresh-test-token");
    await arenaRequest("/platform/evaluations", { method: "POST", body: "{}" });
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("authorization")).toBe("Bearer fresh-test-token");
  });
  it("does not send an expired token when refresh fails", async () => {
    localStorage.setItem("access_token", "expired-test-token");
    setAuthTokenGetter(async () => { throw new Error("login_required"); });
    await expect(arenaRequest("/platform/evaluations", { method: "POST", body: "{}" })).rejects.toThrow("Your session has expired");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorage.getItem("access_token")).toBeNull();
  });
  it("never sends a stored token on an explicitly public read", async () => {
    localStorage.setItem("access_token", "test-only-token");
    await arenaRequest("/platform/resources", {}, { signedIn: false });
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.has("authorization")).toBe(false);
    expect(headers.has("content-type")).toBe(false);
  });
  it("preserves custom headers and uses JSON authentication for mutations", async () => {
    localStorage.setItem("access_token", "test-only-token");
    await arenaRequest("/platform/evaluations", { method: "POST", headers: { "X-Request-ID": "case-1" }, body: JSON.stringify({ name: "Evaluation" }) });
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("authorization")).toBe("Bearer test-only-token");
    expect(headers.get("content-type")).toBe("application/json");
    expect(headers.get("x-request-id")).toBe("case-1");
  });
  it("lets the browser set the multipart boundary for uploaded cases", async () => {
    const form = new FormData();
    form.append("file", new Blob(["{\"input\":\"text\"}\n"]), "cases.jsonl");
    await arenaRequest("/platform/evaluations/example/contributions/upload", { method: "POST", body: form });
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has("content-type")).toBe(false);
  });
  it("preserves cancellation when users change filters quickly", async () => {
    const cancelled = new DOMException("Cancelled", "AbortError");
    fetchMock.mockRejectedValueOnce(cancelled);
    await expect(arenaRequest("/platform/discovery")).rejects.toBe(cancelled);
  });
  it("turns validation failures into a field-specific error", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ detail: [{ loc: ["body", "name"], msg: "Field required" }] }), { status: 422 }));
    const error = await arenaRequest("/platform/evaluations").catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ArenaRequestError);
    expect((error as ArenaRequestError).message).toBe("name: Field required");
  });
});

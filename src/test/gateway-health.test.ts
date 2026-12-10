import { describe, expect, it } from "vitest";

import { DEFAULT_GATEWAY_URL, normalizeGatewayUrl } from "@/lib/gateway-health";

describe("gateway address", () => {
  it("uses the archived public gateway as the default", () => {
    expect(DEFAULT_GATEWAY_URL).toBe("https://codex.alazab.com");
  });

  it("normalizes an HTTPS origin and keeps a deployment path", () => {
    expect(normalizeGatewayUrl(" https://codex.example.com/codex/ ")).toBe(
      "https://codex.example.com/codex",
    );
  });

  it("rejects insecure HTTP addresses", () => {
    expect(() => normalizeGatewayUrl("http://codex.example.com")).toThrow("Use an HTTPS address");
  });

  it("rejects credentials embedded in an address", () => {
    expect(() => normalizeGatewayUrl("https://user:secret@codex.example.com")).toThrow(
      "Remove any username or password",
    );
  });
});
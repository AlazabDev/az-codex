import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { agentModelLabel, agentProfileSchema, DEFAULT_AGENTS, parseAgents } from "@/lib/agents";
import {
  listOllamaModels,
  ollamaCapabilities,
  ollamaConfig,
  ollamaErrorMessage,
  validateOllamaAttachments,
} from "@/lib/ai/ollama.server";
import type { UIMessage } from "ai";

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const messageWithFile = (mediaType: string): UIMessage[] => [
  {
    id: "u1",
    role: "user",
    parts: [{ type: "file", mediaType, url: "https://storage.example/file" }],
  },
];

describe("Ollama model configuration", () => {
  it("preserves existing agents and persists namespaced Ollama model names", () => {
    const local = { ...DEFAULT_AGENTS[0]!, id: "local", model: "ollama/team/qwen:8b" };
    const config = parseAgents({ list: [...DEFAULT_AGENTS, local], activeId: "local" });
    expect(config.list.slice(0, 3)).toEqual(DEFAULT_AGENTS);
    expect(config.list[3]?.model).toBe("ollama/team/qwen:8b");
    expect(config.activeId).toBe("local");
    expect(agentModelLabel("ollama/team/qwen:8b")).toBe("Ollama · team/qwen:8b");
  });

  it.each(["ollama/", "ollama/bad model", "http://localhost", "unknown/model"])(
    "rejects invalid model %s",
    (model) => {
      expect(agentProfileSchema.safeParse({ ...DEFAULT_AGENTS[0], model }).success).toBe(false);
    },
  );

  it("uses the server-side Supabase proxy", () => {
    expect(ollamaConfig()).toEqual({
      baseURL: "https://test.supabase.co/functions/v1/ollama-proxy",
      headers: { Authorization: "Bearer test-service-key", apikey: "test-service-key" },
      authMode: "supabase-edge",
    });
  });
  it("rejects missing server credentials", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(() => ollamaConfig()).toThrow();
  });
  it("rejects non-HTTPS project URLs", () => {
    vi.stubEnv("SUPABASE_URL", "http://localhost:54321");
    expect(() => ollamaConfig()).toThrow();
  });
});

describe("Ollama discovery and capabilities", () => {
  it("fetches the deployment's catalog, deduplicates it and excludes invalid names", async () => {
    vi.stubEnv("OLLAMA_BASE_URL", "http://localhost:11434");
    vi.stubEnv("OLLAMA_API_KEY", "private-key");
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        models: [
          { name: "qwen:8b" },
          { name: "gpt-oss:20b" },
          { name: "qwen:8b" },
          { name: "bad name" },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    expect(await listOllamaModels()).toEqual([
      { id: "ollama/gpt-oss:20b", label: "gpt-oss:20b" },
      { id: "ollama/qwen:8b", label: "qwen:8b" },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://test.supabase.co/functions/v1/ollama-proxy",
      expect.objectContaining({
        redirect: "error",
        headers: expect.objectContaining({ Authorization: "Bearer test-service-key" }),
      }),
    );
  });

  it("recognizes tools/vision and sends the unprefixed model to /api/show", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ capabilities: ["completion", "tools", "vision"] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await ollamaCapabilities("ollama/qwen:8b")).toEqual({
      tools: true,
      vision: true,
      thinking: false,
    });
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({ path: "/api/show", body: { model: "qwen:8b" } });
  });

  it("falls back to text-only on older servers and rejects embedding-only models", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({}))
        .mockResolvedValueOnce(Response.json({ capabilities: ["embedding"] })),
    );
    expect(await ollamaCapabilities("ollama/old:latest")).toEqual({
      tools: false,
      vision: false,
      thinking: false,
    });
    await expect(ollamaCapabilities("ollama/embed:latest")).rejects.toThrow("لا يدعم المحادثة");
  });

  it("explains missing models and hides upstream error details", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("secret details", { status: 404 })),
    );
    await expect(ollamaCapabilities("ollama/deleted:latest")).rejects.toThrow("غير موجود");
    expect(ollamaErrorMessage(new Error("private-key from upstream"))).not.toContain("private-key");
  });

  it("supports images only for vision models and rejects unsupported documents", () => {
    expect(() => validateOllamaAttachments(messageWithFile("image/png"), true)).not.toThrow();
    expect(() => validateOllamaAttachments(messageWithFile("image/png"), false)).toThrow(
      "لا يدعم الصور",
    );
    expect(() => validateOllamaAttachments(messageWithFile("application/pdf"), true)).toThrow(
      "المرفقات المصورة فقط",
    );
    expect(() => validateOllamaAttachments([], false)).not.toThrow();
  });
});

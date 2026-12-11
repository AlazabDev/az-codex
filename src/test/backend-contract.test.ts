import { describe, expect, it } from "vitest";
import { appendMessageSchema, createThreadSchema, listMessagesSchema, listThreadsSchema } from "@/lib/backend-contract";

const id = "550e8400-e29b-41d4-a716-446655440000";

describe("Backend request contracts", () => {
  it("trims valid titles and rejects empty or oversized titles", () => {
    expect(createThreadSchema.parse({ title: " Test " }).title).toBe("Test");
    expect(createThreadSchema.safeParse({ title: " " }).success).toBe(false);
    expect(createThreadSchema.safeParse({ title: "x".repeat(201) }).success).toBe(false);
  });
  it("bounds pagination", () => {
    expect(listThreadsSchema.parse({})).toEqual({ offset: 0, limit: 50 });
    expect(listThreadsSchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(listMessagesSchema.safeParse({ threadId: id, offset: -1 }).success).toBe(false);
  });
  it("rejects invalid identifiers and client-supplied roles or owners", () => {
    const valid = { threadId: id, messageId: id, content: "hello" };
    expect(appendMessageSchema.safeParse(valid).success).toBe(true);
    for (const extra of [{ role: "assistant" }, { user_id: id }, { owner_id: id }, { threadId: "invalid" }, { content: " " }, { content: "x".repeat(32001) }]) {
      expect(appendMessageSchema.safeParse({ ...valid, ...extra }).success).toBe(false);
    }
  });
});

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  appendMessageSchema,
  createThreadSchema,
  listMessagesSchema,
  listThreadsSchema,
} from "@/lib/backend-contract";

export const createThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createThreadSchema)
  .handler(async ({ data, context }) => {
    const { data: thread, error } = await context.supabase
      .from("threads")
      .insert({ title: data.title, user_id: context.userId })
      .select("id,title,created_at,updated_at,archived,pinned")
      .single();
    if (error) throw new Error("Unable to create thread");
    return thread;
  });

export const listThreads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(listThreadsSchema)
  .handler(async ({ data, context }) => {
    const { data: threads, error } = await context.supabase
      .from("threads")
      .select("id,title,created_at,updated_at,archived,pinned")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false })
      .order("id")
      .range(data.offset, data.offset + data.limit - 1);
    if (error) throw new Error("Unable to list threads");
    return threads;
  });

export const listMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(listMessagesSchema)
  .handler(async ({ data, context }) => {
    const { data: thread, error: threadError } = await context.supabase
      .from("threads").select("id").eq("id", data.threadId)
      .eq("user_id", context.userId).maybeSingle();
    if (threadError || !thread) throw new Error("Thread unavailable");
    const { data: messages, error } = await context.supabase
      .from("messages")
      .select("id,sdk_id,role,parts,created_at")
      .eq("thread_id", data.threadId)
      .eq("user_id", context.userId)
      .order("created_at")
      .order("id")
      .range(data.offset, data.offset + data.limit - 1);
    if (error) throw new Error("Unable to list messages");
    return messages;
  });

export const appendUserMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(appendMessageSchema)
  .handler(async ({ data, context }) => {
    const { data: thread, error: threadError } = await context.supabase
      .from("threads").select("id").eq("id", data.threadId)
      .eq("user_id", context.userId).maybeSingle();
    if (threadError || !thread) throw new Error("Thread unavailable");
    const { data: message, error } = await context.supabase
      .from("messages")
      .insert({
        thread_id: data.threadId,
        user_id: context.userId,
        sdk_id: data.messageId,
        role: "user",
        parts: [{ type: "text", text: data.content }],
      })
      .select("id,sdk_id,role,parts,created_at")
      .single();
    if (error) throw new Error("Unable to save message");
    return message;
  });

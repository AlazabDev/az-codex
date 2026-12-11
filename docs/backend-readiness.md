# Backend readiness — develop

Database: refpgfvhfzralhzwnyyi. Existing schema is authoritative; do not create chat_messages or duplicate threads/messages. AGENTS.md reserves migrations and generated integrations for Lovable.

## Implemented foundation
- Authenticated thread creation and paginated thread/message reads.
- User message append with strict request validation, caller identity from JWT, thread ownership checks, and user-scoped Supabase client (RLS).
- Caller must send a valid Supabase access token as Authorization: Bearer <token>. No UI login or automatic auth attachment is implemented by this change.
- Message IDs are client-generated UUIDs; duplicate IDs are rejected by existing unique constraint. Retry reconciliation and atomic run/message persistence remain open.

## Observed release blockers (2026-12-11)
- Existing provider constraints permit foundry/openai/gemini/codex, not deepseek. Confirm managed gateway model IDs and provider mapping before enabling DeepSeek; do not bypass schema constraints.
- AI completion, streaming, execution run lifecycle, tool permissions, quotas/rate limits and authenticated UI integration are not implemented.
- Execution records currently have owner ALL policies; they cannot be treated as tamper-proof audit logs until write privileges are separated.
- app_user_connections has RLS but no policies; keep denied until intended access is clarified.
- Supabase leaked password protection disabled.
- Verify database grants, cross-user isolation, storage access, provider availability, and production secrets in actual hosting environment.
- Keep external gateway health browser-safe and execution/filesystem/terminal on separate Rust service as required by AGENTS.md.

## Release checks
Run bun install --frozen-lockfile, bun run lint, bun run test, bun run build and bunx --no-install tsc --noEmit. Verify two real authenticated users cannot read or append to each other's threads, unauthenticated calls fail, and duplicate message IDs cannot create duplicate rows. Verify deployed SSR/runtime with the real environment. Do not publish until all release blockers are resolved.

# Migration roadmap

- [x] Build an AZ Codex gateway overview with the source brand, theme switch, and read-only health probes.
- [x] Confirm the user's public HTTPS server address: `https://codex.alazab.com` resolves to `84.13.134.80`.
- [x] Verify the preview layout, HTTPS input validation, and mocked health/readiness responses.
- [x] Verify read-only GET requests to `/healthz` and `/readyz`; both returned HTTP 200 from `84.13.134.80`.
- [ ] If live status should appear in the browser panel, allow the accessible app origin in the gateway's CORS settings; browser reads are currently blocked, and the hosted preview requires a Lovable sign-in unavailable in this project.
- [x] Record server, account, saved-data, and provider dependencies without claiming the full workspace was migrated.

## Agent workspace expansion

- [ ] Build agent profiles and multi-agent execution with Gemini and DeepSeek through the app's managed AI service.
- [ ] Configure caller-authenticated MCP tools backed by Supabase and preserve row-level access rules.
- [ ] Verify provider availability, MCP manifest generation, and which connection steps still require publishing or account setup.
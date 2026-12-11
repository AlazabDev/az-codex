import { tool } from "ai";
import { z } from "zod";
import { workspaceCommand, workspacePathAllowed, workspaceUserAllowed } from "@/lib/workspace-policy";

export function benchToolsEnabled(userId: string) {
  return process.env["BENCH_TOOLS_ENABLED"] === "1" &&
    workspaceUserAllowed(userId, process.env["BENCH_TOOLS_ALLOWED_USERS"]);
}

export function benchTools(userId: string) {
  function authorize() {
    if (!benchToolsEnabled(userId)) throw new Error("Workspace access denied");
  }
  const workspace = z.enum(["bench", "codex"]).default("bench");
  async function safePath(relative: string, kind: "bench" | "codex") {
    authorize();
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const configured = process.env[kind === "bench" ? "FRAPPE_BENCH_PATH" : "CODEX_APP_PATH"];
    if (!configured || !path.isAbsolute(configured)) throw new Error("Workspace not configured");
    if (!workspacePathAllowed(relative)) throw new Error("Path denied");
    const root = await fs.realpath(configured);
    const target = await fs.realpath(path.resolve(root, relative));
    const rel = path.relative(root, target);
    if (rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel) ||
        !workspacePathAllowed(rel)) throw new Error("Path outside workspace");
    return target;
  }
  return {
    workspace_read_file: tool({
      description: "Read a regular non-secret workspace file (bounded output).",
      inputSchema: z.object({ path: z.string().max(1024), workspace }),
      execute: async ({ path, workspace }) => {
        const fs = await import("node:fs/promises");
        const { constants } = await import("node:fs");
        const handle = await fs.open(await safePath(path, workspace), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
        try {
          if (!(await handle.stat()).isFile()) throw new Error("Regular file required");
          const buffer = Buffer.alloc(50000);
          const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
          return buffer.subarray(0, bytesRead).toString("utf8");
        } finally { await handle.close(); }
      },
    }),
    workspace_list: tool({
      description: "List non-secret workspace entries.",
      inputSchema: z.object({ path: z.string().max(1024).default("."), workspace }),
      execute: async ({ path, workspace }) => {
        const fs = await import("node:fs/promises");
        return (await fs.readdir(await safePath(path, workspace), { withFileTypes: true }))
          .filter((entry) => !entry.isSymbolicLink() && workspacePathAllowed(entry.name))
          .slice(0, 1000).map((entry) => entry.name + (entry.isDirectory() ? "/" : ""));
      },
    }),
    workspace_run: tool({
      description: "Run an approved read-only diagnostic command, without a shell.",
      inputSchema: z.object({ command: z.enum(["git status", "git diff", "git log", "bench version"]), workspace }),
      needsApproval: true,
      execute: async ({ command, workspace }) => {
        authorize();
        const spec = workspaceCommand(command);
        if (!spec) throw new Error("Command denied");
        const cwd = await safePath(".", workspace);
        const { execFile } = await import("node:child_process");
        return await new Promise<string>((resolve, reject) => {
          execFile(spec.executable, spec.args, {
            cwd, timeout: 30000, maxBuffer: 200000, shell: false,
            env: { PATH: process.env["PATH"] ?? "/usr/bin:/bin", HOME: "/nonexistent",
              GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null", GIT_OPTIONAL_LOCKS: "0" },
          }, (error, stdout, stderr) => {
            if (error) reject(new Error("Diagnostic command failed"));
            else resolve((stdout + stderr).slice(0, 20000));
          });
        });
      },
    }),
  };
}

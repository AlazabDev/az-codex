import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  Check,
  CircleAlert,
  CircleCheck,
  Clock3,
  Command,
  ExternalLink,
  Globe2,
  LoaderCircle,
  Moon,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  Sun,
  TerminalSquare,
  Waypoints,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  checkGatewayHealth,
  DEFAULT_GATEWAY_URL,
  loadGatewayUrl,
  normalizeGatewayUrl,
  saveGatewayUrl,
  type GatewayHealthResult,
} from "@/lib/gateway-health";

type Theme = "light" | "dark";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AZ Codex | Gateway overview" },
      {
        name: "description",
        content: "Gateway status and connection settings for the AZ Codex workspace.",
      },
      { property: "og:title", content: "AZ Codex | Gateway overview" },
      {
        property: "og:description",
        content: "Gateway status and connection settings for the AZ Codex workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [gatewayInput, setGatewayInput] = useState(DEFAULT_GATEWAY_URL);
  const [savedGateway, setSavedGateway] = useState(DEFAULT_GATEWAY_URL);
  const [health, setHealth] = useState<GatewayHealthResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const saved = loadGatewayUrl();
    setGatewayInput(saved);
    setSavedGateway(saved);
    const savedTheme = window.localStorage.getItem("az-codex.theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
      document.documentElement.dataset["theme"] = savedTheme;
    }
  }, []);

  const gatewayResponded = health?.checks.some((check) => check.path === "healthz" && check.ok) ?? false;
  const gatewayReady = health?.checks.some((check) => check.path === "readyz" && check.ok) ?? false;

  async function handleCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setHealth(null);
    setChecking(true);

    try {
      const normalized = saveGatewayUrl(gatewayInput);
      setGatewayInput(normalized);
      setSavedGateway(normalized);
      const result = await checkGatewayHealth(normalized);
      setHealth(result);
      setLastChecked(new Date().toLocaleString());
      if (!result.checks.some((check) => check.ok)) {
        setError("No response from this preview. Confirm the address is public and permits this app in its CORS settings.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The gateway address could not be checked.");
    } finally {
      setChecking(false);
    }
  }

  function handleThemeToggle() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset["theme"] = nextTheme;
    window.localStorage.setItem("az-codex.theme", nextTheme);
  }

  return (
    <div className="codex-app-shell">
      <aside className="app-sidebar" aria-label="AZ Codex navigation">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            <TerminalSquare size={19} strokeWidth={2.2} />
          </div>
          <div className="brand-wordmark">
            <span>AZ CODEX</span>
            <small>WORKSPACE SYSTEM</small>
          </div>
        </div>

        <div className="sidebar-workspace">
          <div className="workspace-monogram">AZ</div>
          <div className="workspace-label">
            <span>Workspace</span>
            <strong>Codex Gateway</strong>
          </div>
          <span className={`connection-dot ${gatewayResponded ? "connection-dot--online" : ""}`} />
        </div>

        <div className="sidebar-section-label">CONTROL</div>
        <nav className="sidebar-nav">
          <a className="sidebar-nav-item sidebar-nav-item--active" href="#overview">
            <Activity size={17} />
            <span>Overview</span>
            <span className="nav-item-indicator" />
          </a>
          <a className="sidebar-nav-item" href="#gateway-panel">
            <Globe2 size={17} />
            <span>Gateway</span>
          </a>
          <a className="sidebar-nav-item" href="#runtime-panel">
            <Waypoints size={17} />
            <span>Runtime boundary</span>
          </a>
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-runtime-note">
          <div className="runtime-note-icon">
            <ShieldCheck size={16} />
          </div>
          <div>
            <strong>Read-only preview</strong>
            <span>No commands sent</span>
          </div>
        </div>
        <div className="sidebar-footer">
          <span className="footer-status-mark" />
          <span>{gatewayResponded ? "Gateway reachable" : "Gateway not checked"}</span>
          <span className="footer-version">v1</span>
        </div>
      </aside>

      <main className="app-main" id="overview">
        <header className="topbar">
          <div className="breadcrumb-line">
            <span>AZ CODEX</span>
            <span className="breadcrumb-divider">/</span>
            <strong>Gateway overview</strong>
          </div>
          <div className="topbar-actions">
            <div className={`topbar-status ${gatewayResponded ? "topbar-status--online" : ""}`}>
              <span className="status-pulse" />
              {gatewayResponded ? "Gateway online" : "Not checked"}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="theme-toggle"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              onClick={handleThemeToggle}
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </Button>
            <div className="profile-chip" aria-label="AZ Codex workspace">
              <span className="profile-avatar">AZ</span>
              <span>Workspace</span>
            </div>
          </div>
        </header>

        <div className="overview-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> CONTROL PLANE</div>
              <h1>Gateway overview</h1>
              <p>Self-hosted runtime status and connection settings.</p>
            </div>
            <div className="heading-meta">
              <span className="meta-label">ENVIRONMENT</span>
              <span className="environment-pill"><span /> SELF-HOSTED</span>
            </div>
          </section>

          <section className="status-grid" aria-label="Gateway status summary">
            <article className="status-card">
              <div className="status-card-topline">
                <span>GATEWAY</span>
                <div className="status-icon status-icon--amber"><Server size={17} /></div>
              </div>
              <div className="status-card-value">{health ? (gatewayResponded ? "Reachable" : "Unavailable") : "Not checked"}</div>
              <div className="status-card-foot">
                <span className={`tiny-indicator ${gatewayResponded ? "tiny-indicator--green" : ""}`} />
                <span>{health ? (gatewayResponded ? "Health probe passed" : "Health probe failed") : "Waiting for a check"}</span>
              </div>
            </article>

            <article className="status-card">
              <div className="status-card-topline">
                <span>READINESS</span>
                <div className="status-icon status-icon--teal"><CircleCheck size={17} /></div>
              </div>
              <div className="status-card-value">{health ? (gatewayReady ? "Ready" : "Not ready") : "Not checked"}</div>
              <div className="status-card-foot">
                <span className={`tiny-indicator ${gatewayReady ? "tiny-indicator--green" : ""}`} />
                <span>{health ? (gatewayReady ? "Ready probe passed" : "Ready probe failed") : "Waiting for a check"}</span>
              </div>
            </article>

            <article className="status-card status-card--runtime">
              <div className="status-card-topline">
                <span>EXECUTION HOST</span>
                <div className="status-icon status-icon--slate"><Command size={17} /></div>
              </div>
              <div className="status-card-value">External</div>
              <div className="status-card-foot">
                <span className="tiny-indicator tiny-indicator--neutral" />
                <span>Remains on the Codex host</span>
              </div>
            </article>
          </section>

          <section className="content-grid">
            <article className="panel gateway-panel" id="gateway-panel">
              <div className="panel-heading">
                <div className="panel-heading-icon"><Globe2 size={18} /></div>
                <div>
                  <h2>Gateway address</h2>
                  <p>HTTPS endpoint for the self-hosted service</p>
                </div>
                <span className="panel-heading-tag">CONNECTION</span>
              </div>

              <form className="gateway-form" onSubmit={handleCheck}>
                <label className="field-label" htmlFor="gateway-url">PUBLIC SERVER ADDRESS</label>
                <div className="gateway-input-row">
                  <div className="gateway-input-wrap">
                    <Globe2 size={17} aria-hidden="true" />
                    <input
                      id="gateway-url"
                      name="gateway-url"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      spellCheck={false}
                      value={gatewayInput}
                      onChange={(event) => {
                        setGatewayInput(event.target.value);
                        setHealth(null);
                        setLastChecked(null);
                        setError(null);
                      }}
                      placeholder="https://codex.example.com"
                      aria-describedby="gateway-error gateway-saved"
                    />
                  </div>
                  <Button type="submit" disabled={checking} className="check-button">
                    {checking ? <LoaderCircle size={16} className="spin" /> : <RefreshCw size={16} />}
                    <span>{checking ? "Checking" : "Check connection"}</span>
                  </Button>
                </div>
                <div className="form-footline">
                  <span id="gateway-saved" className="saved-address">
                    <Save size={13} /> Saved on this device: <strong>{savedGateway}</strong>
                  </span>
                  {lastChecked ? <span className="last-checked"><Clock3 size={13} /> {lastChecked}</span> : null}
                </div>
                {error ? (
                  <div className="inline-alert" id="gateway-error" role="alert">
                    <CircleAlert size={16} />
                    <span>{error}</span>
                  </div>
                ) : null}
              </form>

              <div className="probe-results" aria-live="polite">
                <div className="probe-results-heading">
                  <span>PUBLIC HEALTH PROBES</span>
                  <span className="probe-results-label">GET only</span>
                </div>
                <ProbeRow label="Health" path="/healthz" check={health?.checks.find((check) => check.path === "healthz")} />
                <ProbeRow label="Readiness" path="/readyz" check={health?.checks.find((check) => check.path === "readyz")} />
              </div>
            </article>

            <article className="panel boundary-panel" id="runtime-panel">
              <div className="panel-heading">
                <div className="panel-heading-icon panel-heading-icon--quiet"><ShieldCheck size={18} /></div>
                <div>
                  <h2>Runtime boundary</h2>
                  <p>Capabilities still hosted outside this app</p>
                </div>
              </div>
              <div className="boundary-list">
                <BoundaryRow icon={<TerminalSquare size={16} />} label="Codex process" value="External host" />
                <BoundaryRow icon={<Waypoints size={16} />} label="Profiles and sessions" value="External host" />
                <BoundaryRow icon={<ShieldCheck size={16} />} label="Sign-in and roles" value="External host" />
                <BoundaryRow icon={<Activity size={16} />} label="Files and terminals" value="Not exposed here" />
              </div>
              <div className="boundary-callout">
                <ShieldCheck size={15} />
                <span>This preview checks public status only. It does not sign in, read session data, or send commands.</span>
              </div>
            </article>
          </section>

          <footer className="page-footer">
            <span><span className="footer-dot" /> AZ CODEX · GATEWAY CONTROL</span>
            <span><ExternalLink size={13} /> No production service settings were changed</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function ProbeRow({
  label,
  path,
  check,
}: {
  label: string;
  path: string;
  check: GatewayHealthResult["checks"][number] | undefined;
}) {
  return (
    <div className="probe-row">
      <div className="probe-name">
        <span className={`probe-state ${check ? (check.ok ? "probe-state--ok" : "probe-state--error") : ""}`}>
          {check ? check.ok ? <Check size={12} /> : <CircleAlert size={12} /> : <span />}
        </span>
        <span>{label}</span>
        <code>{path}</code>
      </div>
      <div className={`probe-response ${check ? (check.ok ? "probe-response--ok" : "probe-response--error") : ""}`}>
        {check ? check.status ?? "No response" : "Not checked"}
      </div>
    </div>
  );
}

function BoundaryRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="boundary-row">
      <span className="boundary-icon">{icon}</span>
      <span className="boundary-label">{label}</span>
      <span className="boundary-value">{value}</span>
    </div>
  );
}

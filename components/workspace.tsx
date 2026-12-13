"use client";
import { useState } from "react";
import { useTheme, useWallet } from "./providers";
import { AppShell, ConnectScreen } from "./app-shell";
import { Panel } from "./console-data";
import { CopyButton } from "./kit";
import { Metrics } from "./overview";
import { Projects, ScopedTools, ProjectDetail } from "./project-tools";
import { Deliveries, Events } from "./history";
import { apiOrigin } from "@/lib/config";
import type { Section } from "@/lib/navigation";

export function Workspace({
  section,
  projectId,
}: {
  section: Section;
  projectId?: string;
}) {
  const { session } = useWallet();
  const [revision, setRevision] = useState(0);
  if (!session) return <ConnectScreen />;
  const view = { session, revision, refresh: () => setRevision((n) => n + 1) };
  return (
    <AppShell
      key={session.accessToken}
      section={section}
      refresh={view.refresh}
    >
      {section === "overview" && <Metrics overview {...view} />}
      {section === "analytics" && <Metrics {...view} />}
      {section === "projects" &&
        (projectId ? (
          <ProjectDetail key={projectId} id={projectId} {...view} />
        ) : (
          <Projects {...view} />
        ))}
      {(section === "monitors" ||
        section === "api-keys" ||
        section === "webhooks") && (
        <ScopedTools key={section} section={section} {...view} />
      )}
      {section === "events" && <Events {...view} />}
      {section === "deliveries" && <Deliveries {...view} />}
      {section === "settings" && <Settings />}
    </AppShell>
  );
}
function Settings() {
  const { session, disconnect } = useWallet();
  const { theme, changeTheme } = useTheme();
  if (!session) return null;
  return (
    <>
      <Panel title="Wallet and network">
        <dl className="details">
          <dt>Connected wallet</dt>
          <dd>
            {session.address} <CopyButton value={session.address} />
          </dd>
          <dt>Chain ID</dt>
          <dd>{session.chainId}</dd>
          <dt>Relaybase API</dt>
          <dd>{apiOrigin()}/api/v1</dd>
          <dt>Session expires</dt>
          <dd>{new Date(session.expiresAt).toLocaleString()}</dd>
        </dl>
        <button onClick={disconnect}>Disconnect wallet</button>
      </Panel>
      <Panel title="Appearance">
        <div className="row">
          {(["light", "dark", "system"] as const).map((t) => (
            <button
              className={theme === t ? "primary capitalize" : "capitalize"}
              aria-pressed={theme === t}
              key={t}
              onClick={() => changeTheme(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </Panel>
    </>
  );
}

"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  request,
  projectPath,
  webhookPath,
  type EndpointState,
  type Session,
  type ApiKey,
  type Monitor,
  type Project,
} from "@/lib/api";
import { callRealm } from "@/lib/wallet";
import { demoPath, registryPath, validRealm } from "@/lib/config";
import { CopyButton } from "./kit";
import {
  Panel,
  State,
  Paginated,
  Feedback,
  Status,
  useData,
  useMutation,
  submitted,
  date,
  type ViewProps,
} from "./console-data";
const projectUrl = (id: string) => "/app/projects/" + encodeURIComponent(id);
export function Projects({
  session,
  revision,
  refresh,
}: {
  session: Session;
  revision: number;
  refresh: () => void;
}) {
  const [name, setName] = useState("");
  const action = useMutation(refresh);
  return (
    <>
      <Panel
        title="Register a project"
        description="Projects are registered on chain with your wallet."
      >
        <form
          className="form-row"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            action.run(async () => {
              const hash = await callRealm(session, "RegisterProject", [
                name.trim(),
              ]);
              setName("");
              return submitted(hash);
            });
          }}
        >
          <label>
            Project name
            <input
              required
              maxLength={80}
              pattern="[A-Za-z0-9 _.\-]+"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My application"
            />
          </label>
          <button
            className="primary"
            disabled={action.busy || !name.trim() || !validRealm(registryPath)}
          >
            Register project
          </button>
        </form>
        {!validRealm(registryPath) && (
          <p className="muted">Registry realm not configured.</p>
        )}
        <Feedback {...action} />
      </Panel>
      <Panel title="Your projects">
        <Paginated<Project>
          path="/projects"
          token={session.accessToken}
          revision={revision}
          search={{
            label: "Find a project on this page",
            text: (p) => p.name + " " + p.onchainId,
          }}
          empty="No indexed projects yet. Register a project and refresh after confirmation."
          render={(items) => (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>On-chain ID</th>
                    <th>Monitors</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td className="mono">{p.onchainId}</td>
                      <td>{p._count.monitors}</td>
                      <td>
                        <Status value={p.active ? "ACTIVE" : "PAUSED"} />
                      </td>
                      <td>
                        <Link
                          className="action secondary"
                          href={projectUrl(p.id)}
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        />
      </Panel>
    </>
  );
}

export function Monitors({
  project,
  session,
  revision,
  refresh,
}: {
  project: Project;
  session: Session;
  revision: number;
  refresh: () => void;
}) {
  const [realm, setRealm] = useState(demoPath);
  const [eventType, setEventType] = useState("DemoEvent");
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<Monitor | null>(null);
  const action = useMutation(refresh);
  return (
    <Panel
      title={project.name + " / monitors"}
      description="Monitor configuration is authoritative on chain. Endpoint URLs stay private."
    >
      <form
        className="form-row"
        onSubmit={(e) => {
          e.preventDefault();
          action.run(async () =>
            submitted(
              await callRealm(session, "CreateMonitor", [
                project.onchainId,
                realm.trim(),
                eventType.trim(),
              ]),
            ),
          );
        }}
      >
        <label>
          Target realm
          <input
            value={realm}
            required
            maxLength={200}
            onChange={(e) => setRealm(e.target.value)}
            placeholder="gno.land/r/…"
          />
        </label>
        <label>
          Event type
          <input
            value={eventType}
            required
            maxLength={64}
            pattern="[A-Za-z][A-Za-z0-9_]*"
            onChange={(e) => setEventType(e.target.value)}
          />
        </label>
        <button
          className="primary"
          disabled={
            action.busy ||
            !validRealm(realm) ||
            project.registryPath !== registryPath
          }
        >
          Create monitor
        </button>
      </form>
      <Feedback {...action} />
      <Paginated<Monitor>
        path={projectPath(project.id) + "/monitors"}
        token={session.accessToken}
        revision={revision}
        empty="No indexed monitors for this project."
        render={(items) => (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Realm</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((m) => (
                  <tr key={m.id}>
                    <td>{m.eventType}</td>
                    <td className="mono">{m.realmPath}</td>
                    <td>{m.version}</td>
                    <td>
                      <Status value={m.status} />
                    </td>
                    <td>
                      <div className="row">
                        <button onClick={() => setSelected(m.id)}>
                          Webhook
                        </button>
                        {m.status !== "DELETED" && (
                          <>
                            <button
                              disabled={
                                action.busy ||
                                project.registryPath !== registryPath
                              }
                              onClick={() => setEditing(m)}
                            >
                              Edit
                            </button>
                            <button
                              disabled={
                                action.busy ||
                                project.registryPath !== registryPath
                              }
                              onClick={() =>
                                action.run(async () =>
                                  submitted(
                                    await callRealm(
                                      session,
                                      m.status === "ACTIVE"
                                        ? "PauseMonitor"
                                        : "ResumeMonitor",
                                      [project.onchainId, m.onchainId],
                                    ),
                                  ),
                                )
                              }
                            >
                              {m.status === "ACTIVE" ? "Pause" : "Resume"}
                            </button>
                            <button
                              disabled={
                                action.busy ||
                                project.registryPath !== registryPath
                              }
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "Delete this monitor permanently on chain?",
                                  )
                                )
                                  action.run(async () =>
                                    submitted(
                                      await callRealm(
                                        session,
                                        "DeleteMonitor",
                                        [project.onchainId, m.onchainId],
                                      ),
                                    ),
                                  );
                              }}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      />
      {editing && (
        <MonitorEditor
          key={editing.id}
          monitor={editing}
          project={project}
          session={session}
          refresh={refresh}
          close={() => setEditing(null)}
        />
      )}
      {selected && (
        <EndpointEditor
          key={selected}
          project={project.id}
          monitor={selected}
          session={session}
          revision={revision}
          refresh={refresh}
        />
      )}
    </Panel>
  );
}

function MonitorEditor({
  monitor,
  project,
  session,
  refresh,
  close,
}: {
  monitor: Monitor;
  project: Project;
  session: Session;
  refresh: () => void;
  close: () => void;
}) {
  const [realm, setRealm] = useState(monitor.realmPath);
  const [eventType, setEventType] = useState(monitor.eventType);
  const action = useMutation(refresh);
  return (
    <div className="subpanel">
      <h3>Update monitor {monitor.onchainId}</h3>
      <p className="muted">
        Changing the monitor increments its registry version. Older pending
        deliveries may be canceled.
      </p>
      <form
        className="form-row"
        onSubmit={(e) => {
          e.preventDefault();
          action.run(async () =>
            submitted(
              await callRealm(session, "UpdateMonitor", [
                project.onchainId,
                monitor.onchainId,
                realm.trim(),
                eventType.trim(),
              ]),
            ),
          );
        }}
      >
        <label>
          Target realm
          <input
            required
            maxLength={200}
            value={realm}
            onChange={(e) => setRealm(e.target.value)}
          />
        </label>
        <label>
          Event type
          <input
            required
            maxLength={64}
            pattern="[A-Za-z][A-Za-z0-9_]*"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
          />
        </label>
        <button
          className="primary"
          disabled={
            action.busy ||
            !validRealm(realm) ||
            project.registryPath !== registryPath ||
            (realm === monitor.realmPath && eventType === monitor.eventType)
          }
        >
          Update on chain
        </button>
        <button type="button" onClick={close}>
          Close
        </button>
      </form>
      <Feedback {...action} />
    </div>
  );
}

function EndpointEditor({
  project,
  monitor,
  session,
  revision,
  refresh,
}: {
  project: string;
  monitor: string;
  session: Session;
  revision: number;
  refresh: () => void;
}) {
  const path = webhookPath(project, monitor);
  const { data, error } = useData<EndpointState>(
    path,
    session.accessToken,
    revision,
  );
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState("");
  const action = useMutation(refresh);
  return (
    <div className="subpanel">
      <h3>Webhook endpoint</h3>
      <State error={error} loading={!data && !error}>
        {data && (
          <p>
            Endpoint:{" "}
            {data.configured
              ? data.endpoint?.enabled
                ? "Enabled"
                : "Disabled"
              : "Not configured"}
          </p>
        )}
      </State>
      <form
        className="form-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            data?.configured &&
            !window.confirm(
              "Replace the endpoint and rotate its signing secret? Pending deliveries may be canceled.",
            )
          )
            return;
          setSecret("");
          action.run(async () => {
            const r = await request<{ signingSecret: string }>(path, {
              token: session.accessToken,
              method: "PUT",
              body: { url },
            });
            setSecret(r.signingSecret);
            setUrl("");
            return "Endpoint saved.";
          });
        }}
      >
        <label>
          HTTPS destination
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/webhook"
          />
        </label>
        <button
          className="primary"
          disabled={action.busy || !data || !url.startsWith("https://")}
        >
          Save endpoint
        </button>
        <button
          type="button"
          disabled={action.busy || !data?.endpoint?.enabled}
          onClick={() => {
            if (window.confirm("Disable webhook delivery?")) {
              setSecret("");
              action.run(async () => {
                await request(path, {
                  token: session.accessToken,
                  method: "DELETE",
                });
                return "Endpoint disabled.";
              });
            }
          }}
        >
          Disable
        </button>
      </form>
      <Feedback {...action} />
      {secret && (
        <div className="secret">
          <strong>Save this signing secret now. It is only shown once.</strong>
          <code>{secret}</code>
          <CopyButton value={secret} />
          <button onClick={() => setSecret("")}>Hide secret</button>
        </div>
      )}
    </div>
  );
}

export function KeyManager({
  project,
  session,
  revision,
  refresh,
}: {
  project: string;
  session: Session;
  revision: number;
  refresh: () => void;
}) {
  const path = projectPath(project) + "/api-keys";
  const [name, setName] = useState("");
  const [days, setDays] = useState("30");
  const [secret, setSecret] = useState("");
  const action = useMutation(refresh);
  return (
    <Panel title="Project API keys">
      <form
        className="form-row"
        onSubmit={(e) => {
          e.preventDefault();
          setSecret("");
          action.run(async () => {
            const r = await request<{ token: string }>(path, {
              token: session.accessToken,
              method: "POST",
              body: { name: name.trim(), expiresInDays: Number(days) },
            });
            setSecret(r.token);
            setName("");
            return "API key created.";
          });
        }}
      >
        <label>
          Key name
          <input
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Backend service"
          />
        </label>
        <label>
          Expires in days
          <input
            type="number"
            min={1}
            max={90}
            required
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </label>
        <button className="primary" disabled={action.busy}>
          Create key
        </button>
      </form>
      <Feedback {...action} />
      {secret && (
        <div className="secret">
          <strong>Store this key securely. It will not be shown again.</strong>
          <code>{secret}</code>
          <CopyButton value={secret} />
          <button onClick={() => setSecret("")}>Hide key</button>
        </div>
      )}
      <Paginated<ApiKey>
        path={path}
        token={session.accessToken}
        revision={revision}
        empty="No API keys yet."
        render={(items) => (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Prefix</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((k) => (
                  <tr key={k.id}>
                    <td>{k.name}</td>
                    <td className="mono">{k.prefix}…</td>
                    <td>{date(k.expiresAt)}</td>
                    <td>
                      <Status
                        value={
                          k.revokedAt
                            ? "REVOKED"
                            : Date.parse(k.expiresAt) <= Date.now()
                              ? "EXPIRED"
                              : "ACTIVE"
                        }
                      />
                    </td>
                    <td>
                      <button
                        disabled={action.busy || Boolean(k.revokedAt)}
                        onClick={() => {
                          if (window.confirm("Revoke this API key?"))
                            action.run(async () => {
                              await request(
                                path + "/" + encodeURIComponent(k.id),
                                {
                                  token: session.accessToken,
                                  method: "DELETE",
                                },
                              );
                              return "Key revoked.";
                            });
                        }}
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      />
    </Panel>
  );
}

export function ProjectPicker({
  session,
  revision,
  onSelect,
  selected,
}: {
  session: Session;
  revision: number;
  onSelect(project: Project): void;
  selected?: string;
}) {
  return (
    <Panel title="Select a project">
      <Paginated<Project>
        path="/projects"
        token={session.accessToken}
        revision={revision}
        empty="Register a project to get started."
        render={(items) => (
          <div className="row wrap">
            {items.map((p) => (
              <button
                key={p.id}
                aria-pressed={selected === p.id}
                className={selected === p.id ? "primary" : ""}
                onClick={() => onSelect(p)}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      />
    </Panel>
  );
}
export function ScopedTools({
  section,
  ...view
}: ViewProps & { section: "monitors" | "webhooks" | "api-keys" }) {
  const [project, setProject] = useState<Project | null>(null);
  return (
    <>
      <ProjectPicker {...view} selected={project?.id} onSelect={setProject} />
      {project &&
        (section === "api-keys" ? (
          <KeyManager key={project.id} project={project.id} {...view} />
        ) : section === "monitors" ? (
          <Monitors key={project.id} project={project} {...view} />
        ) : (
          <WebhookMonitors key={project.id} project={project} {...view} />
        ))}
    </>
  );
}
function WebhookMonitors({
  project,
  ...view
}: ViewProps & { project: Project }) {
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  return (
    <Panel
      title={"Webhook endpoints · " + project.name}
      description="Choose the monitor whose events should reach your HTTPS endpoint."
    >
      <Paginated<Monitor>
        path={projectPath(project.id) + "/monitors"}
        token={view.session.accessToken}
        revision={view.revision}
        empty="Create a monitor for this project first."
        render={(items) => (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Monitor</th>
                  <th>Event</th>
                  <th>Realm</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((m) => (
                  <tr key={m.id}>
                    <td>{m.onchainId}</td>
                    <td>{m.eventType}</td>
                    <td className="mono">{m.realmPath}</td>
                    <td>
                      <Status value={m.status} />
                    </td>
                    <td>
                      <button onClick={() => setMonitor(m)}>Configure</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      />
      {monitor && (
        <EndpointEditor
          key={monitor.id}
          project={project.id}
          monitor={monitor.id}
          {...view}
        />
      )}
      <Link className="doc-link" href="/docs#signatures">
        Webhook signature verification ↗
      </Link>
    </Panel>
  );
}
export function ProjectDetail({ id, ...view }: ViewProps & { id: string }) {
  const { data, error } = useData<Project>(
    projectPath(id),
    view.session.accessToken,
    view.revision,
  );
  return (
    <>
      <Link className="doc-link" href="/app/projects">
        ← Projects
      </Link>
      <State error={error} loading={!data && !error}>
        {data && (
          <>
            <Panel title={data.name}>
              <dl className="details">
                <dt>Owner</dt>
                <dd>{data.ownerAddress}</dd>
                <dt>Registry realm</dt>
                <dd>{data.registryPath}</dd>
                <dt>On-chain ID</dt>
                <dd>{data.onchainId}</dd>
              </dl>
            </Panel>
            <Monitors project={data} {...view} />
          </>
        )}
      </State>
    </>
  );
}

"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ProjectPicker } from "./project-tools";
import { type Project } from "@/lib/api";
import { X } from "lucide-react";
import {
  request,
  deliveryPayload,
  type Session,
  type Attempt,
  type ChainEvent,
  type Delivery,
} from "@/lib/api";
import { CodeBlock } from "./kit";
import {
  Panel,
  State,
  Paginated,
  Feedback,
  Status,
  useData,
  useMutation,
  statuses,
  short,
  date,
} from "./console-data";
function Inspector({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose(): void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      className="inspector"
      ref={ref}
      onCancel={onClose}
      aria-label={title}
    >
      <header className="row spread">
        <h2>{title}</h2>
        <button onClick={onClose} aria-label="Close details">
          <X size={16} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
function ProjectFilter({
  session,
  revision,
  project,
  onSelect,
}: {
  session: Session;
  revision: number;
  project: Project | null;
  onSelect(project: Project | null): void;
}) {
  return (
    <details className="scope-filter">
      <summary>{project?.name ?? "All projects"}</summary>
      <button onClick={() => onSelect(null)}>All projects</button>
      <ProjectPicker
        session={session}
        revision={revision}
        selected={project?.id}
        onSelect={onSelect}
      />
    </details>
  );
}
export function Events({
  session,
  revision,
}: {
  session: Session;
  revision: number;
}) {
  const [event, setEvent] = useState<ChainEvent | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const path = project
    ? "/events?projectId=" + encodeURIComponent(project.id)
    : "/events";
  return (
    <Panel
      title="Matched events"
      description="Only events matched to deliveries visible to your wallet."
    >
      <ProjectFilter
        session={session}
        revision={revision}
        project={project}
        onSelect={(p) => {
          setProject(p);
          setEvent(null);
        }}
      />
      <Paginated<ChainEvent>
        key={path}
        path={path}
        search={{
          label: "Find an event on this page",
          text: (e) =>
            [
              e.eventType,
              e.realmPath,
              e.txHash,
              JSON.stringify(e.attributes),
            ].join(" "),
        }}
        token={session.accessToken}
        revision={revision}
        empty="No matched events yet."
        render={(items) => (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event type</th>
                  <th>Realm</th>
                  <th>Block</th>
                  <th>Observed</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.eventType}</td>
                    <td className="mono">{item.realmPath}</td>
                    <td>{item.blockHeight}</td>
                    <td>{date(item.observedAt)}</td>
                    <td>
                      <button onClick={() => setEvent(item)}>Inspect</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      />
      {event && (
        <Inspector title={event.eventType} onClose={() => setEvent(null)}>
          <p className="mono">{event.txHash}</p>
          <CodeBlock
            code={JSON.stringify(event, null, 2)}
            title="Indexed event"
            lang="json"
          />
        </Inspector>
      )}
    </Panel>
  );
}

export function Deliveries({
  session,
  revision,
  refresh,
}: {
  session: Session;
  revision: number;
  refresh: () => void;
}) {
  const [status, setStatus] = useState("");
  const [project, setProject] = useState<Project | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const filters = new URLSearchParams();
  if (project) filters.set("projectId", project.id);
  if (status) filters.set("status", status);
  const path = filters.size ? "/deliveries?" + filters : "/deliveries";
  return (
    <>
      <Panel title="Delivery history">
        <ProjectFilter
          session={session}
          revision={revision}
          project={project}
          onSelect={(p) => {
            setProject(p);
            setSelected(null);
          }}
        />
        <label className="filter">
          Filter status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setSelected(null);
            }}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <Paginated<Delivery>
          key={path}
          path={path}
          token={session.accessToken}
          revision={revision}
          search={{
            label: "Find a delivery on this page",
            text: (d) => d.id + " " + d.event.id + " " + d.event.eventType,
          }}
          empty="No deliveries in this view."
          render={(items) => (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Delivery</th>
                    <th>Event</th>
                    <th>Status</th>
                    <th>Attempts</th>
                    <th>Created</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {items.map((d) => (
                    <tr key={d.id}>
                      <td className="mono">{short(d.id)}</td>
                      <td>{d.event.eventType}</td>
                      <td>
                        <Status value={d.status} />
                      </td>
                      <td>{d.attemptCount}</td>
                      <td>{date(d.createdAt)}</td>
                      <td>
                        <button onClick={() => setSelected(d.id)}>
                          Details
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
      {selected && (
        <Inspector title="Delivery details" onClose={() => setSelected(null)}>
          <DeliveryDetail
            key={selected}
            id={selected}
            session={session}
            revision={revision}
            refresh={refresh}
          />
        </Inspector>
      )}
    </>
  );
}
function DeliveryDetail({
  id,
  session,
  revision,
  refresh,
}: {
  id: string;
  session: Session;
  revision: number;
  refresh: () => void;
}) {
  const { data, error } = useData<Delivery & { attempts: Attempt[] }>(
    "/deliveries/" + encodeURIComponent(id),
    session.accessToken,
    revision,
  );
  const [replayKey, setReplayKey] = useState<string | null>(null);
  const action = useMutation(refresh);
  return (
    <>
      <State error={error} loading={!data && !error}>
        {data && (
          <>
            <p className="mono">{id}</p>
            <Status value={data.status} />
            <dl className="details">
              <dt>Monitor ID</dt>
              <dd className="mono">{data.endpoint.monitorId}</dd>
              {data.status === "RETRYING" && (
                <>
                  <dt>Next retry</dt>
                  <dd><time dateTime={data.nextAttemptAt}>{date(data.nextAttemptAt)}</time></dd>
                </>
              )}
            </dl>
            <CodeBlock
              title="Webhook payload"
              lang="json"
              code={JSON.stringify(deliveryPayload(data), null, 2)}
            />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Attempt</th>
                    <th>HTTP code</th>
                    <th>Error</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {data.attempts.map((a) => (
                    <tr key={a.id}>
                      <td>{a.number}</td>
                      <td>{a.responseCode ?? "N/A"}</td>
                      <td>{a.errorCode ?? "None"}</td>
                      <td>
                        {a.durationMs === null ? "N/A" : a.durationMs + " ms"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              disabled={
                action.busy || !["FAILED", "SUCCEEDED"].includes(data.status)
              }
              onClick={() => {
                if (
                  !window.confirm(
                    "Replay this delivery? The receiver may process the event again.",
                  )
                )
                  return;
                const key = replayKey ?? crypto.randomUUID();
                setReplayKey(key);
                action.run(async () => {
                  const r = await request<{ id: string }>(
                    "/deliveries/" + encodeURIComponent(id) + "/replay",
                    {
                      token: session.accessToken,
                      method: "POST",
                      idempotencyKey: key,
                    },
                  );
                  setReplayKey(null);
                  return "Replay queued: " + r.id;
                });
              }}
            >
              Replay delivery
            </button>
            <Feedback {...action} />
          </>
        )}
      </State>
    </>
  );
}

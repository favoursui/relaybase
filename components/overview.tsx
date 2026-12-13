"use client";
import { useState } from "react";
import Link from "next/link";
import {
  type Analytics,
  type Project,
  type Delivery,
  type ChainEvent,
  type Page,
} from "@/lib/api";
import { demoPath, validRealm } from "@/lib/config";
import { callRealm } from "@/lib/wallet";
import {
  Panel,
  State,
  Status,
  Feedback,
  useData,
  useMutation,
  submitted,
  statuses,
  date,
  type ViewProps,
} from "./console-data";
import { ProjectPicker } from "./project-tools";

export function Metrics({
  overview,
  ...view
}: ViewProps & { overview?: boolean }) {
  const [days, setDays] = useState("7");
  const [project, setProject] = useState<Project | null>(null);
  const query = new URLSearchParams({ days });
  if (project) query.set("projectId", project.id);
  const { data, error } = useData<Analytics>(
    "/analytics?" + query,
    view.session.accessToken,
    view.revision,
  );
  return (
    <>
      {!overview && (
        <details className="scope-filter">
          <summary>{project?.name ?? "All projects"}</summary>
          <button onClick={() => setProject(null)}>All projects</button>
          <ProjectPicker
            {...view}
            selected={project?.id}
            onSelect={setProject}
          />
        </details>
      )}
      <div className="row spread">
        <p className="muted">
          Matched events and webhook delivery across{" "}
          {project ? project.name : "your workspace"}.
        </p>
        <select
          aria-label="Analytics range"
          value={days}
          onChange={(e) => setDays(e.target.value)}
        >
          <option value="1">Last 24 hours</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>
      <State loading={!data && !error} error={error}>
        {data && (
          <>
            <div className="metrics">
              {[
                ["Projects", data.projects],
                ["Active monitors", data.activeMonitors],
                ["Matched events", data.matchedEvents],
                ["Deliveries", data.totalDeliveries],
                [
                  "Success rate",
                  data.successRate === null
                    ? "—"
                    : (data.successRate * 100).toFixed(1) + "%",
                ],
                ["Failed", data.deliveryStatuses.FAILED],
              ].map(([label, value]) => (
                <div className="metric" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <Panel title="Delivery status">
              <div className="distribution">
                {statuses.map((status) => {
                  const count =
                    data.deliveryStatuses[
                      status as keyof Analytics["deliveryStatuses"]
                    ];
                  return (
                    <div className="bar-row" key={status}>
                      <Status value={status} />
                      <div className="bar">
                        <span
                          style={{
                            width:
                              (100 * count) /
                                Math.max(1, data.totalDeliveries) +
                              "%",
                          }}
                        />
                      </div>
                      <strong>{count}</strong>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </>
        )}
      </State>
      {overview && (
        <>
          <ActivityLists {...view} />
          <Demo {...view} />
        </>
      )}
    </>
  );
}
function ActivityLists({ session, revision }: ViewProps) {
  const events = useData<Page<ChainEvent>>(
    "/events?limit=5",
    session.accessToken,
    revision,
  );
  const jobs = useData<Page<Delivery>>(
    "/deliveries?limit=5",
    session.accessToken,
    revision,
  );
  return (
    <div className="panel-grid">
      <Panel title="Matched events">
        <State
          loading={!events.data && !events.error}
          error={events.error}
          empty={
            events.data?.items.length === 0
              ? "No matched events yet."
              : undefined
          }
        >
          {events.data?.items.map((e) => (
            <div className="preview-row" key={e.id}>
              <div>
                <b>{e.eventType}</b>
                <small>{e.realmPath}</small>
              </div>
              <code>#{e.blockHeight}</code>
            </div>
          ))}
        </State>
        <Link className="doc-link" href="/app/events">
          View events ↗
        </Link>
      </Panel>
      <Panel title="Webhook deliveries">
        <State
          loading={!jobs.data && !jobs.error}
          error={jobs.error}
          empty={
            jobs.data?.items.length === 0 ? "No deliveries yet." : undefined
          }
        >
          {jobs.data?.items.map((d) => (
            <div className="preview-row" key={d.id}>
              <div>
                <b>{d.event.eventType}</b>
                <small>{date(d.createdAt)}</small>
              </div>
              <Status value={d.status} />
            </div>
          ))}
        </State>
        <Link className="doc-link" href="/app/deliveries">
          View delivery logs ↗
        </Link>
      </Panel>
    </div>
  );
}
function Demo({ session, refresh }: ViewProps) {
  const action = useMutation(refresh);
  return (
    <Panel
      title="Test the pipeline"
      description={
        validRealm(demoPath)
          ? "Emit a DemoEvent after configuring a matching monitor and endpoint."
          : "Configure the deployed demo realm to emit a test event."
      }
    >
      <button
        disabled={action.busy || !validRealm(demoPath)}
        onClick={() =>
          action.run(async () =>
            submitted(
              await callRealm(session, "EmitDemo", ["relaybase_" + Date.now()]),
            ),
          )
        }
      >
        Emit demo event
      </button>
      <Feedback {...action} />
    </Panel>
  );
}

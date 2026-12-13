"use client";
import { useEffect, useState, type ReactNode } from "react";
import { request, ApiError, type Page, type Session } from "@/lib/api";
export interface ViewProps {
  session: Session;
  revision: number;
  refresh(): void;
}
export const statuses = [
  "PENDING",
  "PROCESSING",
  "RETRYING",
  "SUCCEEDED",
  "FAILED",
  "CANCELED",
];
export const date = (value: string) => new Date(value).toLocaleString();
export const short = (value: string) =>
  value.length > 22 ? value.slice(0, 10) + "…" + value.slice(-8) : value;
const message = (error: unknown) =>
  error instanceof ApiError && error.status === 401
    ? "Session rejected. Sign out and reconnect your wallet."
    : error instanceof Error
      ? error.message
      : "Request failed.";

export function useData<T>(
  path: string | null,
  token: string,
  revision: number,
) {
  const key = JSON.stringify([path, token]);
  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: string;
  }>({ key: "" });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    request<T>(path, { token, signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({ key, error: message(error) });
      });
    return () => controller.abort();
  }, [path, token, key, revision]);
  return result.key === key
    ? result
    : { key, data: undefined, error: undefined };
}

export function Status({ value }: { value: string }) {
  return (
    <span className={"status status-" + value.toLowerCase()}>{value}</span>
  );
}
export function State({
  error,
  loading,
  empty,
  children,
}: {
  error?: string;
  loading: boolean;
  empty?: string;
  children: ReactNode;
}) {
  if (error)
    return (
      <div className="empty error" role="alert">
        {error}
      </div>
    );
  if (loading)
    return (
      <div className="empty" role="status">
        Loading…
      </div>
    );
  if (empty) return <div className="empty">{empty}</div>;
  return <>{children}</>;
}
export function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
    </section>
  );
}
export function Paginated<T extends { id: string }>({
  path,
  token,
  revision,
  render,
  empty,
  search,
}: {
  path: string;
  token: string;
  revision: number;
  render: (items: T[]) => ReactNode;
  empty: string;
  search?: { label: string; text: (item: T) => string };
}) {
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [filter, setFilter] = useState("");
  const cursor = cursors[cursors.length - 1];
  const query =
    path +
    (path.includes("?") ? "&" : "?") +
    new URLSearchParams({ limit: "25", ...(cursor ? { cursor } : {}) });
  const { data, error } = useData<Page<T>>(query, token, revision);
  const items = data?.items.filter(
    (item) =>
      !search ||
      search.text(item).toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <>
      {search && (
        <label className="filter">
          {search.label}
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search this page"
          />
        </label>
      )}
      <State
        error={error}
        loading={!data && !error}
        empty={
          items?.length === 0
            ? filter
              ? "No matches on this page."
              : empty
            : undefined
        }
      >
        {items && render(items)}
      </State>
      <div className="pagination">
        <button
          disabled={cursors.length === 1}
          onClick={() => setCursors((items) => items.slice(0, -1))}
        >
          Previous
        </button>
        <span>Page {cursors.length}</span>
        <button
          disabled={!data?.nextCursor}
          onClick={() => {
            if (data?.nextCursor)
              setCursors((items) => [...items, data.nextCursor]);
          }}
        >
          Next
        </button>
      </div>
    </>
  );
}

export function useMutation(refresh: () => void) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function run(task: () => Promise<string | void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const text = await task();
      setNotice(text || "Saved.");
      refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, notice, error, run };
}
export function Feedback({ notice, error }: { notice: string; error: string }) {
  return (
    <>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
export const submitted = (hash: string | null) =>
  "Transaction submitted" +
  (hash ? ": " + hash : "") +
  ". Refresh after the indexer confirms it.";

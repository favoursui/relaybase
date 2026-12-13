"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutGrid,
  FolderKanban,
  Radar,
  Activity,
  Webhook,
  ScrollText,
  ChartNoAxesColumn,
  KeyRound,
  BookOpen,
  Settings,
  Search,
  PanelLeft,
  RefreshCw,
  LogOut,
  X,
  Wallet,
} from "lucide-react";
import { Logo } from "./kit";
import { useWallet } from "./providers";
import { chainId } from "@/lib/config";
import { sections, type Section } from "@/lib/navigation";

const groups = [
  {
    name: "Workspace",
    items: [
      ["overview", LayoutGrid],
      ["projects", FolderKanban],
      ["monitors", Radar],
      ["events", Activity],
    ],
  },
  {
    name: "Infrastructure",
    items: [
      ["webhooks", Webhook],
      ["deliveries", ScrollText],
      ["analytics", ChartNoAxesColumn],
      ["api-keys", KeyRound],
    ],
  },
  {
    name: "Resources",
    items: [
      ["docs", BookOpen],
      ["settings", Settings],
    ],
  },
] as const;
const path = (id: string) =>
  id === "docs" ? "/docs" : id === "overview" ? "/app" : "/app/" + id;
const label = (id: Section | "docs") =>
  id === "docs" ? "Documentation" : sections[id];

export function ConnectScreen() {
  const { busy, error, connect } = useWallet();
  return (
    <main className="grid-bg grid min-h-screen place-items-center px-4">
      <section className="w-full max-w-sm rounded-md border bg-card p-6 shadow-sm">
        <Link
          href="/"
          className="mb-6 flex items-center gap-2 text-sm font-semibold"
        >
          <Logo />
          Relaybase
        </Link>
        <h1 className="text-xl font-semibold">Connect your wallet</h1>
        <p className="my-3 text-sm text-muted-foreground">
          Connect Adena on {chainId} and sign the Relaybase sign-in message.
        </p>
        <button
          className="action primary w-full"
          disabled={busy}
          onClick={connect}
        >
          <Wallet size={16} />
          {busy ? "Waiting for Adena…" : "Connect Adena"}
        </button>
        {error && (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <a
          className="mt-4 inline-block text-xs text-muted-foreground underline"
          href="https://adena.app/"
          target="_blank"
          rel="noreferrer"
        >
          Get Adena
        </a>
      </section>
    </main>
  );
}

export function AppShell({
  section,
  refresh,
  children,
}: {
  section: Section;
  refresh(): void;
  children: ReactNode;
}) {
  const { session, disconnect } = useWallet();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState("");
  const [refreshTurns, setRefreshTurns] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const matches = groups
    .flatMap((g) => g.items.map(([id]) => id))
    .filter((id) =>
      label(id).toLowerCase().includes(query.trim().toLowerCase()),
    );
  function openSearch() {
    setQuery("");
    dialog.current?.showModal();
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else openSearch();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  function go(id: Section | "docs") {
    dialog.current?.close();
    setMobile(false);
    router.push(path(id));
  }
  return (
    <div
      className={
        "console " +
        (collapsed ? "compact " : "") +
        (mobile ? "mobile-open" : "")
      }
    >
      {mobile && (
        <button
          className="drawer-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className="side">
        <Link className="brand" href="/">
          <Logo />
          <span>Relaybase</span>
        </Link>
        <nav aria-label="Workspace navigation">
          {groups.map((group) => (
            <div key={group.name} className="nav-group">
              <p>{group.name}</p>
              {group.items.map(([id, Icon]) => (
                <Link
                  key={id}
                  href={path(id)}
                  title={label(id)}
                  aria-label={label(id)}
                  aria-current={section === id ? "page" : undefined}
                  onClick={() => setMobile(false)}
                >
                  <Icon size={16} />
                  <span>{label(id)}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="network">
          <i />
          {session?.chainId}
        </div>
      </aside>
      <div className="console-main">
        <header className="topbar">
          <button
            aria-label="Toggle navigation"
            className="icon"
            onClick={() =>
              matchMedia("(max-width: 760px)").matches
                ? setMobile(!mobile)
                : setCollapsed(!collapsed)
            }
          >
            <PanelLeft size={16} />
          </button>
          <div className="crumb">
            Workspace <span>/</span> {sections[section]}
          </div>
          <button
            className="jump"
            onClick={openSearch}
            aria-label="Search navigation"
          >
            <Search size={14} />
            <span>Search or jump to…</span>
            <kbd>⌘ K</kbd>
          </button>
          <Link
            href="/app/settings"
            className="account"
            title={session?.address}
          >
            {session?.address.slice(0, 8)}…{session?.address.slice(-5)}
          </Link>
          <button
            className="icon"
            aria-label="Disconnect wallet"
            onClick={disconnect}
          >
            <LogOut size={15} />
          </button>
        </header>
        <main className="console-content">
          <div className="page-heading">
            <h1>{sections[section]}</h1>
            <button
              className="refresh-button"
              onClick={() => {
                setRefreshTurns((turns) => turns + 1);
                refresh();
              }}
            >
              <RefreshCw size={14} style={{ rotate: refreshTurns + "turn" }} /> Refresh
            </button>
          </div>
          {children}
        </main>
      </div>
      <dialog ref={dialog} className="palette" aria-label="Search workspace">
        <div className="row">
          <Search size={16} />
          <input
            aria-label="Find a page"
            placeholder="Find a page…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) go(matches[0]);
            }}
          />
          <button
            className="icon"
            aria-label="Close search"
            onClick={() => dialog.current?.close()}
          >
            <X size={14} />
          </button>
        </div>
        {matches.map((id) => (
          <button key={id} onClick={() => go(id)}>
            {label(id)}
          </button>
        ))}
        {!matches.length && <p>No matching pages.</p>}
      </dialog>
    </div>
  );
}

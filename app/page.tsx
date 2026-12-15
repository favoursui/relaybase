import Link from "next/link";
import { chainId } from "@/lib/config";
import {
  ArrowRight,
  Radar,
  ShieldCheck,
  RotateCcw,
  ScrollText,
  KeyRound,
  Gauge,
} from "lucide-react";

import { SiteNav } from "@/components/site-nav";
import { CodeBlock, Logo } from "@/components/kit";
import { PAYLOAD } from "@/lib/snippets";

function FlowVisual() {
  const left = [
    ["Transfer", "r/demo/foo20"],
    ["PostCreated", "r/demo/boards"],
    ["Vote", "r/gov/dao"],
  ];
  const right = [
    "api.acme.dev/hooks",
    "workers.svc/gno",
    "queue.example.org/ingest",
  ];
  return (
    <div className="relative overflow-hidden rounded-md border bg-card">
      <div className="flex h-8 items-center gap-1.5 border-b px-3">
        <span className="size-2 rounded-full bg-border" />
        <span className="size-2 rounded-full bg-border" />
        <span className="size-2 rounded-full bg-border" />
        <span className="ml-2 font-mono text-[11px] text-muted-foreground">
          relay · {chainId}
        </span>
      </div>
      <div className="grid grid-cols-[1fr_96px_1fr] items-center p-3 sm:grid-cols-[1fr_144px_1.2fr] sm:p-5">
        <ul className="min-w-0 space-y-3">
          {left.map(([t, r]) => (
            <li key={t} className="rounded-sm border bg-background px-3 py-2">
              <p className="font-mono text-[11px] text-primary">{t}</p>
              <p className="truncate font-mono text-[10px] text-muted-foreground">
                gno.land/{r}
              </p>
            </li>
          ))}
        </ul>
        <div className="relative grid h-[180px] place-items-center">
          <svg
            viewBox="0 0 180 180"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full"
            fill="none"
            aria-hidden
          >
            {[30, 90, 150].map((y) => (
              <path
                key={`l${y}`}
                d={`M0 ${y} C 50 ${y}, 50 90, 78 90`}
                className="stroke-border"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {[44, 90, 136].map((y) => (
              <path
                key={`r${y}`}
                d={`M102 90 C 130 90, 130 ${y}, 180 ${y}`}
                className="stroke-primary animate-flow"
                strokeDasharray="3 5"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          <div className="relative rounded-md ring-1 ring-primary/40">
            <Logo size={48} />
            <span className="sr-only">Relaybase</span>
          </div>
        </div>
        <ul className="min-w-0 space-y-3">
          {right.map((u) => (
            <li
              key={u}
              className="flex items-center gap-2 rounded-sm border bg-background px-3 py-2"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-success" />
              <span className="truncate font-mono text-[11px]">{u}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="grid grid-cols-3 divide-x border-t font-mono text-[11px] text-muted-foreground">
        <span className="px-3 py-2">index</span>
        <span className="px-3 py-2">match</span>
        <span className="px-3 py-2">sign · deliver · retry</span>
      </div>
    </div>
  );
}

const FEATURES = [
  [
    Radar,
    "Realm monitors",
    "Match events by realm path and type from finalized blocks only.",
  ],
  [
    ShieldCheck,
    "Signed payloads",
    "HMAC-SHA256 signatures with timestamps protect against tampering and replay.",
  ],
  [
    RotateCcw,
    "Automatic retries",
    "Up to five attempts with exponential backoff and manual replay.",
  ],
  [
    ScrollText,
    "Delivery logs",
    "Inspect attempt history, HTTP status codes and delivery latency.",
  ],
  [
    KeyRound,
    "Scoped API keys",
    "Project-level keys with expiry and instant revocation.",
  ],
  [
    Gauge,
    "Delivery analytics",
    "Volume, success rate and failures per project, from real data.",
  ],
] as const;

export default function Landing() {
  return (
    <div className="min-h-screen">
      <SiteNav />
      <section className="border-b grid-bg">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-20 lg:grid-cols-[1fr_1.1fr] lg:py-28">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-sm border bg-background px-2 py-1 font-mono text-[11px] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" />
              Built for Gno.land
            </p>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              On-chain events.
              <br />
              Delivered anywhere.
            </h1>
            <p className="mt-5 max-w-md text-base text-muted-foreground">
              Relaybase watches Gno.land realms, matches the events you care
              about and delivers them to your endpoints as signed, retried
              webhooks.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link className="action primary" href="/app">
                Launch app <ArrowRight />
              </Link>
              <Link className="action secondary" href="/docs">
                Read the docs
              </Link>
            </div>
          </div>
          <FlowVisual />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-2xl font-semibold tracking-tight">
          Infrastructure you don't have to run
        </h2>
        <p className="mt-2 max-w-lg text-sm text-muted-foreground">
          Skip the indexer, the queue and the retry logic. Point Relaybase at a
          realm and receive events over HTTPS.
        </p>
        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([I, t, d]) => (
            <div key={t} className="bg-background p-6">
              <I className="size-4 text-primary" />
              <h3 className="mt-4 text-sm font-medium">{t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y bg-subtle">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="text-2xl font-semibold tracking-tight">
            How it works
          </h2>
          <ol className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-4">
            {[
              [
                "Connect",
                "Sign in with Adena. A signed message proves ownership, no fee.",
              ],
              [
                "Register",
                "Create a project. It activates once confirmed on-chain and indexed.",
              ],
              ["Monitor", "Pick a realm and event type to match."],
              [
                "Receive",
                "Add an HTTPS endpoint and verify each signed request.",
              ],
            ].map(([t, d], i) => (
              <li key={t}>
                <span className="font-mono text-xs text-muted-foreground">
                  0{i + 1}
                </span>
                <h3 className="mt-2 text-sm font-medium">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-12 px-4 py-20 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            A payload you can work with
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Structured, typed and stable. Each delivery includes the transaction
            hash, block height, realm and every emitted attribute, signed with
            your endpoint's secret.
          </p>
          <ul className="mt-6 space-y-2 text-sm">
            {[
              "X-Relaybase-Signature: v1=HMAC-SHA256",
              "X-Relaybase-Timestamp: Unix seconds",
              "X-Relaybase-Delivery-Id: stable across retries",
            ].map((x) => (
              <li key={x} className="flex items-center gap-2 font-mono text-xs">
                <span className="size-1 rounded-full bg-primary" />
                {x}
              </li>
            ))}
          </ul>
        </div>
        <CodeBlock code={PAYLOAD} lang="json" title="POST /hooks/relaybase" />
      </section>

      <section className="border-t">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-20 md:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Native to Gno.land
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Designed around how Gno realms emit events, with wallet-based
              identity and on-chain project registration.
            </p>
          </div>
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-3">
            {[
              ["chain.Emit", "Matches events exactly as realms emit them"],
              ["Adena", "Wallet sign-in with message signatures"],
              ["Realm paths", "Monitor any gno.land/r/ package"],
            ].map(([k, v]) => (
              <div key={k} className="bg-background p-5">
                <dt className="font-mono text-xs text-primary">{k}</dt>
                <dd className="mt-2 text-sm text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t bg-foreground text-background">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Start relaying events
            </h2>
            <p className="mt-1 text-sm opacity-70">
              Connect a wallet and create your first monitor in minutes.
            </p>
          </div>
          <Link className="action secondary" href="/app">
            Launch app <ArrowRight />
          </Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-8 text-xs text-muted-foreground">
        <Logo size={24} />
        <span>© 2026 Relaybase</span>
        <Link href="/docs" className="ml-auto hover:text-foreground">
          Documentation
        </Link>
        <Link href="/app" className="hover:text-foreground">
          Dashboard
        </Link>
      </footer>
    </div>
  );
}

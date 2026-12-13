import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { CodeBlock, Mono } from "@/components/kit";
import { PAYLOAD, VERIFY_NODE } from "@/lib/snippets";

export const metadata = { title: "Documentation · Relaybase" };

const SECTIONS = [
  ["getting-started", "Getting started"],
  ["projects", "Creating projects"],
  ["monitors", "Configuring monitors"],
  ["endpoints", "Webhook endpoints"],
  ["payload", "Payload structure"],
  ["signatures", "Signature verification"],
  ["auth", "API authentication"],
  ["retries", "Retry policy"],
  ["replay", "Event replay"],
] as const;

function S({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-20 border-b py-10 first:pt-0 last:border-0"
    >
      <h2 className="mb-3 text-base font-semibold tracking-tight">{title}</h2>
      <div className="space-y-4 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground">
        {children}
      </div>
    </section>
  );
}

export default function Docs() {
  return (
    <div className="min-h-screen">
      <SiteNav />
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-10 md:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="hidden md:block">
          <nav className="sticky top-20 space-y-0.5 text-[13px]">
            <p className="mb-2 text-[11px] text-muted-foreground">Guides</p>
            {SECTIONS.map(([id, t]) => (
              <a
                key={id}
                href={`#${id}`}
                className="block rounded-sm px-2 py-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                {t}
              </a>
            ))}
          </nav>
        </aside>
        <article className="min-w-0 max-w-3xl">
          <h1 className="mb-2 text-2xl font-semibold tracking-tight">
            Relaybase documentation
          </h1>
          <p className="mb-10 text-sm text-muted-foreground">
            Relaybase indexes Gno.land blocks, matches events emitted by realms,
            and delivers them to your HTTPS endpoints as signed webhooks.
          </p>
          <S id="getting-started" title="Getting started">
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>
                <strong>Connect Adena</strong> and sign the authentication
                message. No transaction or fee is involved.
              </li>
              <li>
                <strong>Register a project</strong>. It's usable once its
                registration transaction is confirmed and indexed.
              </li>
              <li>
                <strong>Create a monitor</strong> for a realm path and event
                type.
              </li>
              <li>
                <strong>Add a webhook endpoint</strong> and store its signing
                secret.
              </li>
              <li>
                Emit an event from your realm, then inspect it in{" "}
                <Link
                  href="/app/events"
                  className="text-primary hover:underline"
                >
                  Events
                </Link>{" "}
                and track it in{" "}
                <Link
                  href="/app/deliveries"
                  className="text-primary hover:underline"
                >
                  Delivery Logs
                </Link>
                .
              </li>
            </ol>
          </S>
          <S id="projects" title="Creating projects">
            <p>
              A project owns monitors, endpoints and API keys. Registration
              moves through three states: <Mono>submitted</Mono> (broadcast, not
              in a block), <Mono>confirmed</Mono> (included in a block) and{" "}
              <Mono>indexed</Mono> (processed by Relaybase). Only indexed
              projects match events.
            </p>
          </S>
          <S id="monitors" title="Configuring monitors">
            <p>
              Monitors match on the realm path and the event type passed to{" "}
              <Mono>chain.Emit</Mono>. Events are matched only from finalized
              blocks.
            </p>
            <CodeBlock
              lang="go"
              title="realm.gno"
              code={`package demo

import "chain"

func EmitExample(cur realm, reference string) {
    chain.Emit("DemoEvent", "reference", reference)
}`}
            />
          </S>
          <S id="endpoints" title="Webhook endpoints">
            <p>
              Endpoints must use HTTPS and respond with a <Mono>2xx</Mono>{" "}
              status within 10 seconds. A signing secret is generated on
              creation and shown once. Only enabled endpoints receive new
              delivery jobs. Saving a replacement URL rotates the signing
              secret.
            </p>
          </S>
          <S id="payload" title="Payload structure">
            <p>
              Every delivery is a <Mono>POST</Mono> with a JSON body:
            </p>
            <CodeBlock code={PAYLOAD} lang="json" title="POST your-endpoint" />
          </S>
          <S id="signatures" title="Signature verification">
            <p>
              Each request includes <Mono>X-Relaybase-Timestamp</Mono> (Unix
              seconds) and <Mono>X-Relaybase-Signature</Mono> (<Mono>v1=</Mono>{" "}
              followed by a hex HMAC-SHA256 of{" "}
              <Mono>deliveryId.timestamp.raw_body</Mono>). Read
              X-Relaybase-Delivery-Id, decode the signing secret from base64url,
              and verify the raw request bytes before parsing JSON.
            </p>
            <CodeBlock code={VERIFY_NODE} lang="js" title="verify.mjs" />
          </S>
          <S id="auth" title="API authentication">
            <p>
              Server-to-server requests use project-scoped API keys in the
              X-API-Key header on the machine events and deliveries routes. Keys
              are shown once at creation; store them in your secret manager.
            </p>
            <CodeBlock
              lang="bash"
              title="shell"
              code={`curl "$API_ORIGIN/api/v1/machine/events" \\
  -H "X-API-Key: $PROJECT_API_KEY"`}
            />
          </S>
          <S id="retries" title="Retry policy">
            <p>
              Transport errors and HTTP 408, 425, 429 or 5xx responses qualify
              for up to four retries after 15, 30, 60 and 120 seconds. After the
              last attempt the delivery is marked <Mono>failed</Mono>. A
              delivery is never reported as <Mono>succeeded</Mono> until your
              endpoint returns a 2xx.
            </p>
          </S>
          <S id="replay" title="Event replay">
            <p>
              Replay a succeeded or failed delivery while its monitor and
              endpoint configuration are still active and unchanged. A replay
              has a new delivery ID. Reuse the same idempotency key when
              retrying a replay request.
            </p>
            <CodeBlock
              lang="bash"
              title="shell"
              code={`curl -X POST "$API_ORIGIN/api/v1/deliveries/$DELIVERY_ID/replay" \\
  -H "Idempotency-Key: $REQUEST_UUID" \\
  -H "Authorization: Bearer $WALLET_SESSION"`}
            />
          </S>
        </article>
      </div>
    </div>
  );
}

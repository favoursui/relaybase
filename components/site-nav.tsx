import Link from "next/link";
import { Logo } from "./kit";
export function SiteNav() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95">
      <nav className="mx-auto flex h-12 max-w-6xl items-center gap-6 px-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-semibold"
        >
          <Logo />
          Relaybase
        </Link>
        <Link
          href="/docs"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Documentation
        </Link>
        <Link href="/app" className="action primary ml-auto">
          Launch app
        </Link>
      </nav>
    </header>
  );
}

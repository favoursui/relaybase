"use client";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <Image
      src="/relaybase-icon.png"
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-md"
      loading="eager"
      unoptimized
    />
  );
}
export function CopyButton({ value }: { value: string }) {
  const [feedback, setFeedback] = useState("");
  return (
    <button
      type="button"
      className="copy-button"
      aria-label="Copy to clipboard"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setFeedback("Copied");
        } catch {
          setFeedback("Select and copy manually");
        }
      }}
    >
      {feedback === "Copied" ? <Check size={14} /> : <Copy size={14} />}
      <span role="status">{feedback}</span>
    </button>
  );
}
export function CodeBlock({
  code,
  title,
  lang,
}: {
  code: string;
  title: string;
  lang?: string;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-md border bg-subtle">
      <div className="flex items-center justify-between border-b px-3 py-1.5 font-mono text-xs text-muted-foreground">
        {title}
        <CopyButton key={code} value={code} />
      </div>
      <pre className="overflow-x-auto p-4 text-xs leading-relaxed">
        <code className={"language-" + lang}>{code}</code>
      </pre>
    </div>
  );
}
export function Mono({ children }: { children: ReactNode }) {
  return <code className="text-xs text-foreground">{children}</code>;
}

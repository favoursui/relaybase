"use client";
import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

export function Logo({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect
        x="1"
        y="1"
        width="22"
        height="22"
        rx="5"
        className="fill-foreground"
      />
      <path
        d="M7 7h6a3 3 0 0 1 0 6H7zM7 13v4M12 13l4 4"
        className="stroke-background"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="17" cy="7" r="1.6" className="fill-primary" />
    </svg>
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

export const sections = {
  overview: "Overview",
  projects: "Projects",
  monitors: "Monitors",
  events: "Events",
  webhooks: "Webhooks",
  deliveries: "Delivery logs",
  analytics: "Analytics",
  "api-keys": "API keys",
  settings: "Settings",
} as const;
export type Section = keyof typeof sections;
export function parseSection(
  parts: string[] = [],
): { section: Section; projectId?: string } | null {
  if (!parts.length) return { section: "overview" };
  if (
    parts.length === 2 &&
    parts[0] === "projects" &&
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(parts[1])
  )
    return { section: "projects", projectId: parts[1] };
  return parts.length === 1 && Object.hasOwn(sections, parts[0])
    ? { section: parts[0] as Section }
    : null;
}

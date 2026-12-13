import { notFound } from "next/navigation";
import { Workspace } from "@/components/workspace";
import { parseSection, sections } from "@/lib/navigation";
type Props = { params: Promise<{ section?: string[] }> };
export async function generateMetadata({ params }: Props) {
  const view = parseSection((await params).section);
  return {
    title: view ? sections[view.section] + " · Relaybase" : "Page not found",
    robots: { index: false },
  };
}
export default async function Dashboard({ params }: Props) {
  const view = parseSection((await params).section);
  if (!view) notFound();
  return <Workspace {...view} />;
}

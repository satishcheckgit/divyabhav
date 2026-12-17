import { notFound } from "next/navigation";
import TrackPage from "@/components/TrackPage";
import { TRACKS } from "@/lib/data";
import { pageMeta } from "@/lib/seo";

export function generateStaticParams() {
  return TRACKS.filter((t) => t.kind === "aarti").map((t) => ({ slug: t.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = TRACKS.find((x) => x.slug === slug && x.kind === "aarti");
  if (!t) return {};
  return pageMeta({
    title: `${t.title} आरती के बोल — सुनें व पढ़ें`,
    description: `${t.title} आरती के संपूर्ण बोल हिंदी में, अर्थ सहित। ${t.meaning}`,
    path: `/aarti/${t.slug}`,
    keywords: [`${t.title}`, "आरती के बोल", "aarti lyrics hindi", t.temple],
  });
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = TRACKS.find((x) => x.slug === slug && x.kind === "aarti");
  if (!t) notFound();
  return <TrackPage track={t} />;
}

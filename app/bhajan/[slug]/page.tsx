import { notFound } from "next/navigation";
import TrackPage from "@/components/TrackPage";
import { TRACKS } from "@/lib/data";
import { pageMeta } from "@/lib/seo";

export function generateStaticParams() {
  return TRACKS.filter((t) => t.kind === "bhajan").map((t) => ({ slug: t.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = TRACKS.find((x) => x.slug === slug && x.kind === "bhajan");
  if (!t) return {};
  return pageMeta({
    title: `${t.title} भजन के बोल — सुनें व पढ़ें`,
    description: `${t.title} भजन के संपूर्ण बोल हिंदी में, अर्थ सहित। ${t.meaning}`,
    path: `/bhajan/${t.slug}`,
    keywords: [`${t.title}`, "भजन के बोल", "bhajan lyrics hindi", t.temple],
  });
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = TRACKS.find((x) => x.slug === slug && x.kind === "bhajan");
  if (!t) notFound();
  return <TrackPage track={t} />;
}

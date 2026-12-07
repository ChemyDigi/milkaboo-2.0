import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FLAVOURS, getFlavourBySlug } from "@/lib/flavours";
import FlavourDetail from "@/components/FlavourDetail";
import Footer from "@/components/Footer";

export function generateStaticParams() {
  return FLAVOURS.map((flavour) => ({
    slug: flavour.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const flavour = getFlavourBySlug(slug);
  if (!flavour) {
    return { title: "Flavour Not Found | Milka Boo" };
  }
  return {
    title: `${flavour.name} | Milka Boo`,
    description: flavour.story,
  };
}

export default async function FlavourPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const flavour = getFlavourBySlug(slug);

  if (!flavour) {
    notFound();
  }

  return (
    <main className="min-h-screen flex flex-col bg-[#FAF4EC]">
      <FlavourDetail flavour={flavour} />
      <Footer />
    </main>
  );
}

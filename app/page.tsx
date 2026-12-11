import Hero from "@/components/Hero";
import CloudTransition from "@/components/CloudTransition";
import VideoJourney from "@/components/VideoJourney";
import PageTransition from "@/components/PageTransition";

export default function Home() {
  return (
    <PageTransition>
      <main>
        <Hero />
        <CloudTransition />
        <VideoJourney />
      </main>
    </PageTransition>
  );
}

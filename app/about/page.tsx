import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";
import AboutPageClient from "@/components/about/AboutPageClient";
import AboutHero from "@/components/about/AboutHero";
import StorybookSection from "@/components/about/storybook/StorybookSection";
import AboutPhilosophy from "@/components/about/AboutPhilosophy";
import AboutFaq from "@/components/about/AboutFaq";
import Footer from "@/components/Footer";
import "./about.css";
import "./storybook.css";

export const metadata: Metadata = {
  title: "About | Milka Boo",
  description:
    "A peek into the magical world of Milkaboo — crafted with fresh milk, playful imagination, and joy in every sip.",
};

export default function AboutPage() {
  return (
    <PageTransition>
      <main>
        <AboutPageClient>
          <AboutHero />
          <StorybookSection />
          <AboutPhilosophy />
          <AboutFaq />
          <div className="about-footer-wrap">
            <Footer />
          </div>
        </AboutPageClient>
      </main>
    </PageTransition>
  );
}

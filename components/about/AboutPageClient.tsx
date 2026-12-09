"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/** Client wrapper that runs lightweight GSAP entrance animations scoped to .about-page. */
export default function AboutPageClient({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const audio = new Audio("/audio/about-chime.wav");
    audio.volume = 0.65;

    let played = false;
    const tryPlay = () => {
      if (played) return;
      audio
        .play()
        .then(() => {
          played = true;
          window.removeEventListener("pointerdown", tryPlay);
          window.removeEventListener("keydown", tryPlay);
        })
        .catch(() => {
          // Browser blocked autoplay; will retry on first user interaction
        });
    };

    tryPlay();
    window.addEventListener("pointerdown", tryPlay, { once: true });
    window.addEventListener("keydown", tryPlay, { once: true });

    return () => {
      window.removeEventListener("pointerdown", tryPlay);
      window.removeEventListener("keydown", tryPlay);
      audio.pause();
    };
  }, []);

  useGSAP(
    () => {
      const container = root.current;
      if (!container) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion) return;

      const reveals = gsap.utils.toArray<HTMLElement>(".about-reveal", container);
      reveals.forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.75,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });

      const cards = gsap.utils.toArray<HTMLElement>(".about-reveal-card", container);
      if (cards.length > 0) {
        gsap.from(cards, {
          y: 30,
          opacity: 0,
          duration: 0.7,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: cards[0],
            start: "top 85%",
            once: true,
          },
        });
      }
    },
    { scope: root },
  );

  return (
    <div ref={root} className="about-page">
      {children}
    </div>
  );
}

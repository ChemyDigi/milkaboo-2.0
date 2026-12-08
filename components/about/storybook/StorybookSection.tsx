"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { STORYBOOK_SPREADS } from "./storybookData";
import Storybook from "./Storybook";

/** Section 03: Interactive 3D Magical Milkaboo Storybook replacing the static Story section. */
export default function StorybookSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [currentSpread, setCurrentSpread] = useState(0);
  const totalSpreads = STORYBOOK_SPREADS.length;

  // Smoothly open the closed hardcover book when the section scrolls into view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsOpen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.32 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleOpenBook = useCallback(() => setIsOpen(true), []);

  const handleNext = useCallback(() => {
    if (!isOpen) {
      setIsOpen(true);
      return;
    }
    setCurrentSpread((prev) => Math.min(prev + 1, totalSpreads - 1));
  }, [isOpen, totalSpreads]);

  const handlePrev = useCallback(() => {
    if (!isOpen) return;
    setCurrentSpread((prev) => Math.max(prev - 1, 0));
  }, [isOpen]);

  // Keyboard navigation (Left / Right arrows when focused inside or near section)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.75 && rect.bottom > window.innerHeight * 0.25;
      if (!inView) return;

      if (e.key === "ArrowRight") {
        handleNext();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNext, handlePrev]);

  return (
    <section
      id="storybook"
      ref={sectionRef}
      className="about-storybook"
      aria-labelledby="about-storybook-heading"
    >
      {/* Dreamy 3D pastel cloud & sky background */}
      <div className="sb-atmosphere" aria-hidden="true">
        <Image
          src="/images/about/storybook-bg.jpg"
          alt=""
          fill
          unoptimized
          className="sb-bg-img"
          sizes="100vw"
        />
      </div>

      <div className="about-container sb-container">
        <div className="sb-topbar">
          <div className="sb-heading-group">
            <h2 id="about-storybook-heading" className="about-heading sb-heading">
              From a Dream to <span className="about-text-gradient">Milkaboo</span>
            </h2>
            <p className="sb-hint">
              Click or drag the pages to turn through our magical story
            </p>
          </div>
        </div>

        <Storybook
          isOpen={isOpen}
          currentSpread={currentSpread}
          onOpenBook={handleOpenBook}
          onGoNext={handleNext}
          onGoPrev={handlePrev}
        />
      </div>
    </section>
  );
}

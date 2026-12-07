"use client";

import React, { useEffect, useRef, useState, ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { FLAVOURS, type Flavour } from "@/lib/flavours";
import { useLenis } from "@/components/SmoothScroll";

interface Props {
  flavour: Flavour;
}

export default function FlavourDetail({ flavour }: Props) {
  const router = useRouter();
  const lenis = useLenis();
  const rootRef = useRef<HTMLDivElement>(null);
  const heroPinRef = useRef<HTMLElement>(null);
  const titleWrapRef = useRef<HTMLDivElement>(null);
  const cupStageRef = useRef<HTMLDivElement>(null);
  const cupMotionRef = useRef<HTMLDivElement>(null);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);

  const selectedSize = flavour.sizes[selectedSizeIdx];
  const otherFlavours = FLAVOURS.filter((item) => item.slug !== flavour.slug);

  useEffect(() => {
    lenis?.start();
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
    router.prefetch("/menu");
  }, [lenis, flavour.slug, router]);

  useGSAP(
    () => {
      const root = rootRef.current;
      const heroPin = heroPinRef.current;
      const titleWrap = titleWrapRef.current;
      const cupStage = cupStageRef.current;
      const cupMotion = cupMotionRef.current;
      if (!root || !heroPin || !titleWrap || !cupStage || !cupMotion) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Ensure scroll starts at 0 BEFORE ScrollTrigger measures so Image 1 is never clipped
      if (lenis) {
        lenis.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo(0, 0);
      }

      if (reduce) {
        gsap.set([".detail-title-line", ".detail-flank-left", ".detail-flank-right"], {
          autoAlpha: 1,
          y: 0,
          x: 0,
        });
        gsap.set(cupMotion, { yPercent: 0, scale: 0.92, rotate: 12 });
        return;
      }

      // -----------------------------------------------------------------------
      // 1. INITIAL STATE = IMAGE 1 (Agrumea landing frame)
      //    - Huge 2-line title cleanly visible in upper-center
      //    - Giant upright Milka Boo cup rising from bottom-center right beneath title
      // -----------------------------------------------------------------------
      gsap.set(cupMotion, {
        yPercent: 18,
        scale: 1.32,
        rotate: -7, // counteracts cup PNG's slight natural right lean -> stands dead-straight upright!
        transformOrigin: "50% 50%",
        force3D: true,
      });

      // Animate the title & flanking labels cleanly while the shared cup lands
      const introTl = gsap.timeline({ defaults: { ease: "power3.out", force3D: true } });
      introTl
        .fromTo(
          ".detail-title-line",
          { y: 24, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.65, stagger: 0.08 },
          0.1,
        )
        .fromTo(
          ".detail-flank-left",
          { x: 20, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, duration: 0.6 },
          0.18,
        )
        .fromTo(
          ".detail-flank-right",
          { x: -20, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, duration: 0.6 },
          0.18,
        );

      // -----------------------------------------------------------------------
      // 2. PINNED SCROLL CHOREOGRAPHY: IMAGE 1  --->  IMAGE 2
      // -----------------------------------------------------------------------
      const scrollTl = gsap.timeline({
        defaults: { ease: "none", force3D: true },
      });

      scrollTl
        .to(
          cupMotion,
          {
            yPercent: 0,
            scale: 0.95,
            rotate: 14, // tilted clockwise across the 2-line title, matching Agrumea Image 2
            duration: 1,
          },
          0,
        )
        .to(
          titleWrap,
          {
            y: "15svh",
            duration: 1,
          },
          0,
        );

      ScrollTrigger.create({
        animation: scrollTl,
        trigger: heroPin,
        start: "top top",
        end: "+=115%",
        pin: true,
        // Lenis already smooths scroll globally — scrub: true eliminates double-smoothing lag!
        scrub: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      });
      ScrollTrigger.refresh();
    },
    { scope: rootRef, dependencies: [flavour.slug] },
  );

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen bg-[#FAF4EC] text-[#4E2F2A] overflow-x-clip"
    >
      {/* Top flavour accent hairline */}
      <div
        className="fixed top-0 left-0 right-0 h-[4px] z-50"
        style={{ backgroundColor: flavour.domeColor }}
      />

      {/* Top-Right Agrumea-Style MENU Pill + Accent Circle */}
      <div className="fixed top-5 sm:top-7 right-5 sm:right-9 z-50">
        <Link
          href="/menu"
          className="group inline-flex items-center gap-2 focus:outline-none"
          aria-label="Back to Menu Showcase"
        >
          <span className="inline-flex items-center justify-center rounded-full border border-[#3B2622]/75 bg-[#FAF4EC]/90 backdrop-blur-sm px-5 sm:px-6 h-10 sm:h-11 text-[11px] sm:text-xs font-semibold tracking-[0.2em] uppercase text-[#2B1D1B] transition-all duration-300 group-hover:bg-[#2B1D1B] group-hover:text-[#FAF4EC]">
            MENU
          </span>
          <span
            className="inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full text-[#FAF4EC] shadow-sm transition-transform duration-300 group-hover:scale-105 group-hover:rotate-45"
            style={{ backgroundColor: flavour.accentColor }}
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
              <path d="M8 1L10.2 5.8L15 8L10.2 10.2L8 15L5.8 10.2L1 8L5.8 5.8L8 1Z" />
            </svg>
          </span>
        </Link>
      </div>

      {/* =====================================================================
          PINNED 100SVH HERO STAGE — IMAGE 1 (LANDING) ---> IMAGE 2 (ON SCROLL)
          ===================================================================== */}
      <section
        ref={heroPinRef}
        className="relative w-full h-[100svh] overflow-hidden flex items-center justify-center bg-[#FAF4EC]"
      >
        {/* Giant 2-Line Centered Title (starts cleanly below header -> glides to center behind tilted cup) */}
        <div
          ref={titleWrapRef}
          className="pointer-events-none absolute inset-x-0 top-[10svh] sm:top-[11svh] z-10 flex justify-center px-4 text-center"
        >
          <h1
            style={{
              fontFamily: "var(--font-bherisi), sans-serif",
              color: flavour.drinkColor,
            }}
            className="font-bherisi font-normal uppercase leading-[0.92] tracking-[0.02em] text-[clamp(3.4rem,9.5vw,9.2rem)] select-none"
          >
            <span className="detail-title-line block">{flavour.heroLine1}</span>
            <span className="detail-title-line block">{flavour.heroLine2}</span>
          </h1>
        </div>

        {/* Left Flanking Category Label (anchored cleanly like "Savoury") */}
        <div className="detail-flank-left pointer-events-none hidden md:block absolute left-10 lg:left-16 bottom-[18svh] z-20 text-left">
          <p className="text-base lg:text-lg font-normal text-[#5A3934] tracking-[0.01em]">
            {flavour.category}
          </p>
        </div>

        {/* Right Flanking Origin Label (anchored cleanly like "Made in Sicily - Italy") */}
        <div className="detail-flank-right pointer-events-none hidden md:block absolute right-10 lg:right-16 bottom-[17svh] z-20 text-right">
          <p className="text-base lg:text-lg font-normal text-[#5A3934] leading-snug tracking-[0.01em]">
            <span className="block">{flavour.originPlace[0]}</span>
            <span className="block">{flavour.originPlace[1]}</span>
          </p>
        </div>

        {/* Centered Cup Container with Shared-Element ViewTransition (z-30 sits IN FRONT of 2-line title!) */}
        <div
          ref={cupStageRef}
          className="relative z-30 flex items-center justify-center pointer-events-none"
        >
          <ViewTransition name={`flavour-cup-${flavour.slug}`} share="cup-morph" default="none">
            <div
              ref={cupMotionRef}
              style={{
                transform: "translate3d(0, 18%, 0) rotate(-7deg) scale(1.32)",
                transformOrigin: "50% 50%",
                backfaceVisibility: "hidden",
              }}
              className="relative h-[86svh] sm:h-[94svh] max-h-[960px] aspect-[4/5.2] will-change-transform"
            >
              <Image
                src={flavour.cupImage}
                alt={`${flavour.name} Milka Boo`}
                fill
                priority
                sizes="(max-width: 640px) 460px, (max-width: 1024px) 680px, 820px"
                draggable={false}
                className="object-contain"
              />
            </div>
          </ViewTransition>
        </div>
      </section>

      {/* =====================================================================
          CENTERED STORY, INGREDIENTS & ALLERGENS (EXACT AGRUMEA EDITORIAL BLOCK)
          ===================================================================== */}
      <section className="max-w-3xl mx-auto px-6 sm:px-10 pt-10 sm:pt-14 pb-12 sm:pb-16 text-center">
        {/* Mobile Flanking Meta Row */}
        <div className="flex md:hidden items-center justify-between w-full max-w-sm mx-auto mb-8 text-xs text-[#6B4A44] tracking-wide">
          <span>{flavour.category}</span>
          <span>
            {flavour.originPlace[0]} · {flavour.originPlace[1]}
          </span>
        </div>

        {/* Centered Diamond Divider */}
        <div className="flex justify-center mb-8 sm:mb-10" aria-hidden="true">
          <span
            className="inline-block w-2.5 h-2.5 rotate-45"
            style={{ backgroundColor: flavour.domeColor }}
          />
        </div>

        {/* Poetic Intro + Running Ingredients Paragraph with Bold Allergens */}
        <div className="text-[17px] sm:text-xl md:text-[22px] leading-[1.65] font-normal text-[#4E2F2A] space-y-1">
          <p>{flavour.story}</p>
          <p>
            {flavour.ingredientsParts.map((part, idx) =>
              part.bold ? (
                <strong key={idx} className="font-bold text-[#3A1E1A]">
                  {part.text}
                </strong>
              ) : (
                <React.Fragment key={idx}>{part.text}</React.Fragment>
              ),
            )}
          </p>
        </div>

        {/* Smaller Centered Allergen Micro-Copy */}
        <div className="mt-8 space-y-1 text-xs sm:text-[13px] leading-relaxed text-[#6E4F49]">
          <p>{flavour.allergenMain}</p>
          <p>{flavour.allergenTraces}</p>
        </div>

        {/* Second Centered Diamond Divider */}
        <div className="flex justify-center mt-10 sm:mt-12" aria-hidden="true">
          <span
            className="inline-block w-2.5 h-2.5 rotate-45"
            style={{ backgroundColor: flavour.domeColor }}
          />
        </div>
      </section>

      {/* =====================================================================
          3-COLUMN HAIRLINE SPEC GRID (SERVING NOTES | AVAILABLE SIZES | FRESHNESS)
          ===================================================================== */}
      <section className="max-w-5xl mx-auto px-6 sm:px-10 pb-20 sm:pb-24">
        <div className="border-t border-[#4E2F2A]/18 pt-8 grid grid-cols-1 md:grid-cols-12 gap-y-10 md:gap-y-0 md:divide-x md:divide-[#4E2F2A]/14">
          {/* Column 1: Serving Notes (echoing "CONSIGLI UTILI") */}
          <div className="md:col-span-6 md:pr-10">
            <h2
              className="text-[11px] font-bold uppercase tracking-[0.2em] mb-3.5"
              style={{ color: flavour.accentColor }}
            >
              Serving Notes
            </h2>
            <p className="text-sm sm:text-[15px] leading-[1.7] text-[#4E2F2A]">
              {flavour.servingParagraph}
            </p>
          </div>

          {/* Column 2: Available Sizes with Circular Badges (echoing "PESI DISPONIBILI") */}
          <div className="md:col-span-3 md:px-8">
            <h2
              className="text-[11px] font-bold uppercase tracking-[0.2em] mb-4"
              style={{ color: flavour.accentColor }}
            >
              Available Sizes
            </h2>
            <div className="flex items-center gap-3 flex-wrap">
              {flavour.sizes.map((size, idx) => {
                const active = idx === selectedSizeIdx;
                return (
                  <button
                    key={size.label}
                    type="button"
                    onClick={() => setSelectedSizeIdx(idx)}
                    aria-pressed={active}
                    className={`w-13 h-13 rounded-full border text-[12px] font-semibold transition-all duration-300 cursor-pointer flex items-center justify-center ${active
                      ? "text-[#FAF4EC] shadow-sm scale-105"
                      : "border-[#4E2F2A]/22 text-[#4E2F2A] hover:border-[#4E2F2A]/55"
                      }`}
                    style={
                      active
                        ? { backgroundColor: flavour.domeColor, borderColor: flavour.domeColor }
                        : undefined
                    }
                  >
                    {size.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-[#6E4F49]">
              <strong className="font-bold text-[#3A1E1A]">{selectedSize.price}</strong> ·{" "}
              {selectedSize.note}
            </p>
          </div>

          {/* Column 3: Freshness (echoing "CONSERVAZIONE") */}
          <div className="md:col-span-3 md:pl-8">
            <h2
              className="text-[11px] font-bold uppercase tracking-[0.2em] mb-3.5"
              style={{ color: flavour.accentColor }}
            >
              Freshness
            </h2>
            <p className="text-sm sm:text-[15px] leading-[1.65] text-[#4E2F2A]">
              {flavour.freshnessNote}
            </p>
          </div>
        </div>
      </section>

      {/* =====================================================================
          OTHER FLAVOURS MINIMAL EXPLORATION STRIP
          ===================================================================== */}
      <section className="border-t border-[#4E2F2A]/12 bg-[#F4ECE0]/60 py-16 sm:py-20 px-6 sm:px-10">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#7A5D55]">
                Explore More Flavours
              </p>
              <h2
                style={{ fontFamily: "var(--font-bherisi), sans-serif" }}
                className="font-bherisi text-3xl sm:text-4xl font-normal text-[#2B1D1B] mt-1"
              >
                Other Milka Boo Cups
              </h2>
            </div>
            <Link
              href="/menu"
              className="text-xs font-semibold uppercase tracking-[0.18em] underline underline-offset-4 text-[#4E2F2A] hover:opacity-70 transition-opacity"
            >
              ← Return to Showcase
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {otherFlavours.map((other) => (
              <Link
                key={other.slug}
                href={`/menu/${other.slug}`}
                className="group rounded-[28px] bg-[#FAF4EC] border border-[#4E2F2A]/10 p-5 flex flex-col items-center text-center transition-all duration-400 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(43,29,27,0.08)]"
              >
                <div className="relative w-36 h-48 my-2 -rotate-3 group-hover:rotate-0 group-hover:scale-105 transition-transform duration-400">
                  <Image
                    src={other.cupImage}
                    alt={`${other.name} Milka Boo`}
                    fill
                    sizes="160px"
                    className="object-contain drop-shadow-[0_16px_22px_rgba(24,10,18,0.22)]"
                  />
                </div>
                <h3
                  style={{
                    fontFamily: "var(--font-bherisi), sans-serif",
                    color: other.drinkColor,
                  }}
                  className="font-bherisi text-2xl font-normal mt-2"
                >
                  {other.name}
                </h3>
                <p className="text-xs text-[#6E4F49] mt-0.5">{other.category}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

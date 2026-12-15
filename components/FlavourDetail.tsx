"use client";

import React, { useEffect, useRef, useState, ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { type Flavour } from "@/lib/flavours";
import { useLenis } from "@/components/SmoothScroll";
import Footer from "@/components/Footer";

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
  const storySectionRef = useRef<HTMLElement>(null);
  const [selectedSize, setSelectedSize] = useState<"300ml" | "400ml">("300ml");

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
        gsap.set(".detail-title-line", {
          autoAlpha: 1,
          y: 0,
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

      // Animate the title cleanly while the shared cup lands
      const introTl = gsap.timeline({ defaults: { ease: "power3.out", force3D: true } });
      introTl.fromTo(
        ".detail-title-line",
        { y: 24, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.65, stagger: 0.08 },
        0.1,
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

      // Word-by-word scroll highlight for the story & ingredients section
      if (storySectionRef.current) {
        gsap.fromTo(
          ".story-word",
          { opacity: 0.22 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.04,
            scrollTrigger: {
              trigger: storySectionRef.current,
              start: "top 82%",
              end: "bottom 55%",
              scrub: true,
            },
          },
        );
      }

      ScrollTrigger.refresh();
    },
    { scope: rootRef, dependencies: [flavour.slug] },
  );

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen bg-[#eae0f8] text-[#3B2129] overflow-x-clip"
    >
      {/* Full-Page Vertical Illustrated Meadow Background */}
      <Image
        src={flavour.detailBgImage}
        alt=""
        fill
        priority
        unoptimized
        sizes="100vw"
        aria-hidden="true"
        draggable={false}
        className="object-cover object-bottom pointer-events-none select-none z-0"
      />

      {/* Top flavour accent hairline */}
      <div
        className="fixed top-0 left-0 right-0 h-[4px] z-50"
        style={{ backgroundColor: flavour.domeColor }}
      />

      {/* Left-Side Storybook Flavour-Matched Back Button */}
      <div className="fixed left-4 sm:left-8 top-1/2 -translate-y-1/2 z-50">
        <Link
          href="/menu"
          aria-label="Back to Menu"
          style={{
            backgroundColor: `${flavour.softBg}E8`,
            borderColor: `${flavour.drinkColor}55`,
            boxShadow: `0 10px 26px ${flavour.domeColor}24, inset 0 1px 0 rgba(255,255,255,0.85)`,
          }}
          className="group inline-flex items-center gap-2.5 rounded-full border-2 p-1.5 pr-4 sm:pr-5 backdrop-blur-md no-underline transition-all duration-300 hover:-translate-x-1 hover:scale-[1.03] active:scale-95"
        >
          <span
            style={{
              backgroundColor: flavour.drinkColor,
              boxShadow: `0 4px 12px ${flavour.drinkColor}55`,
            }}
            className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-white transition-transform duration-300 group-hover:-translate-x-0.5"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M14.5 10H5.5M5.5 10L9.8 5.7M5.5 10L9.8 14.3"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span
            style={{
              fontFamily: "var(--font-bherisi), sans-serif",
              color: flavour.domeColor,
            }}
            className="font-bherisi text-base sm:text-lg font-normal tracking-wide leading-none pt-0.5"
          >
            Back
          </span>
        </Link>
      </div>

      {/* =====================================================================
          PINNED 100SVH HERO STAGE — IMAGE 1 (LANDING) ---> IMAGE 2 (ON SCROLL)
          ===================================================================== */}
      <section
        ref={heroPinRef}
        className="relative z-10 w-full h-[100svh] overflow-hidden flex items-center justify-center bg-transparent"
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
                alt={flavour.name}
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
      <section
        ref={storySectionRef}
        className="relative z-10 max-w-4xl mx-auto px-6 sm:px-10 pt-10 sm:pt-14 pb-12 sm:pb-16 text-center"
      >
        {/* Centered Diamond Divider */}
        <div className="flex justify-center mb-8 sm:mb-10" aria-hidden="true">
          <span
            className="inline-block w-2.5 h-2.5 rotate-45"
            style={{ backgroundColor: flavour.domeColor }}
          />
        </div>

        {/* Whimsical Fantasy Description with Word-by-Word Scroll Highlight */}
        <div className="text-[20px] sm:text-[24px] md:text-[28px] leading-[1.6] font-normal text-[#4E2F2A] space-y-3">
          <p>
            {flavour.story.split(" ").map((word, wIdx) => (
              <React.Fragment key={wIdx}>
                {wIdx > 0 && " "}
                <span className="story-word inline-block">{word}</span>
              </React.Fragment>
            ))}
          </p>
          <p>
            {flavour.secondaryStory.split(" ").map((word, wIdx) => (
              <React.Fragment key={wIdx}>
                {wIdx > 0 && " "}
                <span className="story-word inline-block">{word}</span>
              </React.Fragment>
            ))}
          </p>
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
          OPEN EDITORIAL BOBA CUP SIZE SHOWCASE (300ml & 400ml — NO BOX, NO PRICES)
          ===================================================================== */}
      <section className="relative z-10 w-full px-6 sm:px-10 pb-6 sm:pb-10 flex flex-col items-center text-center">
        {/* Hairline flanked section label */}
        <div className="flex items-center justify-center gap-4 mb-10">
          <span
            className="block w-10 sm:w-16 h-px opacity-30"
            style={{ backgroundColor: flavour.domeColor }}
          />
          <h2
            className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.28em]"
            style={{ color: flavour.accentColor }}
          >
            Available Sizes
          </h2>
          <span
            className="block w-10 sm:w-16 h-px opacity-30"
            style={{ backgroundColor: flavour.domeColor }}
          />
        </div>

        {/* Proportional side-by-side boba cups resting on a shared baseline */}
        <div className="flex items-end justify-center gap-12 sm:gap-20">
          {(
            [
              { value: "300ml", label: "Mini Boo", svgH: "h-16 sm:h-20", scaleCup: "w-12 sm:w-14" },
              { value: "400ml", label: "Classic Boo", svgH: "h-22 sm:h-27", scaleCup: "w-15 sm:w-18" },
            ] as const
          ).map((size) => {
            const active = selectedSize === size.value;
            return (
              <button
                key={size.value}
                type="button"
                onClick={() => setSelectedSize(size.value)}
                aria-pressed={active}
                className="group flex flex-col items-center cursor-pointer focus:outline-none"
              >
                {/* Proportional Boba Cup Line-Art Illustration */}
                <div
                  className={`relative ${size.scaleCup} ${size.svgH} flex items-end justify-center transition-transform duration-400 ease-out ${active ? "-translate-y-1.5 scale-105" : "opacity-75 group-hover:opacity-100 group-hover:-translate-y-1"
                    }`}
                >
                  <svg
                    viewBox="0 0 80 120"
                    fill="none"
                    className="w-full h-full overflow-visible"
                    aria-hidden="true"
                  >
                    {/* Angled wide boba straw */}
                    <path
                      d="M46 6 L53 2 L43 44 L36 44 Z"
                      fill={active ? flavour.domeColor : "transparent"}
                      stroke={flavour.domeColor}
                      strokeWidth="2.6"
                      strokeLinejoin="round"
                    />
                    {/* Drink liquid fill inside cup */}
                    <path
                      d="M17 47 H63 L57 109 C56.6 112.5 53.8 115 50.2 115 H29.8 C26.2 115 23.4 112.5 23 109 L17 47 Z"
                      fill={flavour.drinkColor}
                      fillOpacity={active ? 0.88 : 0.28}
                      className="transition-all duration-400"
                    />
                    {/* Dome lid */}
                    <path
                      d="M16 36 C16 23 64 23 64 36"
                      stroke={flavour.domeColor}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    {/* Rim lip */}
                    <rect
                      x="11"
                      y="36"
                      width="58"
                      height="7"
                      rx="3.5"
                      fill={active ? flavour.domeColor : "rgba(255,255,255,0.5)"}
                      stroke={flavour.domeColor}
                      strokeWidth="2.6"
                    />
                    {/* Tapered cup body */}
                    <path
                      d="M15 43 L22 109 C22.5 113 25.8 116 29.8 116 H50.2 C54.2 116 57.5 113 58 109 L65 43"
                      stroke={flavour.domeColor}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Cute boba pearls at the bottom */}
                    <circle cx="30" cy="107" r="4" fill={flavour.domeColor} />
                    <circle cx="40" cy="109" r="4.2" fill={flavour.domeColor} />
                    <circle cx="50" cy="107" r="4" fill={flavour.domeColor} />
                    <circle cx="35" cy="99" r="3.6" fill={flavour.domeColor} opacity="0.85" />
                    <circle cx="46" cy="99" r="3.6" fill={flavour.domeColor} opacity="0.85" />
                  </svg>
                </div>

                {/* Pedestal dot + hairline */}
                <span
                  className={`mt-3 h-[2.5px] rounded-full transition-all duration-300 ${active ? "w-14 opacity-100" : "w-7 opacity-30 group-hover:w-10 group-hover:opacity-60"
                    }`}
                  style={{ backgroundColor: flavour.domeColor }}
                />

                {/* Volume in Bherisi */}
                <span
                  style={{
                    fontFamily: "var(--font-bherisi), sans-serif",
                    color: active ? flavour.domeColor : "#4E2F2A",
                  }}
                  className="font-bherisi text-2xl sm:text-3xl leading-none mt-3 tracking-wide transition-colors"
                >
                  {size.value}
                </span>

                {/* Size nickname */}
                <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-semibold text-[#6E4F49] mt-1.5">
                  {size.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <Footer />
    </div>
  );
}

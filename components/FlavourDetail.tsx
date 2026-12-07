"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FLAVOURS, type Flavour } from "@/lib/flavours";
import { useLenis } from "@/components/SmoothScroll";

interface Props {
  flavour: Flavour;
}

const SWEETNESS_LEVELS = ["25%", "50%", "75%", "100%"] as const;
const ICE_LEVELS = ["Less Ice", "Regular Ice", "No Ice"] as const;

export default function FlavourDetail({ flavour }: Props) {
  const lenis = useLenis();
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);

  useEffect(() => {
    lenis?.start();
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [lenis, flavour.slug]);
  const [sweetness, setSweetness] = useState<(typeof SWEETNESS_LEVELS)[number]>("50%");
  const [ice, setIce] = useState<(typeof ICE_LEVELS)[number]>("Regular Ice");
  const [quantity, setQuantity] = useState(1);
  const [openSection, setOpenSection] = useState<"ingredients" | "serving" | "allergens" | null>("ingredients");
  const [addedBanner, setAddedBanner] = useState(false);

  const selectedSize = flavour.sizes[selectedSizeIdx];
  const otherFlavours = FLAVOURS.filter((item) => item.slug !== flavour.slug);

  const handleOrder = () => {
    setAddedBanner(true);
    window.setTimeout(() => setAddedBanner(false), 3200);
  };

  return (
    <div className="relative min-h-screen bg-[#FAF4EC] text-[#2B1D1B] overflow-x-hidden">
      {/* Top flavour accent hairline */}
      <div
        className="fixed top-0 left-0 right-0 h-[4px] z-50"
        style={{ backgroundColor: flavour.domeColor }}
      />

      {/* Top-Right Agrumea-Style Back-to-Menu Pill + Accent Circle */}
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

      {/* Main Agrumea-Inspired Two-Column Product Stage */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-28 sm:pt-32 pb-20 sm:pb-28">
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-3 text-xs tracking-[0.16em] uppercase text-[#6D524A]">
          <Link href="/menu" className="hover:text-[#2B1D1B] underline underline-offset-4 transition-colors">
            ← Dispensa Menu
          </Link>
          <span aria-hidden="true">/</span>
          <span style={{ color: flavour.accentColor }} className="font-semibold">
            N° {flavour.number} · {flavour.name}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* =================================================================
              LEFT COLUMN — STICKY ORGANIC DOME + FLOATING CUP ATELIER STAGE
              ================================================================= */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div
              className="relative w-full aspect-[4/4.6] sm:aspect-[4/4.4] rounded-[40px] overflow-hidden flex items-center justify-center border border-[#2B1D1B]/8 shadow-[0_24px_60px_rgba(43,29,27,0.08)]"
              style={{ backgroundColor: flavour.softBg }}
            >
              {/* Giant Organic Colored Dome & Slowly Rotating Curved Ring Text */}
              <div className="pointer-events-none absolute inset-x-[-14%] bottom-[-24%] aspect-square">
                <svg viewBox="0 0 1000 1000" className="w-full h-full overflow-visible" aria-hidden="true">
                  <path
                    d="M 520 55 C 710 55, 920 185, 955 435 C 985 655, 895 920, 620 960 C 345 995, 70 865, 45 585 C 18 295, 255 55, 520 55 Z"
                    style={{ fill: flavour.domeColor }}
                  />
                  <defs>
                    <path
                      id={`detail-ring-${flavour.slug}`}
                      d="M 500, 500 m -380, 0 a 380,380 0 1,1 760,0 a 380,380 0 1,1 -760,0"
                    />
                  </defs>
                  <g className="origin-[500px_500px] animate-[spin_36s_linear_infinite]">
                    <text
                      style={{
                        fontFamily: "var(--font-editorial), Georgia, serif",
                        fill: flavour.ringTextColor,
                        fontSize: "92px",
                        fontWeight: 500,
                        letterSpacing: "0.09em",
                      }}
                    >
                      <textPath href={`#detail-ring-${flavour.slug}`} startOffset="0%">
                        {flavour.ringText}
                      </textPath>
                    </text>
                  </g>
                </svg>
              </div>

              {/* Top-left Artisan Stamp */}
              <div className="absolute top-6 left-6 z-20 inline-flex items-center gap-2 rounded-full bg-[#FAF4EC]/90 backdrop-blur-sm border border-[#2B1D1B]/12 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2B1D1B]">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: flavour.accentColor }}
                />
                <span>Small Batch · Shaken Fresh</span>
              </div>

              {/* Floating Real Ingredient Garnish (Top Right) */}
              <div className="pointer-events-none absolute top-10 right-6 sm:right-10 w-20 h-20 sm:w-28 sm:h-28 z-20 animate-float-gentle drop-shadow-[0_14px_24px_rgba(32,16,24,0.2)]">
                <Image
                  src={flavour.garnishImage}
                  alt={`${flavour.name} natural garnish`}
                  fill
                  sizes="112px"
                  className="object-contain"
                />
              </div>

              {/* Floating Boba Accent (Bottom Left) */}
              <div className="pointer-events-none absolute bottom-10 left-6 sm:left-10 w-16 h-16 sm:w-20 sm:h-20 z-20 animate-float-reverse drop-shadow-[0_10px_18px_rgba(32,16,24,0.28)]">
                <Image
                  src={flavour.bobaImage}
                  alt="Chewy tapioca pearls"
                  fill
                  sizes="80px"
                  className="object-contain"
                />
              </div>

              {/* Hero Milka Boo Cup */}
              <div className="relative z-20 w-[86%] h-[94%] -rotate-3 hover:rotate-0 hover:scale-[1.03] transition-transform duration-500 ease-out">
                <Image
                  src={flavour.cupImage}
                  alt={`${flavour.name} Milka Boo`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 85vw, 560px"
                  className="object-contain drop-shadow-[0_32px_40px_rgba(24,10,18,0.38)]"
                />
              </div>
            </div>

            {/* Origin Note Bar beneath visual */}
            <p className="mt-4 text-center text-xs italic text-[#6D524A]">
              {flavour.originNote}
            </p>
          </div>

          {/* =================================================================
              RIGHT COLUMN — EDITORIAL STORY, FORMATS, TASTING & ACCORDIONS
              ================================================================= */}
          <div className="lg:col-span-6 flex flex-col">
            <p
              className="text-xs font-semibold uppercase tracking-[0.26em]"
              style={{ color: flavour.accentColor }}
            >
              {flavour.category} · N° {flavour.number}
            </p>

            <h1
              style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
              className="mt-2 text-5xl sm:text-6xl lg:text-[66px] font-semibold leading-[0.96] tracking-tight text-[#2B1D1B]"
            >
              {flavour.name}
            </h1>
            <p
              style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
              className="mt-1 italic text-2xl sm:text-3xl text-[#5F453E]"
            >
              {flavour.poeticName} — {flavour.shortSubtitle}
            </p>

            {/* Price & Tagline */}
            <div className="mt-6 pb-6 border-b border-[#2B1D1B]/12 flex items-baseline justify-between gap-4">
              <span
                style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
                className="text-3xl sm:text-4xl font-semibold text-[#2B1D1B]"
              >
                {selectedSize.price}
              </span>
              <span className="text-xs uppercase tracking-[0.18em] text-[#6D524A]">
                {selectedSize.volume} · {flavour.tagline}
              </span>
            </div>

            {/* Poetic Storytelling */}
            <div className="mt-6 space-y-4 text-[15px] sm:text-base leading-relaxed text-[#46332E]">
              <p>{flavour.story}</p>
              <p className="text-[#624B44]">{flavour.secondaryStory}</p>
            </div>

            {/* Tasting Profile Dots */}
            <div className="mt-8 p-5 sm:p-6 rounded-3xl bg-[#F4ECE0]/80 border border-[#2B1D1B]/8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6D524A] mb-4">
                Tasting Notes
              </p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-3.5">
                {flavour.tastingNotes.map((note) => (
                  <div key={note.label} className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-medium text-[#3A2723]">{note.label}</span>
                    <div className="flex items-center gap-1" aria-label={`${note.label}: ${note.value} out of 5`}>
                      {[1, 2, 3, 4, 5].map((dot) => (
                        <span
                          key={dot}
                          className="w-2 h-2 rounded-full transition-colors"
                          style={{
                            backgroundColor:
                              dot <= note.value ? flavour.accentColor : "rgba(43, 29, 27, 0.14)",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Format / Size Selector (Agrumea's 3-size format picker) */}
            <div className="mt-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6D524A] mb-3">
                Choose Your Format
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {flavour.sizes.map((size, idx) => {
                  const active = idx === selectedSizeIdx;
                  return (
                    <button
                      key={size.label}
                      type="button"
                      onClick={() => setSelectedSizeIdx(idx)}
                      className={`text-left rounded-2xl p-3.5 border transition-all duration-300 cursor-pointer ${
                        active
                          ? "text-[#FAF4EC] shadow-md"
                          : "bg-transparent border-[#2B1D1B]/18 text-[#2B1D1B] hover:border-[#2B1D1B]/45"
                      }`}
                      style={
                        active
                          ? { backgroundColor: flavour.domeColor, borderColor: flavour.domeColor }
                          : undefined
                      }
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold">{size.label}</span>
                        <span className="text-xs font-semibold opacity-90">{size.price}</span>
                      </div>
                      <p className={`text-[11px] mt-0.5 ${active ? "text-[#FAF4EC]/80" : "text-[#6D524A]"}`}>
                        {size.volume}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sweetness & Ice Level Selectors */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6D524A] mb-2.5">
                  Sweetness
                </p>
                <div className="flex flex-wrap gap-2">
                  {SWEETNESS_LEVELS.map((level) => {
                    const active = sweetness === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setSweetness(level)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? "text-[#FAF4EC]"
                            : "border-[#2B1D1B]/20 text-[#3B2622] hover:border-[#2B1D1B]/50"
                        }`}
                        style={
                          active
                            ? { backgroundColor: flavour.accentColor, borderColor: flavour.accentColor }
                            : undefined
                        }
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6D524A] mb-2.5">
                  Ice
                </p>
                <div className="flex flex-wrap gap-2">
                  {ICE_LEVELS.map((level) => {
                    const active = ice === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setIce(level)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? "text-[#FAF4EC]"
                            : "border-[#2B1D1B]/20 text-[#3B2622] hover:border-[#2B1D1B]/50"
                        }`}
                        style={
                          active
                            ? { backgroundColor: flavour.accentColor, borderColor: flavour.accentColor }
                            : undefined
                        }
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quantity + Primary CTA */}
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center justify-between sm:justify-center rounded-full border border-[#2B1D1B]/25 px-4 h-13 gap-5">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="text-lg font-medium text-[#2B1D1B] hover:opacity-60 cursor-pointer"
                >
                  −
                </button>
                <span className="text-sm font-semibold min-w-[1.5rem] text-center">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="text-lg font-medium text-[#2B1D1B] hover:opacity-60 cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleOrder}
                className="flex-1 inline-flex items-center justify-center gap-3 rounded-full h-13 px-7 text-xs font-semibold uppercase tracking-[0.22em] text-[#FAF4EC] shadow-lg transition-all duration-300 hover:brightness-110 active:scale-[0.98] cursor-pointer"
                style={{ backgroundColor: flavour.domeColor }}
              >
                <span>Order {flavour.name}</span>
                <span className="opacity-70">·</span>
                <span>{selectedSize.price}</span>
              </button>
            </div>

            {addedBanner && (
              <div
                role="status"
                className="mt-4 rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between border"
                style={{
                  backgroundColor: flavour.softBg,
                  borderColor: `${flavour.accentColor}40`,
                  color: flavour.domeColor,
                }}
              >
                <span>
                  Added {quantity} × {flavour.name} ({selectedSize.label}, {sweetness} sweet, {ice}) to your meadow order!
                </span>
                <span aria-hidden="true">✦</span>
              </div>
            )}

            {/* Agrumea-Style Editorial Accordions */}
            <div className="mt-10 border-t border-[#2B1D1B]/15 divide-y divide-[#2B1D1B]/15">
              {/* Ingredients */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenSection(openSection === "ingredients" ? null : "ingredients")
                  }
                  className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
                >
                  <span
                    style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
                    className="text-2xl font-semibold text-[#2B1D1B]"
                  >
                    Ingredients
                  </span>
                  <span className="text-xl font-light text-[#6D524A]">
                    {openSection === "ingredients" ? "−" : "+"}
                  </span>
                </button>
                {openSection === "ingredients" && (
                  <ul className="pb-6 space-y-2 text-sm text-[#4D3934]">
                    {flavour.ingredients.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: flavour.accentColor }}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Best Served & Pairings */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenSection(openSection === "serving" ? null : "serving")
                  }
                  className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
                >
                  <span
                    style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
                    className="text-2xl font-semibold text-[#2B1D1B]"
                  >
                    Best Served &amp; Pairings
                  </span>
                  <span className="text-xl font-light text-[#6D524A]">
                    {openSection === "serving" ? "−" : "+"}
                  </span>
                </button>
                {openSection === "serving" && (
                  <ul className="pb-6 space-y-2.5 text-sm text-[#4D3934]">
                    {flavour.bestServed.map((tip) => (
                      <li key={tip} className="flex items-start gap-2.5">
                        <span
                          className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: flavour.accentColor }}
                        />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Allergens & Freshness */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenSection(openSection === "allergens" ? null : "allergens")
                  }
                  className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
                >
                  <span
                    style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
                    className="text-2xl font-semibold text-[#2B1D1B]"
                  >
                    Allergens &amp; Craft
                  </span>
                  <span className="text-xl font-light text-[#6D524A]">
                    {openSection === "allergens" ? "−" : "+"}
                  </span>
                </button>
                {openSection === "allergens" && (
                  <p className="pb-6 text-sm leading-relaxed text-[#4D3934]">
                    {flavour.allergens}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          EXPLORE OTHER FLAVOURS STRIP (AGRUMEA COLLECTION CARDS)
          ===================================================================== */}
      <section className="border-t border-[#2B1D1B]/10 bg-[#F4ECE0]/65 py-20 px-5 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#7A5D55]">
                Continue the Tasting
              </p>
              <h2
                style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
                className="text-4xl sm:text-5xl font-semibold text-[#2B1D1B] mt-1"
              >
                Other <span className="italic font-normal">Dispensa</span> Flavours
              </h2>
            </div>
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] underline underline-offset-4 text-[#2B1D1B] hover:opacity-70 transition-opacity"
            >
              <span>Return to Circular Showcase</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {otherFlavours.map((other) => (
              <Link
                key={other.slug}
                href={`/menu/${other.slug}`}
                className="group relative rounded-[32px] overflow-hidden border border-[#2B1D1B]/8 bg-[#FAF4EC] p-6 flex flex-col justify-between transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_45px_rgba(43,29,27,0.1)]"
              >
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-[#6D524A]">
                  <span>N° {other.number}</span>
                  <span>{other.price}</span>
                </div>

                {/* Mini Organic Dome + Floating Tilted Cup */}
                <div className="relative w-full h-80 my-4 flex items-center justify-center overflow-hidden rounded-3xl" style={{ backgroundColor: other.softBg }}>
                  <div
                    className="absolute inset-x-4 -bottom-16 h-48 rounded-[46%_54%_42%_58%] transition-transform duration-500 group-hover:scale-105"
                    style={{ backgroundColor: other.domeColor }}
                  />
                  <div className="relative z-10 w-60 h-76 -rotate-6 group-hover:rotate-0 group-hover:scale-105 transition-transform duration-500">
                    <Image
                      src={other.cupImage}
                      alt={`${other.name} Milka Boo`}
                      fill
                      sizes="260px"
                      className="object-contain drop-shadow-[0_18px_24px_rgba(24,10,18,0.3)]"
                    />
                  </div>
                </div>

                <div>
                  <h3
                    style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
                    className="text-3xl font-semibold text-[#2B1D1B] leading-tight"
                  >
                    {other.name}{" "}
                    <span className="italic font-normal text-xl text-[#6D524A]">
                      {other.poeticName}
                    </span>
                  </h3>
                  <p className="mt-1 text-xs text-[#6D524A]">{other.shortSubtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

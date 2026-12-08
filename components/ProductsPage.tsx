"use client";

import React, { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FLAVOURS } from "@/lib/flavours";
import { useLenis } from "@/components/SmoothScroll";

const TOTAL = FLAVOURS.length;

// Remembers the last centered flavour across /menu <-> /menu/[slug] navigations
// so the shared-element cup always morphs directly back into its exact center spot.
let rememberedIndex = 0;

function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}

/** Shortest signed modular distance in [-TOTAL/2, TOTAL/2) */
function wrapDiff(index: number, pos: number) {
  let d = mod(index - pos, TOTAL);
  if (d >= TOTAL / 2) d -= TOTAL;
  return d;
}

function getCupMetrics(index: number, pos: number, mobile: boolean) {
  const xStep = mobile ? 68 : 44.5;
  const t = wrapDiff(index, pos);
  const absT = Math.abs(t);

  const xVw =
    absT <= 1
      ? t * xStep
      : Math.sign(t) * (xStep + (absT - 1) * (mobile ? 36 : 26));

  const yVh =
    t < 0
      ? 2 + t * 8 - t * t * 0.4
      : 2 + t * 14 - t * t * 1.0;

  let rotDeg = -5;
  if (t < 0) {
    const p = Math.min(1, absT);
    const p2 = Math.max(0, absT - 1);
    rotDeg = -5 + p * 22 - p2 * 6;
  } else {
    const p = Math.min(1, absT);
    const p2 = Math.max(0, absT - 1);
    rotDeg = -5 + p * 14 + p2 * 6;
  }

  const scale = Math.max(0.42, 1.12 - absT * 0.48 + absT * absT * 0.06);
  const opacity =
    absT <= 0.35
      ? 1
      : absT <= 1.25
        ? Math.max(0.76, 1 - (absT - 0.35) * 0.28)
        : Math.max(0, 0.76 - (absT - 1.25) * 2.2);

  const zIndex = absT < 0.45 ? 30 : absT < 1.35 ? 18 : 12;

  return {
    transform: `translate3d(${xVw.toFixed(3)}vw, ${yVh.toFixed(3)}vh, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
    opacity,
    zIndex,
    visibility: opacity < 0.01 ? ("hidden" as const) : ("visible" as const),
  };
}

export default function ProductsPage() {
  const router = useRouter();
  const lenis = useLenis();

  // Only discrete UI state lives in React — ZERO per-frame setState!
  const [activeIndex, setActiveIndex] = useState(rememberedIndex);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Imperative refs for 120fps zero-re-render GPU animation
  const cupRefs = useRef<(HTMLDivElement | null)[]>([]);
  const targetPosRef = useRef(rememberedIndex);
  const currentPosRef = useRef(rememberedIndex);
  const isMobileRef = useRef(false);
  const rafRef = useRef(0);

  // Input gesture refs
  const wheelAccumRef = useRef(0);
  const wheelCooldownRef = useRef(0);
  const pointerStartRef = useRef<{ x: number; y: number; startPos: number; moved: boolean } | null>(null);

  const activeFlavour = FLAVOURS[activeIndex];

  // Apply GPU-only transform & opacity directly to the 4 permanently mounted cup DOM nodes
  const paintCups = useCallback((pos: number) => {
    const mobile = isMobileRef.current;
    for (let i = 0; i < TOTAL; i++) {
      const el = cupRefs.current[i];
      if (!el) continue;
      const m = getCupMetrics(i, pos, mobile);
      el.style.transform = m.transform;
      el.style.opacity = m.opacity.toFixed(3);
      el.style.zIndex = String(m.zIndex);
      el.style.visibility = m.visibility;
    }
  }, []);

  // On-demand rAF loop: runs ONLY while moving, idles at 0% CPU when settled!
  const startLoop = useCallback(() => {
    if (rafRef.current) return;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const diff = targetPosRef.current - currentPosRef.current;
      const factor = 1 - Math.exp(-10.5 * dt);

      if (Math.abs(diff) > 0.0008) {
        currentPosRef.current += diff * factor;
        paintCups(currentPosRef.current);
        rafRef.current = requestAnimationFrame(tick);
      } else {
        currentPosRef.current = targetPosRef.current;
        paintCups(currentPosRef.current);
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [paintCups]);

  // Initial paint, back-navigation sync & resize handler
  useEffect(() => {
    const syncAndPaint = () => {
      const m = window.innerWidth < 768;
      isMobileRef.current = m;
      setIsMobile(m);
      setDrawerOpen(false);
      paintCups(currentPosRef.current);
    };
    syncAndPaint();
    window.addEventListener("resize", syncAndPaint, { passive: true });
    window.addEventListener("pageshow", syncAndPaint);
    return () => {
      window.removeEventListener("resize", syncAndPaint);
      window.removeEventListener("pageshow", syncAndPaint);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [paintCups]);

  // Prefetch all 4 flavour pages upfront so ViewTransition morph pairs immediately
  useEffect(() => {
    FLAVOURS.forEach((f) => router.prefetch(`/menu/${f.slug}`));
  }, [router]);

  // Lock page scroll & pause Lenis while on this full-viewport showcase
  useEffect(() => {
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [lenis]);

  const updateActive = useCallback((idx: number) => {
    rememberedIndex = idx;
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  }, []);

  const stepTo = useCallback(
    (delta: number) => {
      targetPosRef.current = Math.round(targetPosRef.current) + delta;
      updateActive(mod(Math.round(targetPosRef.current), TOTAL));
      startLoop();
    },
    [startLoop, updateActive],
  );

  const jumpToFlavour = useCallback(
    (targetIdx: number) => {
      const currentRounded = Math.round(targetPosRef.current);
      const currentMod = mod(currentRounded, TOTAL);
      let diff = targetIdx - currentMod;
      if (diff > TOTAL / 2) diff -= TOTAL;
      if (diff < -TOTAL / 2) diff += TOTAL;
      targetPosRef.current = currentRounded + diff;
      updateActive(targetIdx);
      startLoop();
    },
    [startLoop, updateActive],
  );

  // Wheel listener
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (drawerOpen) return;
      e.preventDefault();

      const now = performance.now();
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      wheelAccumRef.current += delta;

      if (now - wheelCooldownRef.current > 210 && Math.abs(wheelAccumRef.current) >= 34) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelCooldownRef.current = now;
        stepTo(dir);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [drawerOpen, stepTo]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && drawerOpen) {
        setDrawerOpen(false);
        return;
      }
      if (drawerOpen) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        stepTo(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        stepTo(-1);
      } else if (e.key === "Enter") {
        router.push(`/menu/${FLAVOURS[activeIndex].slug}`);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, stepTo, activeIndex, router]);

  // Pointer drag / swipe handling
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drawerOpen) return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startPos: targetPosRef.current,
      moved: false,
    };
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = pointerStartRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      drag.moved = true;
    }
    const primary = Math.abs(dx) >= Math.abs(dy) ? -dx : -dy;
    const sensitivity = isMobileRef.current ? 210 : 340;
    const nextPos = drag.startPos + primary / sensitivity;
    targetPosRef.current = nextPos;
    updateActive(mod(Math.round(nextPos), TOTAL));
    startLoop();
  };

  const onPointerUp = () => {
    const drag = pointerStartRef.current;
    if (!drag) return;
    const snapped = Math.round(targetPosRef.current);
    targetPosRef.current = snapped;
    updateActive(mod(snapped, TOTAL));
    pointerStartRef.current = null;
    setIsDragging(false);
    startLoop();
  };

  const domeTilt = -4 + Math.sin(activeIndex * 1.57) * 5;

  return (
    <section
      data-lenis-prevent
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      aria-label="Milka Boo Flavour Menu Showcase"
      className={`relative w-full h-[100svh] overflow-hidden bg-[#ebe2f4] text-[#2B1D1B] select-none ${isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
    >
      {/* Flavour-Matched Meadow Sky Backgrounds (smooth GPU opacity crossfade per product) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        {FLAVOURS.map((flavour, idx) => (
          <Image
            key={flavour.slug}
            src={flavour.menuBgImage}
            alt=""
            fill
            priority
            sizes="100vw"
            draggable={false}
            style={{
              opacity: idx === activeIndex ? 1 : 0,
              transition: "opacity 650ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className="object-cover object-center select-none will-change-[opacity]"
          />
        ))}
      </div>

      {/* Subtle top accent hairline */}
      <div
        className="pointer-events-none absolute top-0 left-0 right-0 h-[4px] z-40 transition-colors duration-600"
        style={{ backgroundColor: activeFlavour.domeColor }}
      />

      {/* Top-Right Agrumea-Style Pill + Accent Circle Button */}
      <div className="fixed top-5 sm:top-7 right-5 sm:right-9 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-expanded={drawerOpen}
          aria-label={drawerOpen ? "Close flavour index" : "Open flavour index"}
          className="group inline-flex items-center gap-2 focus:outline-none cursor-pointer"
        >
          <span
            style={{
              backgroundColor: `${activeFlavour.softBg}E6`,
              transition: "background-color 400ms ease, color 300ms ease",
            }}
            className="inline-flex items-center justify-center rounded-full border border-[#3B2622]/75 px-5 sm:px-6 h-10 sm:h-11 text-[11px] sm:text-xs font-semibold tracking-[0.2em] uppercase text-[#2B1D1B] group-hover:!bg-[#2B1D1B] group-hover:text-[#FAF4EC]"
          >
            {drawerOpen ? "CLOSE" : "FLAVOURS"}
          </span>
          <span
            className="inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full text-[#FAF4EC] shadow-sm transition-transform duration-300 group-hover:scale-105 group-hover:rotate-45"
            style={{ backgroundColor: activeFlavour.accentColor }}
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
              <path d="M8 1L10.2 5.8L15 8L10.2 10.2L8 15L5.8 10.2L1 8L5.8 5.8L8 1Z" />
            </svg>
          </span>
        </button>
      </div>

      {/* =====================================================================
          SCULPTED LOWER CIRCULAR DISK + COMPOSITOR-DRIVEN ROTATING RING TEXT
          ===================================================================== */}
      <div className="pointer-events-none absolute inset-0 flex items-end justify-center overflow-hidden z-10">
        <div
          className="relative w-[125vw] sm:w-[88vw] md:w-[66vw] max-w-[840px] aspect-[1.08/1] will-change-transform"
          style={{
            transform: `translate3d(0, ${isMobile ? "58%" : "66%"}, 0) rotate(${domeTilt}deg)`,
            transition: "transform 540ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Static organic dome shape */}
          <svg
            viewBox="0 0 1000 1000"
            className="absolute inset-0 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M 520 55 C 710 55, 920 185, 955 435 C 985 655, 895 920, 620 960 C 345 995, 70 865, 45 585 C 18 295, 255 55, 520 55 Z"
              style={{
                fill: activeFlavour.domeColor,
                transition: "fill 600ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          </svg>

          {/* GPU-Composited Pure-CSS Spinning Curved Ring Text */}
          <div className="absolute inset-0 animate-disk-spin opacity-45">
            <svg
              viewBox="0 0 1000 1000"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <path
                  id="milkaboo-dome-circle"
                  d="M 500, 500 m -388, 0 a 388,388 0 1,1 776,0 a 388,388 0 1,1 -776,0"
                />
              </defs>
              <text
                style={{
                  fontFamily: "var(--font-bherisi), sans-serif",
                  fill: activeFlavour.ringTextColor,
                  transition: "fill 600ms cubic-bezier(0.22, 1, 0.36, 1)",
                  fontSize: "70px",
                  fontWeight: 400,
                  letterSpacing: "0.08em",
                }}
              >
                <textPath href="#milkaboo-dome-circle" startOffset="0%">
                  {activeFlavour.ringText}
                </textPath>
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* =====================================================================
          GIANT OVERLAPPING FLAVOUR NAME (SITS BEHIND THE CENTER HERO CUP)
          ===================================================================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center z-[24] px-3 sm:px-6 will-change-transform"
        style={{
          transform: `translate3d(0, ${isMobile ? "-6vh" : "-8vh"}, 0)`,
        }}
      >
        <div
          key={activeFlavour.slug}
          style={{
            fontFamily: "var(--font-bherisi), sans-serif",
            fontSize: activeFlavour.backdropFontSize,
            letterSpacing: activeFlavour.backdropTracking,
            color: activeFlavour.drinkColor,
          }}
          className="font-bherisi font-normal leading-none whitespace-nowrap text-center select-none animate-menu-title"
        >
          {activeFlavour.name}
        </div>
      </div>

      {/* =====================================================================
          4 PERMANENTLY MOUNTED CUPS WITH NATIVE SHARED-ELEMENT VIEW TRANSITION
          ===================================================================== */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {FLAVOURS.map((flavour, idx) => {
          const isCenter = idx === activeIndex;
          const initialMetrics = getCupMetrics(idx, activeIndex, isMobile);

          const cupVisual = (
            <ViewTransition name={`flavour-cup-${flavour.slug}`} share="cup-morph" default="none">
              <div
                className={`relative w-[370px] h-[500px] sm:w-[480px] sm:h-[640px] md:w-[560px] md:h-[750px] lg:w-[630px] lg:h-[840px] xl:w-[700px] xl:h-[90svh] max-h-[960px] transition-transform duration-400 ease-out ${isCenter
                  ? "group-hover:-translate-y-3 group-hover:scale-[1.03]"
                  : "group-hover:-translate-y-2 group-hover:scale-[1.04]"
                  }`}
              >
                <Image
                  src={flavour.cupImage}
                  alt={`${flavour.name} Milka Boo`}
                  fill
                  priority
                  sizes="(max-width: 640px) 400px, (max-width: 1024px) 600px, 760px"
                  draggable={false}
                  className="object-contain"
                />
              </div>
            </ViewTransition>
          );

          return (
            <div
              key={flavour.slug}
              ref={(el) => {
                cupRefs.current[idx] = el;
              }}
              style={{
                position: "absolute",
                transform: initialMetrics.transform,
                opacity: initialMetrics.opacity,
                zIndex: initialMetrics.zIndex,
                visibility: initialMetrics.visibility,
                willChange: "transform, opacity",
                backfaceVisibility: "hidden",
              }}
              className="pointer-events-auto"
            >
              {isCenter ? (
                <Link
                  href={`/menu/${flavour.slug}`}
                  onClick={(e) => {
                    if (pointerStartRef.current?.moved) {
                      e.preventDefault();
                      return;
                    }
                    rememberedIndex = idx;
                  }}
                  aria-label={`Explore ${flavour.name} Milka Boo`}
                  className="group relative block focus:outline-none cursor-pointer"
                >
                  {cupVisual}
                  <div className="pointer-events-none absolute left-1/2 bottom-[14%] -translate-x-1/2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                    <span
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FAF4EC] shadow-lg"
                      style={{ backgroundColor: flavour.domeColor }}
                    >
                      <span>Taste {flavour.name}</span>
                      <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (pointerStartRef.current?.moved) return;
                    const t = wrapDiff(idx, currentPosRef.current);
                    stepTo(t >= 0 ? 1 : -1);
                  }}
                  aria-label={`Select ${flavour.name} Milka Boo`}
                  className="group relative block focus:outline-none cursor-pointer"
                >
                  {cupVisual}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Accessible page title */}
      <h1 className="sr-only">Milka Boo Menu — {activeFlavour.name}</h1>

      {/* =====================================================================
          AGRUMEA-STYLE SLIDE-OVER FLAVOUR INDEX DRAWER
          ===================================================================== */}
      <div
        className={`fixed inset-0 z-40 transition-opacity duration-400 ${drawerOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
          }`}
      >
        <div
          onClick={() => setDrawerOpen(false)}
          className="absolute inset-0 bg-[#241319]/40"
        />

        <aside
          aria-label="All Milka Boo Flavours"
          style={{
            backgroundColor: activeFlavour.softBg,
            transition:
              "transform 460ms cubic-bezier(0.22, 1, 0.36, 1), background-color 600ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className={`absolute top-0 right-0 h-full w-full max-w-md border-l border-[#2B1D1B]/10 shadow-2xl p-8 pt-24 flex flex-col justify-between ${drawerOpen ? "translate-x-0" : "translate-x-full"
            }`}
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#7A5D55] font-semibold">
              Milka Boo Dispensa · 04 Signature Cups
            </p>
            <h2
              style={{ fontFamily: "var(--font-bherisi), sans-serif" }}
              className="font-bherisi text-4xl font-normal text-[#2B1D1B] mt-2"
            >
              Our Flavours
            </h2>

            <ul className="mt-7 divide-y divide-[#2B1D1B]/12">
              {FLAVOURS.map((flavour, idx) => (
                <li key={flavour.slug}>
                  <Link
                    href={`/menu/${flavour.slug}`}
                    onClick={() => {
                      rememberedIndex = idx;
                      setDrawerOpen(false);
                    }}
                    onMouseEnter={() => jumpToFlavour(idx)}
                    className="group py-4 flex items-center gap-4 hover:pl-2 transition-all duration-300"
                  >
                    <div
                      className="relative w-14 h-16 rounded-2xl shrink-0 flex items-center justify-center overflow-hidden"
                      style={{ backgroundColor: flavour.softBg }}
                    >
                      <Image
                        src={flavour.cupImage}
                        alt={flavour.name}
                        fill
                        sizes="64px"
                        className="object-contain p-1 group-hover:scale-110 transition-transform duration-300"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          style={{ fontFamily: "var(--font-bherisi), sans-serif" }}
                          className="font-bherisi text-2xl font-normal text-[#2B1D1B] truncate"
                        >
                          {flavour.name}
                        </span>
                        <span className="text-xs font-semibold tracking-wider text-[#6A5049]">
                          {flavour.price}
                        </span>
                      </div>
                      <p className="text-xs text-[#6A5049] mt-0.5 truncate">
                        <span className="italic">{flavour.poeticName}</span> — {flavour.shortSubtitle}
                      </p>
                    </div>
                    <span
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center text-xs text-[#FAF4EC] shrink-0 transition-transform group-hover:translate-x-1"
                      style={{ backgroundColor: flavour.accentColor }}
                    >
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-6 border-t border-[#2B1D1B]/12 flex items-center justify-between text-xs text-[#6A5049]">
            <Link
              href="/"
              onClick={() => setDrawerOpen(false)}
              className="underline underline-offset-4 hover:text-[#2B1D1B]"
            >
              Home · Cow Stall
            </Link>
            <Link
              href="/#journey"
              onClick={() => setDrawerOpen(false)}
              className="underline underline-offset-4 hover:text-[#2B1D1B]"
            >
              The Meadow Journey
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}

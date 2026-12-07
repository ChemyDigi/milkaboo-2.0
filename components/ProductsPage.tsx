"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FLAVOURS } from "@/lib/flavours";
import { useLenis } from "@/components/SmoothScroll";

const TOTAL = FLAVOURS.length;

function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}

export default function ProductsPage() {
  const router = useRouter();
  const lenis = useLenis();
  // Default to index 1 (Rose - deep burgundy dome) or 0 (Green Apple). Starting at 0 shows Green Apple with Custard left & Rose right!
  const [activeIndex, setActiveIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Smooth continuous wheel state driven by rAF for 60/120fps buttery motion
  const targetPosRef = useRef(0);
  const currentPosRef = useRef(0);
  const [renderPos, setRenderPos] = useState(0);
  const [ringDeg, setRingDeg] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  // Wheel & pointer gesture tracking
  const wheelAccumRef = useRef(0);
  const wheelCooldownRef = useRef(0);
  const pointerStartRef = useRef<{ x: number; y: number; startPos: number; moved: boolean } | null>(null);

  const activeFlavour = FLAVOURS[activeIndex];

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile, { passive: true });
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Lock page scroll & pause Lenis while on this full-viewport showcase so wheel rotates the carousel cleanly
  useEffect(() => {
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [lenis]);

  const stepTo = useCallback((delta: number) => {
    targetPosRef.current = Math.round(targetPosRef.current) + delta;
    setActiveIndex(mod(Math.round(targetPosRef.current), TOTAL));
  }, []);

  const jumpToFlavour = useCallback((targetIdx: number) => {
    const currentRounded = Math.round(targetPosRef.current);
    const currentMod = mod(currentRounded, TOTAL);
    let diff = targetIdx - currentMod;
    if (diff > TOTAL / 2) diff -= TOTAL;
    if (diff < -TOTAL / 2) diff += TOTAL;
    targetPosRef.current = currentRounded + diff;
    setActiveIndex(targetIdx);
  }, []);

  // 60/120fps smooth spring-lerp animation loop + curved ring text rotation
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let angle = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const diff = targetPosRef.current - currentPosRef.current;
      // Exponential frame-rate independent smoothing
      const factor = 1 - Math.exp(-8.5 * dt);
      if (Math.abs(diff) > 0.0004) {
        currentPosRef.current += diff * factor;
      } else {
        currentPosRef.current = targetPosRef.current;
      }

      // Continuous slow clockwise drift + reactive spin proportional to scroll velocity
      angle = (angle + dt * 5.2 + diff * 1.45) % 360;

      setRenderPos(currentPosRef.current);
      setRingDeg(angle);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Wheel listener (scroll down -> next flavour, scroll up -> previous flavour)
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (drawerOpen) return;
      e.preventDefault();

      const now = performance.now();
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      wheelAccumRef.current += delta;

      if (now - wheelCooldownRef.current > 240 && Math.abs(wheelAccumRef.current) >= 36) {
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
    // Ignore clicks on buttons/links in chrome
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
    const sensitivity = isMobile ? 210 : 340;
    const nextPos = drag.startPos + primary / sensitivity;
    targetPosRef.current = nextPos;
    setActiveIndex(mod(Math.round(nextPos), TOTAL));
  };

  const onPointerUp = () => {
    const drag = pointerStartRef.current;
    if (!drag) return;
    const snapped = Math.round(targetPosRef.current);
    targetPosRef.current = snapped;
    setActiveIndex(mod(snapped, TOTAL));
    pointerStartRef.current = null;
    setIsDragging(false);
  };

  // Compute 5 continuous wheel slots centered around current floating position
  const baseSlot = Math.round(renderPos);
  const visibleSlots = [-2, -1, 0, 1, 2].map((rel) => {
    const slotId = baseSlot + rel;
    const flavourIndex = mod(slotId, TOTAL);
    const flavour = FLAVOURS[flavourIndex];
    const t = slotId - renderPos; // continuous offset from center (0 = center, -1 = left, +1 = right, ±2 = edge peek)
    const absT = Math.abs(t);

    // Wide, airy Agrumea diagonal arc geometry so side cups frame the edges without crowding the giant title
    const xStep = isMobile ? 68 : 44.5;
    const xVw =
      absT <= 1
        ? t * xStep
        : Math.sign(t) * (xStep + (absT - 1) * (isMobile ? 36 : 24));

    // Asymmetric diagonal vertical arc matching the Agrumea composition
    const yVh =
      t < 0
        ? 2 + t * 8 - t * t * 0.4
        : 2 + t * 14 - t * t * 1.0;

    // Rotation in degrees (compensating slightly for the cup PNG's subtle right tilt)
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

    // Center hero cup commands the stage; side cups stay compact and subtle at the edges
    const scale = Math.max(0.42, 1.12 - absT * 0.48 + absT * absT * 0.06);

    // Subtle depth-of-field blur & lower opacity on non-center cups for calm visual hierarchy
    const blurPx = absT > 0.85 ? Math.min(4.5, (absT - 0.85) * 2.8) : 0;
    const opacity =
      absT <= 0.35
        ? 1
        : absT <= 1.25
        ? Math.max(0.76, 1 - (absT - 0.35) * 0.28)
        : Math.max(0, 0.76 - (absT - 1.25) * 1.1);
    // Center cup sits in front of the giant overlapping product name (z-24); side cups sit softly behind it
    const zIndex = absT < 0.45 ? 30 : absT < 1.35 ? 18 : 12;

    return {
      slotId,
      flavourIndex,
      flavour,
      t,
      absT,
      xVw,
      yVh,
      rotDeg,
      scale,
      blurPx,
      opacity,
      zIndex,
      isCenter: absT < 0.35,
    };
  });

  // Subtle organic dome tilt responding to active flavour
  const domeTilt = -4 + Math.sin(renderPos * 1.57) * 5;

  return (
    <section
      data-lenis-prevent
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      aria-label="Milka Boo Flavour Menu Showcase"
      className={`relative w-full h-[100svh] overflow-hidden bg-[#ebe2f4] text-[#2B1D1B] select-none ${
        isDragging ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      {/* Meadow Illustrated Background */}
      <Image
        src="/images/menu-bg.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        aria-hidden="true"
        draggable={false}
        className="object-cover object-center pointer-events-none select-none z-0"
      />

      {/* Subtle Flavour-Tinted Atmospheric Wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          backgroundColor: activeFlavour.softBg,
          opacity: 0.16,
          transition: "background-color 700ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
      {/* Subtle warm editorial top accent hairline */}
      <div
        className="pointer-events-none absolute top-0 left-0 right-0 h-[4px] z-40 transition-colors duration-700"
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
              transition: "background-color 500ms ease, color 300ms ease",
            }}
            className="inline-flex items-center justify-center rounded-full border border-[#3B2622]/75 backdrop-blur-sm px-5 sm:px-6 h-10 sm:h-11 text-[11px] sm:text-xs font-semibold tracking-[0.2em] uppercase text-[#2B1D1B] group-hover:!bg-[#2B1D1B] group-hover:text-[#FAF4EC]"
          >
            {drawerOpen ? "CLOSE" : "FLAVOURS"}
          </span>
          <span
            className="inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full text-[#FAF4EC] shadow-sm transition-all duration-500 group-hover:scale-105 group-hover:rotate-45"
            style={{ backgroundColor: activeFlavour.accentColor }}
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
              <path d="M8 1L10.2 5.8L15 8L10.2 10.2L8 15L5.8 10.2L1 8L5.8 5.8L8 1Z" />
            </svg>
          </span>
        </button>
      </div>

      {/* =====================================================================
          SCULPTED LOWER CIRCULAR DISK + SUBTLE CURVED RING TYPOGRAPHY
          ===================================================================== */}
      <div className="pointer-events-none absolute inset-0 flex items-end justify-center overflow-hidden z-10">
        <div
          className="relative w-[125vw] sm:w-[88vw] md:w-[66vw] max-w-[840px] aspect-[1.08/1]"
          style={{
            transform: `translateY(${isMobile ? "58%" : "66%"}) rotate(${domeTilt}deg)`,
            transition: "transform 800ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Organic asymmetric dome backdrop */}
          <svg
            viewBox="0 0 1000 1000"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M 520 55 C 710 55, 920 185, 955 435 C 985 655, 895 920, 620 960 C 345 995, 70 865, 45 585 C 18 295, 255 55, 520 55 Z"
              style={{
                fill: activeFlavour.domeColor,
                transition: "fill 700ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />

            {/* Subtle Curved Rotating Circular Serif Text Orbiting Inside the Disk */}
            <defs>
              <path
                id="milkaboo-dome-circle"
                d="M 500, 500 m -388, 0 a 388,388 0 1,1 776,0 a 388,388 0 1,1 -776,0"
              />
            </defs>
            <g
              style={{
                transformOrigin: "500px 500px",
                transform: `rotate(${ringDeg}deg)`,
                opacity: 0.45,
              }}
            >
              <text
                style={{
                  fontFamily: "var(--font-bherisi), sans-serif",
                  fill: activeFlavour.ringTextColor,
                  transition: "fill 700ms cubic-bezier(0.22, 1, 0.36, 1)",
                  fontSize: "70px",
                  fontWeight: 400,
                  letterSpacing: "0.08em",
                }}
              >
                <textPath href="#milkaboo-dome-circle" startOffset="0%">
                  {activeFlavour.ringText}
                </textPath>
              </text>
            </g>
          </svg>
        </div>
      </div>

      {/* =====================================================================
          GIANT OVERLAPPING FLAVOUR NAME (SITS BEHIND THE CENTER HERO CUP)
          ===================================================================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center z-[24] px-3 sm:px-6 -translate-y-[6vh] sm:-translate-y-[8vh]"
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
          INFINITE CIRCULAR ARC PRODUCT WHEEL (4 MILKA BOO FLAVOURS)
          ===================================================================== */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {visibleSlots.map((slot) => {
          const handleCardClick = () => {
            if (pointerStartRef.current?.moved) return;
            if (slot.isCenter) {
              router.push(`/menu/${slot.flavour.slug}`);
            } else {
              // Rotate clicked neighbor cleanly into center
              stepTo(slot.t > 0 ? 1 : -1);
            }
          };

          return (
            <div
              key={slot.slotId}
              style={{
                position: "absolute",
                zIndex: slot.zIndex,
                opacity: slot.opacity,
                filter: slot.blurPx > 0.05 ? `blur(${slot.blurPx.toFixed(2)}px)` : "none",
                transform: `translate3d(${slot.xVw}vw, ${slot.yVh}vh, 0) rotate(${slot.rotDeg}deg) scale(${slot.scale})`,
                willChange: "transform, opacity, filter",
              }}
              className="pointer-events-auto"
            >
              <button
                type="button"
                onClick={handleCardClick}
                aria-label={
                  slot.isCenter
                    ? `Explore ${slot.flavour.name} Milka Boo`
                    : `Select ${slot.flavour.name} Milka Boo`
                }
                className="group relative block focus:outline-none cursor-pointer"
              >
                {/* Floating cup visual */}
                <div
                  className={`relative w-[370px] h-[500px] sm:w-[480px] sm:h-[640px] md:w-[560px] md:h-[750px] lg:w-[630px] lg:h-[840px] xl:w-[700px] xl:h-[90svh] max-h-[960px] transition-transform duration-500 ease-out ${
                    slot.isCenter
                      ? "group-hover:-translate-y-3 group-hover:scale-[1.03]"
                      : "group-hover:-translate-y-2 group-hover:scale-[1.04]"
                  }`}
                >
                  <Image
                    src={slot.flavour.cupImage}
                    alt={`${slot.flavour.name} Milka Boo`}
                    fill
                    priority={slot.absT <= 1.2}
                    sizes="(max-width: 640px) 400px, (max-width: 1024px) 600px, 760px"
                    draggable={false}
                    className="object-contain drop-shadow-[0_28px_36px_rgba(32,16,24,0.34)]"
                  />
                </div>

                {/* Subtle editorial floating CTA badge on center hover (positioned below cow logo) */}
                {slot.isCenter && (
                  <div
                    className="pointer-events-none absolute left-1/2 bottom-[14%] -translate-x-1/2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
                    style={{ transform: `rotate(${-slot.rotDeg}deg)` }}
                  >
                    <span
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FAF4EC] shadow-xl backdrop-blur-md"
                      style={{ backgroundColor: `${slot.flavour.domeColor}F0` }}
                    >
                      <span>Taste {slot.flavour.name}</span>
                      <span aria-hidden="true">→</span>
                    </span>
                  </div>
                )}
              </button>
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
        className={`fixed inset-0 z-40 transition-all duration-500 ${
          drawerOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {/* Backdrop */}
        <div
          onClick={() => setDrawerOpen(false)}
          className="absolute inset-0 bg-[#241319]/45 backdrop-blur-xs"
        />

        {/* Panel */}
        <aside
          aria-label="All Milka Boo Flavours"
          style={{
            backgroundColor: activeFlavour.softBg,
            transition: "transform 500ms cubic-bezier(0.22, 1, 0.36, 1), background-color 700ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className={`absolute top-0 right-0 h-full w-full max-w-md border-l border-[#2B1D1B]/10 shadow-2xl p-8 pt-24 flex flex-col justify-between ${
            drawerOpen ? "translate-x-0" : "translate-x-full"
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
                    onClick={() => setDrawerOpen(false)}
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

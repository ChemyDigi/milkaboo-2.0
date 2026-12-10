"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLenis } from "@/components/SmoothScroll";

/* ============================================================================
 * CONFIGURATION — Full-HD (1920x1080) Left-to-Right Cow Head Movement
 * High-performance 60fps/120fps HiDPI canvas compositing from Home_Page_Video.mp4
 *
 * 1. Native 1920x1080 Base + Feathered Cow Patches:
 *    - bg.webp: Full 1920x1080 dead-center frame (q=98 sharp_yuv) for razor-sharp
 *      sign, cups, stall wood, awning, and meadow on Retina/4K displays.
 *    - cow_01..57.webp: Native 1080p cropped cow patches (440x400 at 740,360)
 *      with 16px smooth alpha feathering so every gaze frame blends seamlessly.
 * 2. Full Horizontal Range:
 *    - Index 0 (cow_01): Far Left — Cow looks directly at "About Us"
 *    - Index 37 (bg / cow_38): Dead Center — Cow smiles directly forward
 *    - Index 56 (cow_57): Far Right — Cow looks directly at "Menu"
 * 3. Natural Ambient Sway & Smooth Mouse/Touch Scrubbing:
 *    - Idle sway glides left & right naturally; pointer/touch smoothly steers gaze.
 * ========================================================================== */
const TOTAL_FRAMES = 57;
const CENTER_INDEX = 37; // 0-indexed dead center smiling pose (matches bg.webp)
const COW_BOX = { x: 740, y: 360, w: 440, h: 400 } as const;

export default function Hero() {
  const lenis = useLenis();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    // Cache containers for base 1080p background and all 57 native-res cow patches
    const frames: (HTMLImageElement | null)[] = new Array(TOTAL_FRAMES).fill(null);

    let bgReady = false;
    let lastDrawnIdx = -1;
    let currentFrameIdx = CENTER_INDEX;
    let dirty = true;
    let hasSetReady = false;

    const bg = new Image();
    bg.decoding = "async";
    bg.src = "/images/hero-frames/bg.webp";
    bg.onload = () => {
      bgReady = true;
      dirty = true;
      if (drawFrame(currentFrameIdx) && !hasSetReady) {
        hasSetReady = true;
        setIsReady(true);
      }
    };

    // Preload cow patches radiating outward from center so initial idle sway is instant
    const loadOrder: number[] = [];
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      if (CENTER_INDEX - offset >= 0) loadOrder.push(CENTER_INDEX - offset);
      if (CENTER_INDEX + offset < TOTAL_FRAMES) loadOrder.push(CENTER_INDEX + offset);
    }

    for (const idx of loadOrder) {
      const img = new Image();
      img.decoding = "async";
      img.src = `/images/hero-frames/cow_${String(idx + 1).padStart(2, "0")}.webp`;
      img.onload = () => {
        frames[idx] = img;
        if (idx === currentFrameIdx) dirty = true;
      };
    }

    // Crisp HiDPI cover draw helper with sub-pixel aligned native 1080p cow composite
    const drawFrame = (idx: number) => {
      if (!bgReady || !bg.complete || bg.naturalWidth === 0) return false;
      const cw = canvas.width;
      const ch = canvas.height;
      if (cw === 0 || ch === 0) return false;

      const iw = bg.naturalWidth;
      const ih = bg.naturalHeight;
      const scale = Math.max(cw / iw, ch / ih);
      const dx = (cw - iw * scale) / 2;
      const dy = (ch - ih * scale) / 2;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.translate(dx, dy);
      ctx.scale(scale, scale);
      ctx.drawImage(bg, 0, 0, iw, ih);

      if (idx !== CENTER_INDEX) {
        const cow = frames[idx];
        if (cow && cow.complete && cow.naturalWidth > 0) {
          ctx.drawImage(cow, COW_BOX.x, COW_BOX.y, COW_BOX.w, COW_BOX.h);
        }
      }
      ctx.restore();

      lastDrawnIdx = idx;
      dirty = false;
      return true;
    };

    // Find the nearest already-loaded frame so fast scrubbing never snaps back while preloading
    const resolveLoadedIdx = (desired: number) => {
      if (desired === CENTER_INDEX || frames[desired]) return desired;
      for (let d = 1; d < TOTAL_FRAMES; d++) {
        const lo = desired - d;
        const hi = desired + d;
        if (lo >= 0 && (lo === CENTER_INDEX || frames[lo])) return lo;
        if (hi < TOTAL_FRAMES && (hi === CENTER_INDEX || frames[hi])) return hi;
      }
      return CENTER_INDEX;
    };

    // Canvas resize handler (full Retina / HiDPI up to 3x, zero black flash)
    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const w = section.clientWidth || window.innerWidth;
      const h = section.clientHeight || window.innerHeight;
      const newW = Math.round(w * dpr);
      const newH = Math.round(h * dpr);
      if (canvas.width === newW && canvas.height === newH) return;

      canvas.width = newW;
      canvas.height = newH;
      dirty = true;

      // Immediately repaint current high-res frame so resize never flashes black or stretched
      if (bgReady) {
        drawFrame(resolveLoadedIdx(currentFrameIdx));
      }
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas, { passive: true });

    // State tracking
    let targetX = 0.5;
    let smoothX = 0.5;
    let isInteracting = false;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    let idleAngle = 0;
    let isVisible = true;
    let rafId = 0;

    const activateInteraction = (clientX: number) => {
      targetX = Math.max(0, Math.min(1, clientX / window.innerWidth));
      isInteracting = true;
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        isInteracting = false;
        // Synchronize idleAngle with current smoothX so there is ZERO jump when resuming idle sway
        const clampedOffset = Math.max(-1, Math.min(1, (smoothX - 0.5) / 0.38));
        idleAngle = Math.asin(clampedOffset);
      }, 1800);
    };

    const handleMouseMove = (e: MouseEvent) => {
      activateInteraction(e.clientX);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      activateInteraction(e.touches[0].clientX);
    };

    const handleMouseLeave = () => {
      if (idleTimer) clearTimeout(idleTimer);
      isInteracting = false;
      const clampedOffset = Math.max(-1, Math.min(1, (smoothX - 0.5) / 0.38));
      idleAngle = Math.asin(clampedOffset);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0 }
    );
    io.observe(section);

    // 60/120fps Render Loop
    const tick = () => {
      if (isVisible) {
        if (!isInteracting) {
          // Natural left-to-right head sway cycle matching the original video cadence (~6s)
          idleAngle += 0.016;
          targetX = 0.5 + 0.38 * Math.sin(idleAngle);
        }

        // Exponential smoothing: responsive while scrubbing, organic when idle
        const LERP = isInteracting ? 0.12 : 0.07;
        smoothX += (targetX - smoothX) * LERP;

        // Symmetric frame mapping: 0 (Left: About Us) -> CENTER_INDEX (Center) -> TOTAL_FRAMES-1 (Right: Menu)
        const mapped =
          smoothX <= 0.5
            ? Math.round((smoothX / 0.5) * CENTER_INDEX)
            : Math.round(
                CENTER_INDEX + ((smoothX - 0.5) / 0.5) * (TOTAL_FRAMES - 1 - CENTER_INDEX)
              );
        currentFrameIdx = Math.max(0, Math.min(TOTAL_FRAMES - 1, mapped));

        const effectiveIdx = resolveLoadedIdx(currentFrameIdx);
        if (bgReady && (effectiveIdx !== lastDrawnIdx || dirty)) {
          const drawn = drawFrame(effectiveIdx);
          if (drawn && !hasSetReady) {
            hasSetReady = true;
            setIsReady(true);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (idleTimer) clearTimeout(idleTimer);
      io.disconnect();
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  const scrollTo = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const target = document.querySelector<HTMLElement>(id);
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: 0, duration: 1.5 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-label="Milka Boo Hero"
      className="relative z-10 w-full min-h-[100svh] overflow-hidden bg-transparent select-none"
    >
      {/* Fallback / Instant Full-HD Poster Frame (zero flash of black) */}
      <img
        src="/images/hero-frames/bg.webp"
        alt="Milka Boo Cow Stall"
        fetchPriority="high"
        aria-hidden="true"
        style={{
          maskImage: "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
        }}
        className={`absolute inset-0 w-full h-full object-cover object-center pointer-events-none transition-opacity duration-300 ${
          isReady ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* 60fps Left-to-Right Canvas Gaze (Zero ghosting, Zero lag, Zero black flash) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          maskImage: "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
        }}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Interactive Hotspot Layer aligned with 16:9 object-cover video/canvas */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: "50%",
          top: "50%",
          width: "max(100%, calc(100svh * 16 / 9))",
          height: "max(100svh, calc(100vw * 9 / 16))",
          transform: "translate(-50%, -50%)",
        }}
      >
        {/* Clickable Oval Sign: About Us -> /about */}
        <Link
          href="/about"
          aria-label="About Us"
          className="pointer-events-auto absolute rounded-[50%] cursor-pointer focus:outline-none"
          style={{
            left: "23.8%",
            top: "35.5%",
            width: "8.2%",
            height: "19.0%",
          }}
        >
          <span className="sr-only">About Us</span>
        </Link>

        {/* Clickable Oval Sign: Menu -> /menu */}
        <Link
          href="/menu"
          aria-label="Menu"
          className="pointer-events-auto absolute rounded-[50%] cursor-pointer focus:outline-none"
          style={{
            left: "67.9%",
            top: "38.6%",
            width: "7.8%",
            height: "18.0%",
          }}
        >
          <span className="sr-only">Menu</span>
        </Link>
      </div>

      {/* Scroll cue into the video journey below */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 pb-10 sm:pb-14 flex justify-end">
        <a
          href="#journey"
          onClick={scrollTo("#journey")}
          style={{ color: "#ffffff" }}
          className="group inline-flex items-center gap-2 font-['Lato',sans-serif] text-xs font-semibold drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] transition-opacity hover:opacity-100 opacity-95"
          aria-label="Scroll down to begin the journey"
        >
          <span>Scroll to begin the journey</span>
          <span className="inline-block animate-bounce rounded-full bg-black/30 p-1.5 backdrop-blur-sm group-hover:bg-black/50">
            <svg className="w-3.5 h-3.5 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </span>
        </a>
      </div>
    </section>
  );
}

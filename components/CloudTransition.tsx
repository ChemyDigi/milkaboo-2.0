"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Lush 20-layer volumetric mist & cloud transition between <Hero /> and <VideoJourney />.
 *
 * Uses ONLY the supplied mist textures (mist-a/b/c-soft.webp), arranged across 4 parallax
 * depth bands (far sky mist, upper/lower banks, mid billowing clouds, near foreground wisps)
 * so the entire screen fills with soft, sunlit clouds before parting smoothly to the sides.
 */

const MIST_A = "/images/clouds/mist-a-soft.webp";
const MIST_B = "/images/clouds/mist-b-soft.webp";
const MIST_C = "/images/clouds/mist-c-soft.webp";

type MistWisp = {
  id: string;
  src: string;
  depth: "far" | "mid" | "near";
  fromX: number;
  fromY: number;
  peakX: number;
  peakY: number;
  toX: number;
  toY: number;
  fromScale: number;
  peakScale: number;
  toScale: number;
  peakOpacity: number;
  width: string;
  top: string;
  left?: string;
  right?: string;
  flipY?: boolean;
  flipX?: boolean;
  blur?: number;
  drift: number;
  dur: number;
};

const WISPS: MistWisp[] = [
  // ================= FAR ATMOSPHERIC CLOUD SEA (5 broad soft layers) =================
  {
    id: "far-tl",
    src: MIST_C,
    depth: "far",
    fromX: -40,
    fromY: -18,
    peakX: 4,
    peakY: 0,
    toX: -62,
    toY: -22,
    fromScale: 1.08,
    peakScale: 1.28,
    toScale: 1.52,
    peakOpacity: 0.94,
    width: "96vw",
    top: "-12vh",
    left: "-12vw",
    blur: 5,
    drift: 4,
    dur: 24,
  },
  {
    id: "far-tr",
    src: MIST_B,
    depth: "far",
    fromX: 40,
    fromY: -16,
    peakX: -4,
    peakY: 0,
    toX: 62,
    toY: -20,
    fromScale: 1.08,
    peakScale: 1.28,
    toScale: 1.52,
    peakOpacity: 0.94,
    width: "96vw",
    top: "-8vh",
    right: "-12vw",
    flipY: true,
    blur: 5,
    drift: -4,
    dur: 26,
  },
  {
    id: "far-mid",
    src: MIST_C,
    depth: "far",
    fromX: 0,
    fromY: 22,
    peakX: 0,
    peakY: 0,
    toX: 0,
    toY: -24,
    fromScale: 1.05,
    peakScale: 1.35,
    toScale: 1.65,
    peakOpacity: 0.92,
    width: "122vw",
    top: "24vh",
    left: "-11vw",
    blur: 6,
    drift: 3,
    dur: 22,
  },
  {
    id: "far-bl",
    src: MIST_B,
    depth: "far",
    fromX: -38,
    fromY: 32,
    peakX: 5,
    peakY: 0,
    toX: -60,
    toY: 24,
    fromScale: 1.06,
    peakScale: 1.28,
    toScale: 1.52,
    peakOpacity: 0.94,
    width: "98vw",
    top: "54vh",
    left: "-12vw",
    flipY: true,
    blur: 5,
    drift: 4,
    dur: 23,
  },
  {
    id: "far-br",
    src: MIST_C,
    depth: "far",
    fromX: 38,
    fromY: 32,
    peakX: -5,
    peakY: 0,
    toX: 60,
    toY: 24,
    fromScale: 1.06,
    peakScale: 1.28,
    toScale: 1.52,
    peakOpacity: 0.94,
    width: "98vw",
    top: "58vh",
    right: "-12vw",
    blur: 5,
    drift: -4,
    dur: 25,
  },

  // ================= MID BILLOWING CLOUD BANKS (10 sculpted layers) =================
  {
    id: "mid-tl",
    src: MIST_A,
    depth: "mid",
    fromX: -58,
    fromY: -12,
    peakX: 8,
    peakY: 0,
    toX: -78,
    toY: -18,
    fromScale: 0.98,
    peakScale: 1.2,
    toScale: 1.45,
    peakOpacity: 0.98,
    width: "86vw",
    top: "-4vh",
    left: "-10vw",
    flipY: true,
    drift: 5,
    dur: 18,
  },
  {
    id: "mid-tr",
    src: MIST_A,
    depth: "mid",
    fromX: 58,
    fromY: -12,
    peakX: -8,
    peakY: 0,
    toX: 78,
    toY: -18,
    fromScale: 0.98,
    peakScale: 1.2,
    toScale: 1.45,
    peakOpacity: 0.98,
    width: "86vw",
    top: "-2vh",
    right: "-10vw",
    flipX: true,
    flipY: true,
    drift: -5,
    dur: 20,
  },
  {
    id: "mid-l1",
    src: MIST_A,
    depth: "mid",
    fromX: -62,
    fromY: 8,
    peakX: 12,
    peakY: 0,
    toX: -82,
    toY: -10,
    fromScale: 0.96,
    peakScale: 1.2,
    toScale: 1.46,
    peakOpacity: 0.98,
    width: "88vw",
    top: "14vh",
    left: "-10vw",
    drift: 6,
    dur: 17,
  },
  {
    id: "mid-r1",
    src: MIST_A,
    depth: "mid",
    fromX: 62,
    fromY: 8,
    peakX: -12,
    peakY: 0,
    toX: 82,
    toY: -10,
    fromScale: 0.96,
    peakScale: 1.2,
    toScale: 1.46,
    peakOpacity: 0.98,
    width: "88vw",
    top: "18vh",
    right: "-10vw",
    flipX: true,
    drift: -6,
    dur: 19,
  },
  {
    id: "mid-l2",
    src: MIST_B,
    depth: "mid",
    fromX: -56,
    fromY: 16,
    peakX: 14,
    peakY: 0,
    toX: -84,
    toY: -4,
    fromScale: 1.0,
    peakScale: 1.24,
    toScale: 1.5,
    peakOpacity: 0.96,
    width: "90vw",
    top: "34vh",
    left: "-12vw",
    flipY: true,
    drift: 5,
    dur: 18,
  },
  {
    id: "mid-r2",
    src: MIST_B,
    depth: "mid",
    fromX: 56,
    fromY: 16,
    peakX: -14,
    peakY: 0,
    toX: 84,
    toY: -4,
    fromScale: 1.0,
    peakScale: 1.24,
    toScale: 1.5,
    peakOpacity: 0.96,
    width: "90vw",
    top: "38vh",
    right: "-12vw",
    drift: -5,
    dur: 21,
  },
  {
    id: "mid-l3",
    src: MIST_A,
    depth: "mid",
    fromX: -58,
    fromY: 26,
    peakX: 10,
    peakY: 0,
    toX: -80,
    toY: 14,
    fromScale: 0.98,
    peakScale: 1.22,
    toScale: 1.44,
    peakOpacity: 0.96,
    width: "86vw",
    top: "56vh",
    left: "-10vw",
    drift: 5,
    dur: 20,
  },
  {
    id: "mid-r3",
    src: MIST_A,
    depth: "mid",
    fromX: 58,
    fromY: 26,
    peakX: -10,
    peakY: 0,
    toX: 80,
    toY: 14,
    fromScale: 0.98,
    peakScale: 1.22,
    toScale: 1.44,
    peakOpacity: 0.96,
    width: "86vw",
    top: "54vh",
    right: "-10vw",
    flipX: true,
    drift: -5,
    dur: 19,
  },
  {
    id: "mid-bl",
    src: MIST_C,
    depth: "mid",
    fromX: -52,
    fromY: 36,
    peakX: 8,
    peakY: 0,
    toX: -76,
    toY: 24,
    fromScale: 1.0,
    peakScale: 1.24,
    toScale: 1.48,
    peakOpacity: 0.96,
    width: "88vw",
    top: "72vh",
    left: "-8vw",
    flipY: true,
    drift: 4,
    dur: 21,
  },
  {
    id: "mid-br",
    src: MIST_B,
    depth: "mid",
    fromX: 52,
    fromY: 36,
    peakX: -8,
    peakY: 0,
    toX: 76,
    toY: 24,
    fromScale: 1.0,
    peakScale: 1.24,
    toScale: 1.48,
    peakOpacity: 0.96,
    width: "88vw",
    top: "70vh",
    right: "-8vw",
    flipY: true,
    drift: -4,
    dur: 22,
  },

  // ================= NEAR FOREGROUND WISPS (5 fast parallax layers) =================
  {
    id: "near-tl",
    src: MIST_B,
    depth: "near",
    fromX: -72,
    fromY: -10,
    peakX: 10,
    peakY: -2,
    toX: -96,
    toY: -20,
    fromScale: 1.04,
    peakScale: 1.32,
    toScale: 1.7,
    peakOpacity: 0.88,
    width: "82vw",
    top: "6vh",
    left: "-14vw",
    blur: 2,
    drift: 7,
    dur: 15,
  },
  {
    id: "near-tr",
    src: MIST_A,
    depth: "near",
    fromX: 72,
    fromY: -10,
    peakX: -10,
    peakY: -2,
    toX: 96,
    toY: -20,
    fromScale: 1.04,
    peakScale: 1.32,
    toScale: 1.7,
    peakOpacity: 0.88,
    width: "82vw",
    top: "10vh",
    right: "-14vw",
    flipX: true,
    blur: 2,
    drift: -7,
    dur: 16,
  },
  {
    id: "near-l",
    src: MIST_A,
    depth: "near",
    fromX: -78,
    fromY: 16,
    peakX: 14,
    peakY: 0,
    toX: -102,
    toY: -8,
    fromScale: 1.06,
    peakScale: 1.34,
    toScale: 1.72,
    peakOpacity: 0.9,
    width: "86vw",
    top: "32vh",
    left: "-16vw",
    blur: 2,
    drift: 7,
    dur: 15,
  },
  {
    id: "near-r",
    src: MIST_B,
    depth: "near",
    fromX: 78,
    fromY: 16,
    peakX: -14,
    peakY: 0,
    toX: 102,
    toY: -8,
    fromScale: 1.06,
    peakScale: 1.34,
    toScale: 1.72,
    peakOpacity: 0.9,
    width: "86vw",
    top: "36vh",
    right: "-16vw",
    flipX: true,
    blur: 2,
    drift: -7,
    dur: 16,
  },
  {
    id: "near-bottom",
    src: MIST_A,
    depth: "near",
    fromX: 0,
    fromY: 56,
    peakX: 0,
    peakY: 4,
    toX: 0,
    toY: 52,
    fromScale: 1.05,
    peakScale: 1.35,
    toScale: 1.68,
    peakOpacity: 0.9,
    width: "114vw",
    top: "68vh",
    left: "-7vw",
    blur: 2,
    drift: 5,
    dur: 17,
  },
];

export default function CloudTransition() {
  const anchorRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useGSAP(
    () => {
      const anchor = anchorRef.current;
      const overlay = overlayRef.current;
      if (!anchor || !overlay) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      // Living sideways drift on every cloud layer
      gsap.utils.toArray<HTMLElement>(".mist-drift", overlay).forEach((el) => {
        gsap.to(el, {
          xPercent: Number(el.dataset.drift),
          duration: Number(el.dataset.dur),
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
      });

      const heroEl = document.getElementById("top");

      const tl = gsap.timeline({
        defaults: { force3D: true },
        onUpdate: () => {
          const p = tl.progress();
          const visible = p > 0.002 && p < 0.998;
          overlay.style.visibility = visible ? "visible" : "hidden";
          if (heroEl) {
            heroEl.style.pointerEvents = p >= 0.45 ? "none" : "auto";
          }
        },
      });

      // In-place handoff: Hero (#top) dissolves gently behind the gathered cloud sea
      if (heroEl) {
        tl.fromTo(
          heroEl,
          { autoAlpha: 1 },
          { autoAlpha: 0, duration: 0.24, ease: "sine.inOut" },
          0.38,
        );
      }

      // Soft sunlit atmospheric glow (peaks gently at center, never a flat white wall)
      const veil = overlay.querySelector(".mist-veil");
      if (veil) {
        tl.fromTo(
          veil,
          { opacity: 0 },
          { opacity: 0.78, duration: 0.44, ease: "sine.inOut" },
          0.06,
        ).to(
          veil,
          { opacity: 0, duration: 0.44, ease: "sine.inOut" },
          0.54,
        );
      }

      // Depth-staggered volumetric cloud gather -> brief dreamy hold -> smooth parting to sides
      WISPS.forEach((w) => {
        const el = overlay.querySelector<HTMLElement>(`[data-wisp="${w.id}"]`);
        if (!el) return;

        const enterAt = w.depth === "far" ? 0 : w.depth === "mid" ? 0.04 : 0.08;
        const enterDur = w.depth === "far" ? 0.48 : w.depth === "mid" ? 0.45 : 0.42;
        const exitAt = w.depth === "near" ? 0.50 : w.depth === "mid" ? 0.53 : 0.56;
        const exitDur = w.depth === "near" ? 0.44 : w.depth === "mid" ? 0.45 : 0.44;

        tl.fromTo(
          el,
          {
            xPercent: w.fromX,
            yPercent: w.fromY,
            scale: w.fromScale,
            opacity: 0,
          },
          {
            xPercent: w.peakX,
            yPercent: w.peakY,
            scale: w.peakScale,
            opacity: w.peakOpacity,
            duration: enterDur,
            ease: "sine.inOut",
          },
          enterAt,
        ).to(
          el,
          {
            xPercent: w.toX,
            yPercent: w.toY,
            scale: w.toScale,
            opacity: 0,
            duration: exitDur,
            ease: "sine.inOut",
          },
          exitAt,
        );
      });

      ScrollTrigger.create({
        animation: tl,
        start: 0,
        end: () => window.innerHeight * 1.8,
        scrub: 2.2,
        invalidateOnRefresh: true,
      });
    },
    { scope: anchorRef, dependencies: [mounted] },
  );

  return (
    <div
      ref={anchorRef}
      aria-hidden="true"
      className="pointer-events-none relative z-30 w-full h-0 select-none"
    >
      {mounted &&
        createPortal(
          <div
            ref={overlayRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[35] overflow-hidden select-none"
            style={{ visibility: "hidden" }}
          >
            {/* Soft sunlit atmospheric fog glow */}
            <div
              className="mist-veil absolute inset-0 will-change-[opacity]"
              style={{
                opacity: 0,
                background:
                  "radial-gradient(ellipse 90% 78% at 50% 50%, rgba(252,254,255,0.96) 0%, rgba(242,249,255,0.86) 58%, rgba(232,244,255,0.52) 100%)",
              }}
            />

            {/* 20-layer volumetric cloud sea */}
            {WISPS.map((w) => (
              <div
                key={w.id}
                data-wisp={w.id}
                className="absolute will-change-transform"
                style={{
                  width: w.width,
                  top: w.top,
                  left: w.left,
                  right: w.right,
                  aspectRatio: "1024 / 304",
                  opacity: 0,
                }}
              >
                <div
                  className="h-full w-full"
                  style={{
                    transform:
                      w.flipX || w.flipY
                        ? `scale(${w.flipX ? -1 : 1}, ${w.flipY ? -1 : 1})`
                        : undefined,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={w.src}
                    alt=""
                    draggable={false}
                    data-drift={w.drift}
                    data-dur={w.dur}
                    className="mist-drift block h-full w-full object-fill will-change-transform"
                  />
                </div>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}

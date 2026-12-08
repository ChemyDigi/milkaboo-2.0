"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Seamless scroll-through volumetric cloud portal between the Cow Stall Hero and VideoJourney.
 * An always-opaque soft cloud ridge & mist blankets the exact 50% seam so no hard horizontal
 * cut between grass and sky ever shows, while foreground clouds zoom past and part on scroll.
 */
export default function CloudTransition() {
  const bridgeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const bridge = bridgeRef.current;
      if (!bridge) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) return;

      // Initial resting state: clouds sit right across the seam (top ~35%-55% of stage)
      gsap.set(".cloud-seam-left", { xPercent: -8, yPercent: 0, scale: 1.05, opacity: 1, force3D: true });
      gsap.set(".cloud-seam-right", { xPercent: 8, yPercent: 0, scale: 1.05, opacity: 1, force3D: true });
      gsap.set(".cloud-seam-center", { yPercent: 0, scale: 1.12, opacity: 1, force3D: true });
      gsap.set(".cloud-front-left", { xPercent: -2, yPercent: 8, scale: 0.92, opacity: 0.25, force3D: true });
      gsap.set(".cloud-front-right", { xPercent: 2, yPercent: 8, scale: 0.92, opacity: 0.25, force3D: true });
      gsap.set(".cloud-mist", { opacity: 1, scaleY: 1, force3D: true });

      const tl = gsap.timeline({
        defaults: { ease: "none", force3D: true },
      });

      // Phase 1 (0 -> 0.45): Clouds billow & swell thicker as you enter the cloud bank
      tl.to(".cloud-mist", { scaleY: 1.35, opacity: 1, duration: 0.45 }, 0)
        .to(
          ".cloud-seam-left",
          { xPercent: 4, yPercent: -8, scale: 1.38, opacity: 1, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-seam-right",
          { xPercent: -4, yPercent: -8, scale: 1.38, opacity: 1, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-seam-center",
          { yPercent: -10, scale: 1.55, opacity: 1, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-front-left",
          { xPercent: -6, yPercent: -6, scale: 1.45, opacity: 1, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-front-right",
          { xPercent: 6, yPercent: -6, scale: 1.45, opacity: 1, duration: 0.45 },
          0,
        )
        // Phase 2 (0.52 -> 1.0): After Hero has scrolled off top, fly THROUGH the clouds & part open!
        .to(".cloud-mist", { opacity: 0, duration: 0.36 }, 0.62)
        .to(
          ".cloud-seam-left",
          { xPercent: -54, yPercent: -28, scale: 1.85, opacity: 0, duration: 0.48 },
          0.52,
        )
        .to(
          ".cloud-seam-right",
          { xPercent: 54, yPercent: -28, scale: 1.85, opacity: 0, duration: 0.48 },
          0.52,
        )
        .to(
          ".cloud-seam-center",
          { yPercent: -36, scale: 2.35, opacity: 0, duration: 0.46 },
          0.54,
        )
        .to(
          ".cloud-front-left",
          { xPercent: -76, yPercent: -24, scale: 2.75, opacity: 0, duration: 0.46 },
          0.54,
        )
        .to(
          ".cloud-front-right",
          { xPercent: 76, yPercent: -24, scale: 2.75, opacity: 0, duration: 0.46 },
          0.54,
        );

      ScrollTrigger.create({
        animation: tl,
        trigger: bridge,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
        invalidateOnRefresh: true,
      });
    },
    { scope: bridgeRef },
  );

  return (
    <div
      ref={bridgeRef}
      aria-hidden="true"
      className="pointer-events-none relative z-30 w-full h-[36svh] -my-[18svh] select-none"
    >
      {/* Stage centered exactly on the Hero <-> VideoJourney horizontal seam (50% = seam) */}
      <div className="pointer-events-none absolute -inset-y-[36svh] inset-x-0 overflow-x-clip flex items-center justify-center">
        {/* Always-opaque center mist band so the horizontal seam NEVER shows through */}
        <div
          className="cloud-mist absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(242,249,255,0.65) 30%, rgba(255,255,255,1) 46%, rgba(255,255,255,1) 54%, rgba(232,245,255,0.68) 70%, rgba(255,255,255,0) 100%)",
          }}
        />

        {/* Left Seam Cloud Bank (centered vertically on the 50% seam) */}
        <div className="cloud-seam-left absolute left-[-16vw] top-1/2 -translate-y-1/2 w-[78vw] max-w-[1060px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-1.webp"
            alt=""
            fill
            priority
            sizes="78vw"
            draggable={false}
            className="object-contain"
          />
        </div>

        {/* Right Seam Cloud Bank (centered vertically on the 50% seam) */}
        <div className="cloud-seam-right absolute right-[-16vw] top-1/2 -translate-y-1/2 w-[78vw] max-w-[1060px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-2.webp"
            alt=""
            fill
            priority
            sizes="78vw"
            draggable={false}
            className="object-contain"
          />
        </div>

        {/* Center Seam Cloud Bank (centered vertically on the 50% seam) */}
        <div className="cloud-seam-center absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[92vw] max-w-[1220px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-3.webp"
            alt=""
            fill
            priority
            sizes="92vw"
            draggable={false}
            className="object-contain"
          />
        </div>

        {/* Foreground Left Fly-Through Cloud */}
        <div className="cloud-front-left absolute left-[-10vw] top-1/2 -translate-y-[44%] w-[74vw] max-w-[980px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-2.webp"
            alt=""
            fill
            sizes="74vw"
            draggable={false}
            className="object-contain -scale-x-100"
          />
        </div>

        {/* Foreground Right Fly-Through Cloud */}
        <div className="cloud-front-right absolute right-[-10vw] top-1/2 -translate-y-[44%] w-[74vw] max-w-[980px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-1.webp"
            alt=""
            fill
            sizes="74vw"
            draggable={false}
            className="object-contain -scale-x-100"
          />
        </div>
      </div>
    </div>
  );
}

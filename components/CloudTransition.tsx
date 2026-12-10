"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Rich, multi-layered scroll-through volumetric cloud bank between Hero and VideoJourney.
 * Keeps the Hero wooden cart clear at rest, blankets the transition seam with lush layered
 * cumulus puffs across the full width, then parts and glides past the camera on scroll.
 */
export default function CloudTransition() {
  const bridgeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const bridge = bridgeRef.current;
      if (!bridge) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) return;

      // Resting state: lush cloud bank spanning the seam below the cart wheels
      gsap.set(".cloud-seam-left", { xPercent: -12, yPercent: 20, scale: 0.84, opacity: 0.88, force3D: true });
      gsap.set(".cloud-seam-right", { xPercent: 12, yPercent: 20, scale: 0.84, opacity: 0.88, force3D: true });
      gsap.set(".cloud-mid-left", { xPercent: -6, yPercent: 24, scale: 0.82, opacity: 0.86, force3D: true });
      gsap.set(".cloud-mid-right", { xPercent: 6, yPercent: 24, scale: 0.82, opacity: 0.86, force3D: true });
      gsap.set(".cloud-seam-center", { yPercent: 24, scale: 0.86, opacity: 0.9, force3D: true });
      gsap.set(".cloud-lower-center", { yPercent: 34, scale: 0.8, opacity: 0.78, force3D: true });
      gsap.set(".cloud-front-left", { xPercent: -4, yPercent: 28, scale: 0.72, opacity: 0.2, force3D: true });
      gsap.set(".cloud-front-right", { xPercent: 4, yPercent: 28, scale: 0.72, opacity: 0.2, force3D: true });
      gsap.set(".cloud-front-center", { yPercent: 32, scale: 0.75, opacity: 0.15, force3D: true });
      gsap.set(".cloud-mist", { opacity: 0.2, force3D: true });

      const tl = gsap.timeline({
        defaults: { ease: "none", force3D: true },
      });

      // Phase 1 (0 -> 0.45): Clouds swell inward & thicken across the whole width
      tl.to(".cloud-mist", { opacity: 0.52, duration: 0.45 }, 0)
        .to(
          ".cloud-seam-left",
          { xPercent: -2, yPercent: 0, scale: 1.08, opacity: 0.96, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-seam-right",
          { xPercent: 2, yPercent: 0, scale: 1.08, opacity: 0.96, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-mid-left",
          { xPercent: 2, yPercent: 2, scale: 1.06, opacity: 0.95, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-mid-right",
          { xPercent: -2, yPercent: 2, scale: 1.06, opacity: 0.95, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-seam-center",
          { yPercent: 2, scale: 1.14, opacity: 0.98, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-lower-center",
          { yPercent: 8, scale: 1.1, opacity: 0.92, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-front-left",
          { xPercent: -8, yPercent: 4, scale: 1.12, opacity: 0.88, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-front-right",
          { xPercent: 8, yPercent: 4, scale: 1.12, opacity: 0.88, duration: 0.45 },
          0,
        )
        .to(
          ".cloud-front-center",
          { yPercent: 6, scale: 1.16, opacity: 0.85, duration: 0.45 },
          0,
        )
        // Phase 2 (0.45 -> 1.0): Fly through the cloud layers as they part left, right, and past camera
        .to(".cloud-mist", { opacity: 0, duration: 0.4 }, 0.55)
        .to(
          ".cloud-seam-left",
          { xPercent: -56, yPercent: -20, scale: 1.45, opacity: 0, duration: 0.55 },
          0.45,
        )
        .to(
          ".cloud-seam-right",
          { xPercent: 56, yPercent: -20, scale: 1.45, opacity: 0, duration: 0.55 },
          0.45,
        )
        .to(
          ".cloud-mid-left",
          { xPercent: -44, yPercent: -14, scale: 1.5, opacity: 0, duration: 0.52 },
          0.46,
        )
        .to(
          ".cloud-mid-right",
          { xPercent: 44, yPercent: -14, scale: 1.5, opacity: 0, duration: 0.52 },
          0.46,
        )
        .to(
          ".cloud-seam-center",
          { yPercent: -26, scale: 1.78, opacity: 0, duration: 0.52 },
          0.48,
        )
        .to(
          ".cloud-lower-center",
          { yPercent: 18, scale: 1.7, opacity: 0, duration: 0.52 },
          0.48,
        )
        .to(
          ".cloud-front-left",
          { xPercent: -76, yPercent: -16, scale: 1.95, opacity: 0, duration: 0.52 },
          0.48,
        )
        .to(
          ".cloud-front-right",
          { xPercent: 76, yPercent: -16, scale: 1.95, opacity: 0, duration: 0.52 },
          0.48,
        )
        .to(
          ".cloud-front-center",
          { yPercent: -18, scale: 2.1, opacity: 0, duration: 0.5 },
          0.5,
        );

      ScrollTrigger.create({
        animation: tl,
        trigger: bridge,
        start: "top 95%",
        end: "+=95%",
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
      className="pointer-events-none relative z-30 w-full h-0 select-none"
    >
      <div className="pointer-events-none absolute -top-[24svh] h-[44svh] inset-x-0 overflow-x-clip flex items-center justify-center">
        {/* Subtle sunlit mist */}
        <div
          className="cloud-mist absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(242,249,255,0.45) 40%, rgba(255,255,255,0.65) 55%, rgba(232,245,255,0.35) 75%, rgba(255,255,255,0) 100%)",
          }}
        />

        {/* Far Left Cloud */}
        <div className="cloud-seam-left absolute left-[-10vw] top-1/2 -translate-y-1/2 w-[50vw] max-w-[680px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-1.webp"
            alt=""
            fill
            priority
            sizes="50vw"
            draggable={false}
            className="object-contain"
          />
        </div>

        {/* Far Right Cloud */}
        <div className="cloud-seam-right absolute right-[-10vw] top-1/2 -translate-y-1/2 w-[50vw] max-w-[680px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-2.webp"
            alt=""
            fill
            priority
            sizes="50vw"
            draggable={false}
            className="object-contain"
          />
        </div>

        {/* Inner Left Bridge Cloud (fills gap between left edge and center) */}
        <div className="cloud-mid-left absolute left-[12vw] top-1/2 -translate-y-[44%] w-[44vw] max-w-[580px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-3.webp"
            alt=""
            fill
            priority
            sizes="44vw"
            draggable={false}
            className="object-contain -scale-x-100"
          />
        </div>

        {/* Inner Right Bridge Cloud (fills gap between center and right edge) */}
        <div className="cloud-mid-right absolute right-[12vw] top-1/2 -translate-y-[44%] w-[44vw] max-w-[580px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-1.webp"
            alt=""
            fill
            priority
            sizes="44vw"
            draggable={false}
            className="object-contain -scale-x-100"
          />
        </div>

        {/* Center Seam Cloud */}
        <div className="cloud-seam-center absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[54vw] max-w-[720px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-3.webp"
            alt=""
            fill
            priority
            sizes="54vw"
            draggable={false}
            className="object-contain"
          />
        </div>

        {/* Lower Sky Center Cloud (adds vertical depth into VideoJourney sky) */}
        <div className="cloud-lower-center absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-[26%] w-[52vw] max-w-[680px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-2.webp"
            alt=""
            fill
            sizes="52vw"
            draggable={false}
            className="object-contain"
          />
        </div>

        {/* Foreground Left Fly-Through Cloud */}
        <div className="cloud-front-left absolute left-[-2vw] top-1/2 -translate-y-[40%] w-[46vw] max-w-[620px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-2.webp"
            alt=""
            fill
            sizes="46vw"
            draggable={false}
            className="object-contain -scale-x-100"
          />
        </div>

        {/* Foreground Right Fly-Through Cloud */}
        <div className="cloud-front-right absolute right-[-2vw] top-1/2 -translate-y-[40%] w-[46vw] max-w-[620px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-1.webp"
            alt=""
            fill
            sizes="46vw"
            draggable={false}
            className="object-contain -scale-x-100"
          />
        </div>

        {/* Foreground Center Fly-Through Cloud */}
        <div className="cloud-front-center absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-[38%] w-[48vw] max-w-[640px] aspect-[900/440] will-change-transform">
          <Image
            src="/images/clouds/cloud-1.webp"
            alt=""
            fill
            sizes="48vw"
            draggable={false}
            className="object-contain"
          />
        </div>
      </div>
    </div>
  );
}

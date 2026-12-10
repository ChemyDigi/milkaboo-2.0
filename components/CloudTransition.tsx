"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * In-flow seamless Studio-Ghibli panoramic white cloud horizon sitting directly over
 * the alpha-blended join between <Hero /> and <VideoJourney />.
 *
 * - Both sections blend smoothly into each other behind the cloud belt (zero hard cut line).
 * - The double-sided snowy-white cloud belt hides the transition join completely while its
 *   U-shaped center valley keeps both the Hero wooden cart wheels above and the VideoJourney
 *   cow below unobstructed.
 * - Gentle scroll parallax parts the left & right cloud wings outward as you scroll into VideoJourney.
 */
export default function CloudTransition() {
  const anchorRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const anchor = anchorRef.current;
      if (!anchor) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) return;

      gsap.set(".seam-belt-main", { yPercent: 0, scale: 1.04, force3D: true });
      gsap.set(".seam-wing-left", { xPercent: 0, yPercent: 4, scale: 1, opacity: 0.9, force3D: true });
      gsap.set(".seam-wing-right", { xPercent: 0, yPercent: 4, scale: 1, opacity: 0.9, force3D: true });

      const tl = gsap.timeline({
        defaults: { ease: "none", force3D: true },
      });

      tl.to(".seam-belt-main", { yPercent: -10, scale: 1.16, duration: 1 }, 0)
        .to(".seam-wing-left", { xPercent: -24, yPercent: -8, scale: 1.22, opacity: 0.35, duration: 1 }, 0)
        .to(".seam-wing-right", { xPercent: 24, yPercent: -8, scale: 1.22, opacity: 0.35, duration: 1 }, 0);

      ScrollTrigger.create({
        animation: tl,
        trigger: anchor,
        start: "top bottom",
        end: "top top",
        scrub: true,
        invalidateOnRefresh: true,
      });
    },
    { scope: anchorRef },
  );

  return (
    <div
      ref={anchorRef}
      aria-hidden="true"
      className="pointer-events-none relative z-30 w-full h-0 select-none"
    >
      {/* Centered over the 14svh feathered overlap (-7svh = exact center of the Hero/VideoJourney blend) */}
      <div className="pointer-events-none absolute -top-[25svh] h-[36svh] inset-x-0 overflow-x-clip flex items-center justify-center">
        {/* Seamless Panoramic Double-Sided Snowy-White Cloud Belt */}
        <div className="seam-belt-main relative w-[112vw] min-w-[960px] h-full will-change-transform">
          <Image
            src="/images/clouds/cloud-seam-belt.webp"
            alt=""
            fill
            priority
            unoptimized
            sizes="112vw"
            draggable={false}
            className="object-fill"
          />
        </div>

        {/* Left Parallax Cloud Wing (gently parts outward as you scroll down) */}
        <div className="seam-wing-left absolute left-[-8vw] top-[4%] w-[44vw] h-[88%] will-change-transform">
          <Image
            src="/images/clouds/cloud-wing-left.webp"
            alt=""
            fill
            priority
            sizes="44vw"
            draggable={false}
            className="object-contain object-left"
          />
        </div>

        {/* Right Parallax Cloud Wing (gently parts outward as you scroll down) */}
        <div className="seam-wing-right absolute right-[-8vw] top-[4%] w-[44vw] h-[88%] will-change-transform">
          <Image
            src="/images/clouds/cloud-wing-right.webp"
            alt=""
            fill
            priority
            sizes="44vw"
            draggable={false}
            className="object-contain object-right"
          />
        </div>
      </div>
    </div>
  );
}

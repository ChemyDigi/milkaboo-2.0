import Image from "next/image";
import PhilosophyCard from "./PhilosophyCard";

/** Section 04: Our Philosophy with dreamy milky-cloudy atmosphere and 3D card icons. */
export default function AboutPhilosophy() {
  return (
    <section className="about-philosophy" aria-labelledby="about-philosophy-heading">
      {/* Smooth milky & cloudy atmospheric backdrop */}
      <div className="about-philosophy__atmosphere" aria-hidden="true">
        <div className="about-philosophy__milk-glow about-philosophy__milk-glow--left about-anim-float" />
        <div className="about-philosophy__milk-glow about-philosophy__milk-glow--right about-anim-sway" />

        {/* Soft puffy cloud cluster on the left */}
        <svg
          className="about-philosophy__cloud about-philosophy__cloud--left about-anim-float"
          viewBox="0 0 380 200"
          fill="none"
        >
          <defs>
            <filter id="phil-cloud-soft-l" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
            <linearGradient id="phil-cloud-grad-l" x1="0" y1="20" x2="0" y2="190" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#eaf4ff" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <g filter="url(#phil-cloud-soft-l)">
            <path
              d="M28,142 C18,112 44,86 76,92 C92,54 144,44 176,72 C202,52 246,58 264,88 C298,84 334,108 328,142 C324,166 294,174 260,174 L68,174 C40,174 32,158 28,142 Z"
              fill="url(#phil-cloud-grad-l)"
            />
          </g>
        </svg>

        {/* Soft puffy cloud cluster on the right */}
        <svg
          className="about-philosophy__cloud about-philosophy__cloud--right about-anim-sway"
          viewBox="0 0 380 200"
          fill="none"
        >
          <defs>
            <filter id="phil-cloud-soft-r" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
            <linearGradient id="phil-cloud-grad-r" x1="0" y1="20" x2="0" y2="190" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#f2e8fc" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <g filter="url(#phil-cloud-soft-r)">
            <path
              d="M44,142 C36,110 64,84 98,90 C118,48 176,42 208,74 C236,56 278,66 294,96 C326,94 352,116 346,144 C342,166 314,174 282,174 L86,174 C58,174 48,158 44,142 Z"
              fill="url(#phil-cloud-grad-r)"
            />
          </g>
        </svg>

        {/* Subtle floating doodles & milk pearls in the clouds */}
        <Image
          src="/images/about/doodle-heart-burst-sm.png"
          alt=""
          width={56}
          height={66}
          unoptimized
          className="about-philosophy__doodle-float about-philosophy__doodle-float--right about-anim-float"
        />
        <Image
          src="/images/about/doodle-heart-sm.png"
          alt=""
          width={36}
          height={48}
          unoptimized
          className="about-philosophy__doodle-float about-philosophy__doodle-float--left about-anim-sway"
        />
        <span className="about-philosophy__milk-drop about-philosophy__milk-drop--1 about-anim-float" />
        <span className="about-philosophy__milk-drop about-philosophy__milk-drop--2 about-anim-sway" />
        <span className="about-philosophy__milk-drop about-philosophy__milk-drop--3 about-anim-float" />
      </div>

      <div className="about-container relative z-[2]">
        <div className="about-philosophy__header about-reveal">
          <div className="about-philosophy__title-wrap">
            <h2 id="about-philosophy-heading" className="about-heading about-philosophy__title">
              More Than Just a Drink
            </h2>
          </div>

          <p className="about-philosophy__subtitle">
            At Milkaboo, we believe in spreading joy, goodness, and a little bit of magic in every
            cup.
          </p>
        </div>

        <div className="about-philosophy__grid">
          <PhilosophyCard
            variant="cream"
            iconBg="green"
            title="Fresh Ingredients"
            description="Only the best, for a healthier you!"
            icon={
              <Image
                src="/images/about/card-leaves.png"
                alt=""
                width={50}
                height={50}
                unoptimized
                className="object-contain"
              />
            }
          />

          <PhilosophyCard
            variant="sky"
            iconBg="purple"
            title="Delicious Creations"
            description="Unique flavours for every mood!"
            icon={
              <Image
                src="/images/about/card-cow.png"
                alt=""
                width={54}
                height={54}
                unoptimized
                className="object-contain"
              />
            }
          />

          <PhilosophyCard
            variant="pink"
            iconBg="pink"
            title="Pure Happiness"
            description="Because you deserve more joy!"
            icon={
              <Image
                src="/images/about/card-heart.png"
                alt=""
                width={44}
                height={44}
                unoptimized
                className="object-contain"
              />
            }
          />
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import heroSceneImg from "../../public/images/about/hero-scene.jpg";

/** Section 02: Seamless full-bleed cloudy panoramic Hero section matching the visual reference. */
export default function AboutHero() {
  return (
    <section className="about-hero" aria-labelledby="about-hero-heading">
      {/* Desktop & Tablet Seamless Full-Bleed Panoramic Cloudy Scene */}
      <div className="about-hero__scene-bg" aria-hidden="true">
        <Image
          src={heroSceneImg}
          alt=""
          fill
          priority
          quality={95}
          className="about-hero__scene-img"
          sizes="100vw"
        />
      </div>

      {/* Subtle ambient drifting cloud accents for extra depth and smoothness */}
      <div
        className="about-hero__ambient-cloud about-hero__ambient-cloud--left about-anim-float"
        aria-hidden="true"
      />
      <div
        className="about-hero__ambient-cloud about-hero__ambient-cloud--right about-anim-sway"
        aria-hidden="true"
      />

      {/* Main Hero Content & Floating Hearts */}
      <div className="about-container about-hero__inner">
        <div className="about-hero__grid">
          <div className="about-hero__content about-reveal">
            <h1 id="about-hero-heading" className="about-heading about-hero__title">
              About
              <br />
              Milkaboo
            </h1>

            <p className="about-hero__subtitle">
              A little world of joy,
              <br />
              one sip at a time!
            </p>

            {/* Gentle upward-curving lavender arch matching reference */}
            <svg
              className="about-hero__swoosh"
              viewBox="0 0 120 18"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M6 13Q60 3 114 13"
                stroke="currentColor"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Right side spacer + floating hand-painted pink hearts near the cow mascot */}
          <div className="about-hero__mascot-zone" aria-hidden="true">
            <Image
              src="/images/about/doodle-heart-lg.png"
              alt=""
              width={56}
              height={54}
              unoptimized
              className="about-hero__heart about-hero__heart--upper about-anim-float"
            />
            <Image
              src="/images/about/doodle-heart-sm.png"
              alt=""
              width={40}
              height={54}
              unoptimized
              className="about-hero__heart about-hero__heart--lower about-anim-sway"
            />
          </div>
        </div>
      </div>

      {/* Mobile-only seamless panoramic cow + milk splash scene below the copy */}
      <div className="about-hero__mobile-scene">
        <Image
          src="/images/about/doodle-heart-lg.png"
          alt=""
          width={42}
          height={40}
          unoptimized
          aria-hidden="true"
          className="about-hero__mobile-heart about-hero__mobile-heart--1 about-anim-float"
        />
        <Image
          src="/images/about/doodle-heart-sm.png"
          alt=""
          width={32}
          height={44}
          unoptimized
          aria-hidden="true"
          className="about-hero__mobile-heart about-hero__mobile-heart--2 about-anim-sway"
        />
        <Image
          src={heroSceneImg}
          alt="Cute Milkaboo cow mascot winking beside a pink Rose Milkaboo bubble tea cup on a magical cloudy hill"
          priority
          quality={92}
          className="about-hero__mobile-scene-img"
          sizes="100vw"
        />
      </div>

      {/* Soft white fade blending the bottom milk splash seamlessly into Our Story */}
      <div className="about-hero__bottom-fade" aria-hidden="true" />
    </section>
  );
}

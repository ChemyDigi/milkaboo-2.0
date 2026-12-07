import Image from "next/image";
import { SparkleIcon, HeartOutlineIcon } from "./AboutIcons";
import AboutNav from "./AboutNav";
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

      {/* Top Navigation (Section 01) */}
      <AboutNav />

      {/* Main Hero Content & Floating Hearts */}
      <div className="about-container about-hero__inner">
        <div className="about-hero__grid">
          <div className="about-hero__content about-reveal">
            <span className="about-badge about-badge--cream about-hero__badge">
              <SparkleIcon size={14} className="text-[#f3be46]" />
              <span>A Peek Into Our World</span>
              <SparkleIcon size={14} className="text-[#f3be46]" />
            </span>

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

          {/* Right side spacer + floating purple outline hearts near the cow mascot */}
          <div className="about-hero__mascot-zone" aria-hidden="true">
            <HeartOutlineIcon
              size={30}
              className="about-hero__heart about-hero__heart--upper about-anim-float"
            />
            <HeartOutlineIcon
              size={34}
              className="about-hero__heart about-hero__heart--lower about-anim-sway"
            />
          </div>
        </div>
      </div>

      {/* Mobile-only seamless panoramic cow + milk splash scene below the copy */}
      <div className="about-hero__mobile-scene">
        <HeartOutlineIcon
          size={24}
          className="about-hero__mobile-heart about-hero__mobile-heart--1 about-anim-float"
        />
        <HeartOutlineIcon
          size={28}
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

      {/* Smooth organic curve blending the bottom milk splash seamlessly into Our Story */}
      <svg
        className="about-hero__bottom-blend"
        viewBox="0 0 1440 56"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,22 C240,54 480,4 720,26 C960,48 1200,8 1440,28 L1440,56 L0,56 Z"
          fill="currentColor"
        />
      </svg>
    </section>
  );
}

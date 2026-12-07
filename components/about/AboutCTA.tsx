import Image from "next/image";
import Link from "next/link";
import ctaBgImg from "../../public/images/about/cta-bg.jpg";

const CTA_WAVE_PATH =
  "M-20,96 C120,24 270,38 440,74 C600,108 750,36 930,66 C1110,96 1280,28 1460,72 L1460,446 L-20,446 Z";

/** Section 05: Wavy sky-blue Final CTA section with smooth pop-out cow mascot (no footer). */
export default function AboutCTA() {
  return (
    <section className="about-cta" aria-labelledby="about-cta-heading">
      <div className="about-cta__stage about-reveal">
        {/* Wavy organic banner clipped to the mushroom & meadow background */}
        <svg
          className="about-cta__bg-svg"
          viewBox="0 0 1440 460"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id="about-cta-wave-clip">
              <path d={CTA_WAVE_PATH} />
            </clipPath>
            <linearGradient
              id="about-cta-halo"
              x1="0"
              y1="0"
              x2="1440"
              y2="300"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#cbe6ff" />
              <stop offset="65%" stopColor="#dceeff" />
              <stop offset="100%" stopColor="#eaf5ff" />
            </linearGradient>
          </defs>

          {/* Outer pale-blue halo rim */}
          <path
            d={CTA_WAVE_PATH}
            fill="url(#about-cta-halo)"
            stroke="url(#about-cta-halo)"
            strokeWidth="20"
            strokeLinejoin="round"
            transform="translate(-4 -8)"
          />

          {/* Background image clipped cleanly inside the wavy banner shape */}
          <image
            href={ctaBgImg.src}
            x="0"
            y="0"
            width="1440"
            height="460"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#about-cta-wave-clip)"
          />
        </svg>

        {/* Mobile-only background image inside the rounded card */}
        <Image
          src={ctaBgImg}
          alt=""
          fill
          className="about-cta__mobile-bg"
          sizes="100vw"
          aria-hidden="true"
        />

        {/* Left CTA Content + Right Spacer */}
        <div className="about-container about-cta__inner">
          <div className="about-cta__grid">
            <div className="about-cta__content">
              <h2 id="about-cta-heading" className="about-heading about-cta__title">
                Join the Milkaboo
                <br />
                Adventure!
              </h2>

              <p className="about-cta__desc">
                Explore our menu and find your favourite drink.
              </p>

              <Link href="/menu" className="about-btn-primary about-cta__btn">
                Explore the Menu <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="about-cta__visual" aria-hidden="true" />
          </div>
        </div>

        {/* Right-side pop-out cow mascot overlay */}
        <div className="about-cta__mascot-overlay">
          <Image
            src="/images/about/doodle-burst-yellow.png"
            alt=""
            width={68}
            height={45}
            unoptimized
            aria-hidden="true"
            className="about-cta__burst about-anim-sway"
          />

          <Image
            src="/images/about/cta-cow-cutout.png?v=3"
            alt="Joyful Milkaboo cow mascot hugging a pink Milkaboo bubble tea cup"
            width={400}
            height={496}
            unoptimized
            priority
            className="about-cta__cow-cutout"
          />
        </div>

        {/* Smooth bottom white wave fade blending the cow base & meadow into pure white */}
        <div className="about-cta__bottom-fade" aria-hidden="true" />
      </div>
    </section>
  );
}

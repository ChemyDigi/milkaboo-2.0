import Image from "next/image";
import { HeartFilledIcon, HeartOutlineIcon } from "./AboutIcons";

/** Section 03: Our Story split layout with organic fantasy illustration and story copy. */
export default function AboutStory() {
  return (
    <section className="about-story" aria-labelledby="about-story-heading">
      <div className="about-container">
        <div className="about-story__grid">
          <div className="about-story__media about-reveal">
            <svg
              className="about-story__doodle-sun about-anim-sway"
              viewBox="0 0 48 48"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M14 28L6 20M22 18L20 6M32 22L42 14"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>

            <div className="about-story__frame">
              <Image
                src="/images/about/story-world.jpg"
                alt="Milkaboo cow mascot with a backpack exploring a magical waterfall, bridge, and castle"
                fill
                className="about-story__image"
                sizes="(max-width: 768px) 92vw, 560px"
              />
            </div>
          </div>

          <div className="about-story__content about-reveal">
            <span className="about-badge about-badge--pink">
              <span>Our Story</span>
              <HeartFilledIcon size={14} className="text-white" />
            </span>

            <h2 id="about-story-heading" className="about-heading about-story__title">
              From a Dream
              <br />
              to Milkaboo
            </h2>

            <HeartOutlineIcon
              size={36}
              className="about-story__doodle-heart about-anim-float"
            />

            <div className="about-story__text">
              <p>
                Milkaboo was born from a simple idea — to bring happiness in every sip. Inspired
                by childhood joy and the love for milk, we created a magical drink experience for
                everyone.
              </p>
              <p>
                A place where taste meets imagination, and every cup feels like a little adventure!
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

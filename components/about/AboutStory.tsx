import { SparkleIcon } from "./AboutIcons";
import storyWorldImg from "../../public/images/about/story-world.jpg";

const STORY_BLOB_PATH =
  "M148,26 C206,12 248,54 316,56 C382,58 438,24 490,56 C534,84 544,142 520,192 C502,230 546,282 526,338 C504,398 426,412 344,404 C264,396 226,416 144,408 C64,400 22,354 24,284 C26,226 52,202 36,144 C18,80 86,40 148,26 Z";

/** Section 03: Our Story split layout with organic scalloped cloud-blob illustration and story copy. */
export default function AboutStory() {
  return (
    <section className="about-story" aria-labelledby="about-story-heading">
      <div className="about-container">
        <div className="about-story__grid">
          <div className="about-story__media about-reveal">
            {/* Three chunky golden-yellow burst wedges at top-left */}
            <svg
              className="about-story__doodle-sun about-anim-sway"
              viewBox="0 0 58 58"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M19 42C14 39 5 34 4 29C3 25 9 25 13 30C17 34 21 39 19 42Z"
                fill="#f6d55c"
              />
              <path
                d="M31 31C27 25 22 14 25 9C28 5 33 8 34 14C35 20 34 28 31 31Z"
                fill="#f6d55c"
              />
              <path
                d="M44 29C43 24 45 14 50 11C54 9 56 14 53 19C50 24 46 29 44 29Z"
                fill="#f6d55c"
              />
            </svg>

            <svg
              className="about-story__blob-svg"
              viewBox="0 0 560 430"
              role="img"
              aria-label="Milkaboo cow mascot with a backpack exploring a magical waterfall, bridge, and castle"
            >
              <defs>
                <clipPath id="about-story-blob-clip">
                  <path d={STORY_BLOB_PATH} />
                </clipPath>
              </defs>

              <path
                d={STORY_BLOB_PATH}
                fill="#dfd1f6"
                stroke="#dfd1f6"
                strokeWidth="18"
                strokeLinejoin="round"
              />

              <image
                href={storyWorldImg.src}
                x="0"
                y="0"
                width="560"
                height="430"
                preserveAspectRatio="xMidYMid slice"
                clipPath="url(#about-story-blob-clip)"
              />
            </svg>
          </div>

          <div className="about-story__content about-reveal">
            <span className="about-badge about-badge--pink">
              <span>Our Story</span>
              <SparkleIcon size={13} className="text-[#f39e5a]" />
            </span>

            <h2 id="about-story-heading" className="about-heading about-story__title">
              From a Dream
              <br />
              to Milkaboo
            </h2>

            {/* Hand-drawn pink outline heart with three sky-blue burst dashes */}
            <svg
              className="about-story__doodle-heart about-anim-float"
              viewBox="0 0 68 48"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M21 37C21 37 7 27.6 7 17.5C7 12.6 10.8 9 15.2 9C18.1 9 20 10.5 21 12.4C22 10.5 23.9 9 26.8 9C31.2 9 35 12.6 35 17.5C35 27.6 21 37 21 37Z"
                stroke="#f25ca2"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M46 13L55 8M48 23L59 23M45 32L54 37"
                stroke="#68b5f6"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>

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

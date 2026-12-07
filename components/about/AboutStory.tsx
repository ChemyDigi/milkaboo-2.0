import Image from "next/image";
import storyWorldImg from "../../public/images/about/story-world.jpg";
import StoryVoicePlayer from "./StoryVoicePlayer";

const STORY_BLOB_PATH =
  "M148,26 C206,12 248,54 316,56 C382,58 438,24 490,56 C534,84 544,142 520,192 C502,230 546,282 526,338 C504,398 426,412 344,404 C264,396 226,416 144,408 C64,400 22,354 24,284 C26,226 52,202 36,144 C18,80 86,40 148,26 Z";

/** Section 03: Our Story split layout with organic scalloped cloud-blob illustration and story copy. */
export default function AboutStory() {
  return (
    <section className="about-story" aria-labelledby="about-story-heading">
      <div className="about-container">
        <div className="about-story__grid">
          <div className="about-story__media about-reveal">
            <Image
              src="/images/about/doodle-burst-yellow.png"
              alt=""
              width={66}
              height={44}
              unoptimized
              aria-hidden="true"
              className="about-story__doodle-sun about-anim-sway"
            />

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
            <h2 id="about-story-heading" className="about-heading about-story__title">
              From a Dream
              <br />
              to Milkaboo
            </h2>

            <Image
              src="/images/about/doodle-heart-burst-lg.png"
              alt=""
              width={86}
              height={60}
              unoptimized
              aria-hidden="true"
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

            <StoryVoicePlayer />
          </div>
        </div>
      </div>
    </section>
  );
}

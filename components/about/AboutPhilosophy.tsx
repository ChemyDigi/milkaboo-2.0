import Image from "next/image";
import { LeafPairIcon, HeartFilledIcon, SparkleIcon } from "./AboutIcons";
import PhilosophyCard from "./PhilosophyCard";

/** Section 04: Our Philosophy centered header and three pastel feature cards. */
export default function AboutPhilosophy() {
  return (
    <section className="about-philosophy" aria-labelledby="about-philosophy-heading">
      <div className="about-container">
        <div className="about-philosophy__header about-reveal">
          <span className="about-badge about-badge--lavender">
            <SparkleIcon size={14} className="text-[#f0b429]" />
            <span>Our Philosophy</span>
            <SparkleIcon size={14} className="text-[#f0b429]" />
          </span>

          <div className="about-philosophy__title-wrap">
            <svg
              className="about-philosophy__splash about-philosophy__splash--left"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M24 8C19 9 14 11 10 14M22 18C16 18 11 19 6 21M24 25C20 25 16 26 13 28"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>

            <h2 id="about-philosophy-heading" className="about-heading about-philosophy__title">
              More Than Just a Drink
            </h2>

            <svg
              className="about-philosophy__splash about-philosophy__splash--right"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M24 8C19 9 14 11 10 14M22 18C16 18 11 19 6 21M24 25C20 25 16 26 13 28"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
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
            icon={<LeafPairIcon size={30} />}
          />

          <PhilosophyCard
            variant="lavender"
            iconBg="purple"
            title="Delicious Creations"
            description="Unique flavours for every mood!"
            icon={
              <Image
                src="/images/cow_head_cutout.png"
                alt=""
                width={42}
                height={42}
                className="object-contain"
              />
            }
          />

          <PhilosophyCard
            variant="pink"
            iconBg="pink"
            title="Pure Happiness"
            description="Because you deserve more joy!"
            icon={<HeartFilledIcon size={26} className="text-[#ff4d94]" />}
          />
        </div>
      </div>
    </section>
  );
}

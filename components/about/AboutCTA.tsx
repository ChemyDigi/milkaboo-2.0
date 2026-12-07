import Image from "next/image";
import Link from "next/link";
import { SparkleIcon } from "./AboutIcons";
import ctaCowImg from "../../public/images/about/cta-cow.jpg";

/** Section 05: Final CTA section (the last section of the About page; no footer). */
export default function AboutCTA() {
  return (
    <section className="about-cta" aria-labelledby="about-cta-heading">
      <div className="about-container">
        <div className="about-cta__card about-reveal">
          <div className="about-cta__blob about-cta__blob--1" aria-hidden="true" />
          <div className="about-cta__blob about-cta__blob--2" aria-hidden="true" />

          <div className="about-cta__grid">
            <div className="about-cta__content">
              <h2 id="about-cta-heading" className="about-heading about-cta__title">
                Join the Milkaboo Adventure!
              </h2>

              <p className="about-cta__desc">
                Explore our menu and find your favourite drink.
              </p>

              <Link href="/menu" className="about-btn-primary">
                Explore the Menu <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="about-cta__visual">
              <SparkleIcon
                size={32}
                className="about-cta__sparkle about-anim-sway"
              />
              <div className="about-cta__image-frame">
                <Image
                  src={ctaCowImg}
                  alt="Smiling Milkaboo cow mascot hugging a pink strawberry bubble tea cup"
                  fill
                  className="about-cta__image"
                  sizes="(max-width: 768px) 90vw, 464px"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

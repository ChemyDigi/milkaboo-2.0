import Image from "next/image";
import Link from "next/link";
import type { StorybookSpread } from "./storybookData";

interface IllustrationPageProps {
  spread: StorybookSpread;
  canGoPrev?: boolean;
  onCornerClick?: () => void;
}

/** Left storybook page: full-bleed warm-framed 3D Milkaboo illustration with paper crease lighting. */
export function IllustrationPage({
  spread,
  canGoPrev = false,
  onCornerClick,
}: IllustrationPageProps) {
  return (
    <div className="sb-page sb-page--left">
      <div className="sb-page__paper-grain" aria-hidden="true" />
      <div className="sb-page__art-frame">
        <Image
          src={spread.illustration}
          alt={spread.illustrationAlt}
          fill
          className="sb-page__art-img"
          sizes="(max-width: 768px) 92vw, 480px"
          draggable={false}
        />
        <div className="sb-page__art-vignette" aria-hidden="true" />
      </div>

      <span className="sb-page__num sb-page__num--left" aria-hidden="true">
        {spread.pageNumberLeft}
      </span>

      {/* Spine crease shadow on inner-right edge */}
      <div className="sb-page__spine-shadow sb-page__spine-shadow--left" aria-hidden="true" />

      {canGoPrev && onCornerClick && (
        <button
          type="button"
          className="sb-corner sb-corner--left"
          onClick={(e) => {
            e.stopPropagation();
            onCornerClick();
          }}
          aria-label="Turn to previous page"
          title="Previous page"
        />
      )}
    </div>
  );
}

interface TextPageProps {
  spread: StorybookSpread;
  canGoNext?: boolean;
  onCornerClick?: () => void;
}

/** Right storybook page: warm cream parchment, playful storybook heading, copy, heart flourish, and Page 4 CTA. */
export function TextPage({ spread, canGoNext = false, onCornerClick }: TextPageProps) {
  return (
    <div className="sb-page sb-page--right">
      <div className="sb-page__paper-grain" aria-hidden="true" />

      {/* Spine crease shadow on inner-left edge */}
      <div className="sb-page__spine-shadow sb-page__spine-shadow--right" aria-hidden="true" />

      <div className="sb-page__text-inner">
        <div className="sb-page__chapter-row">
          <span className="sb-page__chapter">{spread.chapter}</span>
          {/* Hand-drawn brown heart doodle matching reference */}
          <svg
            className="sb-page__doodle"
            width="34"
            height="28"
            viewBox="0 0 38 32"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M15 24C15 24 5 17.8 5 11.4C5 8.1 7.6 5.8 10.6 5.8C12.5 5.8 13.8 6.8 15 8.2C16.2 6.8 17.5 5.8 19.4 5.8C22.4 5.8 25 8.1 25 11.4C25 17.8 15 24 15 24Z"
              stroke="#7b4628"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M29 7L34 4M30 14L36 14M28 20L33 23"
              stroke="#b67d56"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h3 className="sb-page__title">{spread.title}</h3>
        <p className="sb-page__body">{spread.text}</p>

        {spread.hasCta ? (
          <div className="sb-page__cta-wrap">
            <Link
              href="/menu"
              className="sb-page__cta-btn"
              onClick={(e) => e.stopPropagation()}
            >
              Explore Our Menu <span aria-hidden="true">→</span>
            </Link>
          </div>
        ) : null}

        {/* Ornamental storybook heart divider */}
        <div className="sb-page__ornament" aria-hidden="true">
          <svg width="150" height="18" viewBox="0 0 150 18" fill="none">
            <path
              d="M4 9C24 13 42 5 60 9"
              stroke="#a87654"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M75 14C75 14 68.5 9.8 68.5 6.4C68.5 4.5 70 3.2 71.7 3.2C73 3.2 74.1 3.9 75 5C75.9 3.9 77 3.2 78.3 3.2C80 3.2 81.5 4.5 81.5 6.4C81.5 9.8 75 14 75 14Z"
              fill="#8d5536"
            />
            <path
              d="M90 9C108 5 126 13 146 9"
              stroke="#a87654"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      <span className="sb-page__num sb-page__num--right" aria-hidden="true">
        {spread.pageNumberRight}
      </span>

      {canGoNext && onCornerClick && (
        <button
          type="button"
          className="sb-corner sb-corner--right"
          onClick={(e) => {
            e.stopPropagation();
            onCornerClick();
          }}
          aria-label="Turn to next page"
          title="Next page"
        />
      )}
    </div>
  );
}

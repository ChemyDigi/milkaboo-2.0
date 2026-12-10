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
      <div className="sb-page__safe sb-page__safe--left">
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
          <span className="sb-page__num sb-page__num--left" aria-hidden="true">
            {spread.pageNumberLeft}
          </span>
        </div>
      </div>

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
      <div className="sb-page__safe sb-page__safe--right">
        <div className="sb-page__text-inner">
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
        ) : (
          /* Ornamental storybook heart divider */
          <div className="sb-page__ornament" aria-hidden="true">
            <svg width="136" height="16" viewBox="0 0 150 18" fill="none">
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
        )}
      </div>

        <span className="sb-page__num sb-page__num--right" aria-hidden="true">
          {spread.pageNumberRight}
        </span>
      </div>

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

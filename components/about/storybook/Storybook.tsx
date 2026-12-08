"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { STORYBOOK_SPREADS } from "./storybookData";
import { IllustrationPage, TextPage } from "./StorybookPage";

interface StorybookProps {
  isOpen: boolean;
  currentSpread: number;
  onOpenBook: () => void;
  onGoNext: () => void;
  onGoPrev: () => void;
}

interface DragState {
  sheetIndex: number; // 0..2 corresponds to sheet flipping between spread i and i+1
  direction: "next" | "prev";
  startX: number;
  width: number;
  angle: number; // 0 to -180
}

/**
 * Interactive 3D hardcover storybook with:
 * - Closed-to-open hardcover animation on scroll or click
 * - Real double-sided 3D flipping paper sheets (rotateY 0deg -> -180deg)
 * - Clickable pages, hover-peel corners, pointer drag-to-flip scrubbing, and mobile swipe
 */
export default function Storybook({
  isOpen,
  currentSpread,
  onOpenBook,
  onGoNext,
  onGoPrev,
}: StorybookProps) {
  const bookRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const [mobileFlipDir, setMobileFlipDir] = useState<"next" | "prev" | null>(null);

  const totalSpreads = STORYBOOK_SPREADS.length;
  // Number of inner flippable double-sided sheets (3 sheets for 4 spreads)
  const innerSheetCount = totalSpreads - 1;

  // Trigger brief 3D flip animation class on mobile whenever spread changes
  const prevSpreadRef = useRef(currentSpread);
  useEffect(() => {
    if (prevSpreadRef.current !== currentSpread) {
      const dir = currentSpread > prevSpreadRef.current ? "next" : "prev";
      prevSpreadRef.current = currentSpread;
      const frame = window.requestAnimationFrame(() => setMobileFlipDir(dir));
      const t = window.setTimeout(() => setMobileFlipDir(null), 460);
      return () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(t);
      };
    }
  }, [currentSpread]);

  // Pointer drag-to-flip on desktop 3D book
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isOpen) return;
      // Ignore clicks on links or buttons so CTA & corner buttons work cleanly
      const target = e.target as HTMLElement;
      if (target.closest("a, button")) return;

      const rect = bookRef.current?.getBoundingClientRect();
      if (!rect) return;

      const relX = e.clientX - rect.left;
      const isRightHalf = relX >= rect.width / 2;

      if (isRightHalf && currentSpread < totalSpreads - 1) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({
          sheetIndex: currentSpread,
          direction: "next",
          startX: e.clientX,
          width: rect.width / 2,
          angle: 0,
        });
      } else if (!isRightHalf && currentSpread > 0) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({
          sheetIndex: currentSpread - 1,
          direction: "prev",
          startX: e.clientX,
          width: rect.width / 2,
          angle: -180,
        });
      }
    },
    [isOpen, currentSpread, totalSpreads],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      const ratio = Math.max(-1, Math.min(1, dx / Math.max(140, drag.width * 0.85)));

      let nextAngle = drag.angle;
      if (drag.direction === "next") {
        // Dragging left turns 0 -> -180
        const progress = Math.max(0, Math.min(1, -ratio));
        nextAngle = -progress * 180;
      } else {
        // Dragging right turns -180 -> 0
        const progress = Math.max(0, Math.min(1, ratio));
        nextAngle = -180 + progress * 180;
      }
      setDrag((prev) => (prev ? { ...prev, angle: nextAngle } : null));
    },
    [drag],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!drag) return;
      const moved = Math.abs(e.clientX - drag.startX);

      // Treat tiny movement as a click-to-flip, or complete drag if past 35%
      if (drag.direction === "next") {
        if (moved < 10 || drag.angle <= -55) {
          onGoNext();
        }
      } else {
        if (moved < 10 || drag.angle >= -125) {
          onGoPrev();
        }
      }
      setDrag(null);
    },
    [drag, onGoNext, onGoPrev],
  );

  // Mobile touch swipe handler
  const handleMobileTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleMobileTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (dx < -45 && currentSpread < totalSpreads - 1) {
      onGoNext();
    } else if (dx > 45 && currentSpread > 0) {
      onGoPrev();
    }
  };

  const activeSpread = STORYBOOK_SPREADS[currentSpread];

  return (
    <div className="sb-stage">
      {/* ================= DESKTOP & TABLET 3D OPEN BOOK ================= */}
      <div
        ref={bookRef}
        className={`sb-book ${isOpen ? "is-open" : "is-closed"} ${drag ? "is-dragging" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDrag(null)}
        role="region"
        aria-label="Interactive Milkaboo 3D Storybook"
      >
        {/* Hardcover green back board + stacked paper edge depth */}
        <div className="sb-board sb-board--left" aria-hidden="true" />
        <div className="sb-board sb-board--right" aria-hidden="true" />
        <div className="sb-stack sb-stack--left" aria-hidden="true" />
        <div className="sb-stack sb-stack--right" aria-hidden="true" />

        {/* Center spine groove & purple satin ribbon bookmark */}
        <div className="sb-spine" aria-hidden="true" />
        <div className="sb-ribbon" aria-hidden="true" />

        {/* Static Right Base: Last Spread (Page 4) Text Page */}
        <div className="sb-base-right">
          <TextPage spread={STORYBOOK_SPREADS[totalSpreads - 1]} canGoNext={false} />
        </div>

        {/* Flippable Inner Paper Sheets (3 double-sided sheets for 4 spreads) */}
        {Array.from({ length: innerSheetCount }).map((_, idx) => {
          const isFlipped = isOpen && currentSpread > idx;
          const isDraggingThis = drag?.sheetIndex === idx;
          const isActiveRightPage = isOpen && idx === currentSpread && !isDraggingThis;
          const angle = isDraggingThis ? drag.angle : isFlipped ? -180 : isActiveRightPage ? -7 : 0;

          // Z-index layering so flipping sheet always rides cleanly on top of both stacks
          let zIndex = innerSheetCount - idx + 2;
          if (isDraggingThis) {
            zIndex = 30;
          } else if (isFlipped) {
            zIndex = idx + 3;
          }

          return (
            <div
              key={STORYBOOK_SPREADS[idx].id}
              className={`sb-sheet ${isFlipped ? "is-flipped" : ""} ${
                isDraggingThis ? "is-dragging-sheet" : ""
              }`}
              style={{
                zIndex,
                transform: `rotateY(${angle}deg)`,
              }}
            >
              {/* Front of sheet: Spread idx Right Text Page */}
              <div className="sb-sheet__face sb-sheet__face--front">
                <TextPage
                  spread={STORYBOOK_SPREADS[idx]}
                  canGoNext={isOpen && idx === currentSpread}
                  onCornerClick={onGoNext}
                />
                <div className="sb-sheet__turn-shade" aria-hidden="true" />
              </div>

              {/* Back of sheet: Spread idx + 1 Left Illustration Page */}
              <div className="sb-sheet__face sb-sheet__face--back">
                <IllustrationPage
                  spread={STORYBOOK_SPREADS[idx + 1]}
                  canGoPrev={isOpen && idx + 1 === currentSpread}
                  onCornerClick={onGoPrev}
                />
                <div className="sb-sheet__turn-shade" aria-hidden="true" />
              </div>
            </div>
          );
        })}

        {/* Front Hardcover Sheet (swings open on scroll or click; back is Spread 1 Illustration) */}
        <div
          className={`sb-sheet sb-cover-sheet ${isOpen ? "is-flipped" : ""}`}
          style={{
            zIndex: isOpen ? 2 : 40,
            transform: `rotateY(${isOpen ? -180 : 0}deg)`,
          }}
          onClick={!isOpen ? onOpenBook : undefined}
        >
          {/* Closed Hardcover Front */}
          <div className="sb-sheet__face sb-sheet__face--front sb-cover-front">
            <div className="sb-cover-front__frame">
              <div className="sb-cover-front__badge">
                <Image
                  src="/images/about/card-cow.png"
                  alt="Milkaboo mascot"
                  width={92}
                  height={92}
                  unoptimized
                  className="object-contain"
                />
              </div>
              <p className="sb-cover-front__eyebrow">A Magical Storybook</p>
              <h3 className="sb-cover-front__title">
                The World of
                <br />
                Milkaboo
              </h3>
              <span className="sb-cover-front__cta">Open the Book ✨</span>
            </div>
          </div>

          {/* Inside Front Cover: Spread 1 Left Illustration */}
          <div className="sb-sheet__face sb-sheet__face--back">
            <IllustrationPage spread={STORYBOOK_SPREADS[0]} canGoPrev={false} />
          </div>
        </div>
      </div>

      {/* ================= MOBILE SINGLE-PAGE 3D CARD ================= */}
      <div
        className="sb-mobile"
        onTouchStart={handleMobileTouchStart}
        onTouchEnd={handleMobileTouchEnd}
      >
        <div
          key={activeSpread.id}
          className={`sb-mobile__card ${
            mobileFlipDir === "next"
              ? "sb-mobile__card--flip-next"
              : mobileFlipDir === "prev"
                ? "sb-mobile__card--flip-prev"
                : ""
          }`}
        >
          <div className="sb-mobile__art">
            <Image
              src={activeSpread.illustration}
              alt={activeSpread.illustrationAlt}
              fill
              className="object-cover"
              sizes="92vw"
            />
          </div>

          <div className="sb-mobile__body">
            <span className="sb-page__chapter">{activeSpread.chapter}</span>
            <h3 className="sb-page__title">{activeSpread.title}</h3>
            <p className="sb-page__body">{activeSpread.text}</p>

            {activeSpread.hasCta ? (
              <div className="sb-page__cta-wrap">
                <Link href="/menu" className="sb-page__cta-btn">
                  Explore Our Menu <span aria-hidden="true">→</span>
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

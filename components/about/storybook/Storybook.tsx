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
  fromSpread: number;
  toSpread: number;
  direction: "next" | "prev";
  startX: number;
  width: number;
  angle: number; // 0 to -180
}

interface FlipAnimState {
  fromSpread: number;
  toSpread: number;
  direction: "next" | "prev";
  angle: number;
  durationMs: number;
}

/**
 * Interactive 3D hardcover storybook rendered onto the illustrated 3D open-book template:
 * - Preserves the book's curved cream arches, golden heart-corner borders, stacked pages, green cover & purple ribbon
 * - Places illustrations on the left page and story wordings on the right page in matching 3D perspective
 * - Smooth double-sided 3D flipping paper sheet on click, pointer drag, or keyboard navigation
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
  const [flipAnim, setFlipAnim] = useState<FlipAnimState | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const flipRafRef = useRef<number | null>(null);
  const handledSpreadRef = useRef<number | null>(null);

  const touchStartXRef = useRef<number | null>(null);
  const [mobileFlipDir, setMobileFlipDir] = useState<"next" | "prev" | null>(null);

  const totalSpreads = STORYBOOK_SPREADS.length;

  const clearFlipTimers = useCallback(() => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    if (flipRafRef.current !== null) {
      window.cancelAnimationFrame(flipRafRef.current);
      flipRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearFlipTimers();
  }, [clearFlipTimers]);

  const startFlipAnimation = useCallback(
    (
      fromSpread: number,
      toSpread: number,
      direction: "next" | "prev",
      startAngle: number,
      targetAngle: number,
      durationMs: number,
    ) => {
      clearFlipTimers();
      setFlipAnim({
        fromSpread,
        toSpread,
        direction,
        angle: startAngle,
        durationMs,
      });

      flipRafRef.current = window.requestAnimationFrame(() => {
        flipRafRef.current = window.requestAnimationFrame(() => {
          setFlipAnim((prev) => (prev ? { ...prev, angle: targetAngle } : null));
        });
      });

      flipTimerRef.current = window.setTimeout(() => {
        setFlipAnim(null);
        flipTimerRef.current = null;
      }, durationMs + 35);
    },
    [clearFlipTimers],
  );

  // Sync external spread changes (e.g. keyboard arrows) & mobile flip animation
  const prevSpreadRef = useRef(currentSpread);
  useEffect(() => {
    if (prevSpreadRef.current !== currentSpread) {
      const from = prevSpreadRef.current;
      const dir = currentSpread > from ? "next" : "prev";
      prevSpreadRef.current = currentSpread;

      const wasHandledByPointer = handledSpreadRef.current === currentSpread;
      handledSpreadRef.current = null;

      const frame = window.requestAnimationFrame(() => {
        setMobileFlipDir(dir);
        if (!wasHandledByPointer) {
          startFlipAnimation(
            from,
            currentSpread,
            dir,
            dir === "next" ? 0 : -180,
            dir === "next" ? -180 : 0,
            760,
          );
        }
      });
      const t = window.setTimeout(() => setMobileFlipDir(null), 460);
      return () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(t);
      };
    }
  }, [currentSpread, startFlipAnimation]);

  // Pointer drag-to-flip & click-to-flip on desktop 3D book
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isOpen) {
        onOpenBook();
        return;
      }
      const target = e.target as HTMLElement;
      if (target.closest("a, button")) return;

      const rect = bookRef.current?.getBoundingClientRect();
      if (!rect) return;

      clearFlipTimers();
      setFlipAnim(null);

      const relX = e.clientX - rect.left;
      const isRightHalf = relX >= rect.width / 2;

      if (isRightHalf && currentSpread < totalSpreads - 1) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({
          fromSpread: currentSpread,
          toSpread: currentSpread + 1,
          direction: "next",
          startX: e.clientX,
          width: rect.width / 2,
          angle: 0,
        });
      } else if (!isRightHalf && currentSpread > 0) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({
          fromSpread: currentSpread,
          toSpread: currentSpread - 1,
          direction: "prev",
          startX: e.clientX,
          width: rect.width / 2,
          angle: -180,
        });
      }
    },
    [isOpen, onOpenBook, clearFlipTimers, currentSpread, totalSpreads],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      const ratio = Math.max(-1, Math.min(1, dx / Math.max(140, drag.width * 0.82)));

      let nextAngle = drag.angle;
      if (drag.direction === "next") {
        const progress = Math.max(0, Math.min(1, -ratio));
        nextAngle = -progress * 180;
      } else {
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
      const currentDrag = drag;
      setDrag(null);

      if (currentDrag.direction === "next") {
        if (moved < 12 || currentDrag.angle <= -52) {
          handledSpreadRef.current = currentDrag.toSpread;
          const remainingRatio = Math.abs(-180 - currentDrag.angle) / 180;
          const duration = Math.max(300, Math.round(760 * remainingRatio));
          startFlipAnimation(
            currentDrag.fromSpread,
            currentDrag.toSpread,
            "next",
            currentDrag.angle,
            -180,
            duration,
          );
          onGoNext();
        } else if (currentDrag.angle < -2) {
          startFlipAnimation(
            currentDrag.fromSpread,
            currentDrag.toSpread,
            "next",
            currentDrag.angle,
            0,
            320,
          );
        }
      } else {
        if (moved < 12 || currentDrag.angle >= -128) {
          handledSpreadRef.current = currentDrag.toSpread;
          const remainingRatio = Math.abs(currentDrag.angle) / 180;
          const duration = Math.max(300, Math.round(760 * remainingRatio));
          startFlipAnimation(
            currentDrag.fromSpread,
            currentDrag.toSpread,
            "prev",
            currentDrag.angle,
            0,
            duration,
          );
          onGoPrev();
        } else if (currentDrag.angle > -178) {
          startFlipAnimation(
            currentDrag.fromSpread,
            currentDrag.toSpread,
            "prev",
            currentDrag.angle,
            -180,
            320,
          );
        }
      }
    },
    [drag, onGoNext, onGoPrev, startFlipAnimation],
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
  const activeTurn = drag ?? flipAnim;

  const leftSpread = activeTurn
    ? STORYBOOK_SPREADS[
        activeTurn.direction === "next" ? activeTurn.fromSpread : activeTurn.toSpread
      ]
    : activeSpread;

  const rightSpread = activeTurn
    ? STORYBOOK_SPREADS[
        activeTurn.direction === "next" ? activeTurn.toSpread : activeTurn.fromSpread
      ]
    : activeSpread;

  const turningFrontSpread = activeTurn
    ? STORYBOOK_SPREADS[
        activeTurn.direction === "next" ? activeTurn.fromSpread : activeTurn.toSpread
      ]
    : null;

  const turningBackSpread = activeTurn
    ? STORYBOOK_SPREADS[
        activeTurn.direction === "next" ? activeTurn.toSpread : activeTurn.fromSpread
      ]
    : null;

  return (
    <div className="sb-stage">
      {/* ================= DESKTOP & TABLET 3D OPEN BOOK TEMPLATE ================= */}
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
        {/* High-res 3D Fairytale Open Book Template (green cover, stacked cream pages, heart borders, purple ribbon) */}
        <Image
          src="/images/about/open-book-template.png"
          alt=""
          fill
          unoptimized
          priority
          draggable={false}
          className="sb-book__template"
          sizes="(max-width: 768px) 92vw, 880px"
        />

        {/* Full-Book 3D Stage aligned 1:1 with open-book-template.png */}
        <div className="sb-pages-stage">
          {/* Static Left Page Surface */}
          <div
            className={`sb-plane-half sb-plane-half--left ${
              currentSpread > 0 ? "is-clickable" : ""
            }`}
          >
            <IllustrationPage spread={leftSpread} canGoPrev={false} />
          </div>

          {/* Static Right Page Surface */}
          <div
            className={`sb-plane-half sb-plane-half--right ${
              currentSpread < totalSpreads - 1 ? "is-clickable" : ""
            }`}
          >
            <TextPage spread={rightSpread} canGoNext={false} />
          </div>

          {/* Soft ambient shadow cast onto the underlying book while a page turns */}
          {activeTurn ? (
            <div
              className="sb-turn-book-shadow"
              style={{
                opacity: Math.sin((Math.abs(activeTurn.angle) / 180) * Math.PI) * 0.45,
              }}
              aria-hidden="true"
            />
          ) : null}

          {/* Active 3D Turning Full Page (pixel-exact cutout of the entire curved cream page & heart border) */}
          {activeTurn && turningFrontSpread && turningBackSpread ? (
            <div
              className={`sb-turning-sheet ${drag ? "is-dragging-sheet" : ""}`}
              style={{
                transform: `rotateY(${activeTurn.angle}deg)`,
                transitionDuration: drag ? "0ms" : `${flipAnim?.durationMs ?? 760}ms`,
              }}
            >
              <div className="sb-turning-face sb-turning-face--front">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/about/book-page-right.png"
                  alt=""
                  draggable={false}
                  className="sb-turning-img"
                />
                <TextPage spread={turningFrontSpread} canGoNext={false} />
                <div
                  className="sb-sheet__turn-shade sb-sheet__turn-shade--front"
                  style={{
                    opacity: Math.sin((Math.abs(activeTurn.angle) / 180) * Math.PI) * 0.55,
                  }}
                  aria-hidden="true"
                />
              </div>

              <div className="sb-turning-face sb-turning-face--back">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/about/book-page-left.png"
                  alt=""
                  draggable={false}
                  className="sb-turning-img"
                />
                <IllustrationPage spread={turningBackSpread} canGoPrev={false} />
                <div
                  className="sb-sheet__turn-shade sb-sheet__turn-shade--back"
                  style={{
                    opacity: Math.sin((Math.abs(activeTurn.angle) / 180) * Math.PI) * 0.55,
                  }}
                  aria-hidden="true"
                />
              </div>
            </div>
          ) : null}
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

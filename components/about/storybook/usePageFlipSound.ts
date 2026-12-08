"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Synthesizes a soft, realistic paper page-flip rustle using the Web Audio API.
 * - Never auto-plays on load; only triggered on actual user page-turn interactions.
 * - Stops any active sound before playing so rapid flips never overlap.
 * - Respects mute toggle and browser autoplay policies cleanly.
 */
export function usePageFlipSound(muted: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const noiseBufferRef = useRef<AudioBuffer | null>(null);

  useEffect(() => {
    return () => {
      try {
        activeSourceRef.current?.stop();
      } catch {
        // Ignore already-stopped source
      }
      ctxRef.current?.close().catch(() => { });
    };
  }, []);

  const playFlipSound = useCallback(
    (direction: "next" | "prev" = "next") => {
      if (muted || typeof window === "undefined") return;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      try {
        if (!ctxRef.current || ctxRef.current.state === "closed") {
          ctxRef.current = new AudioCtx();
        }
        const ctx = ctxRef.current;

        if (ctx.state === "suspended") {
          ctx.resume().catch(() => { });
        }

        // Stop any previous flip sound so rapid turns never overlap
        if (activeSourceRef.current) {
          try {
            activeSourceRef.current.stop();
            activeSourceRef.current.disconnect();
          } catch {
            // Already ended
          }
          activeSourceRef.current = null;
        }

        const duration = 0.28;
        if (!noiseBufferRef.current) {
          const sampleCount = Math.floor(ctx.sampleRate * duration);
          const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          // Pink-tinted paper noise for warm acoustic texture
          let b0 = 0;
          let b1 = 0;
          let b2 = 0;
          for (let i = 0; i < sampleCount; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + white * 0.029;
            b1 = 0.985 * b1 + white * 0.032;
            b2 = 0.95 * b2 + white * 0.048;
            data[i] = (b0 + b1 + b2 + white * 0.14) * 1.4;
          }
          noiseBufferRef.current = buffer;
        }

        const now = ctx.currentTime;
        const source = ctx.createBufferSource();
        source.buffer = noiseBufferRef.current;

        // Bandpass filter sweeping like a turning paper sheet
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.setValueAtTime(1.15, now);
        if (direction === "next") {
          filter.frequency.setValueAtTime(1950, now);
          filter.frequency.exponentialRampToValueAtTime(680, now + duration * 0.85);
        } else {
          filter.frequency.setValueAtTime(1450, now);
          filter.frequency.exponentialRampToValueAtTime(820, now + duration * 0.85);
        }

        // High-shelf gentle rolloff so it stays soft and pleasant
        const shelf = ctx.createBiquadFilter();
        shelf.type = "lowpass";
        shelf.frequency.setValueAtTime(3400, now);

        // Soft paper rustle envelope (gentle swell -> settle)
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.055);
        gain.gain.exponentialRampToValueAtTime(0.055, now + 0.17);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        source.connect(filter);
        filter.connect(shelf);
        shelf.connect(gain);
        gain.connect(ctx.destination);

        activeSourceRef.current = source;
        source.onended = () => {
          if (activeSourceRef.current === source) {
            activeSourceRef.current = null;
          }
        };

        source.start(now);
        source.stop(now + duration + 0.01);
      } catch {
        // Silently ignore if browser blocks audio before gesture
      }
    },
    [muted],
  );

  return { playFlipSound };
}

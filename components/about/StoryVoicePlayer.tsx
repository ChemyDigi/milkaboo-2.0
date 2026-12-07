"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const STORY_NARRATION =
  "Milkaboo was born from a simple idea — to bring happiness in every sip. " +
  "Inspired by childhood joy and the love for milk, we created a magical drink experience for everyone. " +
  "A place where taste meets imagination, and every cup feels like a little adventure!";

const PREFERRED_VOICE_NAMES = [
  "aria",
  "jenny",
  "samantha",
  "google uk english female",
  "google us english",
  "natural",
  "karen",
  "libby",
];

function pickStoryVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (english.length === 0) return voices[0] ?? null;

  for (const pref of PREFERRED_VOICE_NAMES) {
    const match = english.find((v) => v.name.toLowerCase().includes(pref));
    if (match) return match;
  }
  return english[0];
}

const emptySubscribe = () => () => {};

/** Interactive & scroll-triggered storytelling voice narrator for the Our Story section. */
export default function StoryVoicePlayer() {
  const hostRef = useRef<HTMLDivElement>(null);
  const hasAutoPlayedRef = useRef(false);
  const supported = useSyncExternalStore(
    emptySubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false,
  );
  const [isSpeaking, setIsSpeaking] = useState(false);

  const stopNarration = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  const startNarration = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(STORY_NARRATION);
    const voice = pickStoryVoice(synth.getVoices());
    if (voice) utterance.voice = voice;
    utterance.rate = 0.92;
    utterance.pitch = 1.06;
    utterance.volume = 0.95;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synth.speak(utterance);
  }, []);

  const toggleNarration = () => {
    if (isSpeaking) {
      stopNarration();
    } else {
      hasAutoPlayedRef.current = true;
      startNarration();
    }
  };

  // Trigger storytelling voice gently when the visitor scrolls into Our Story
  useEffect(() => {
    if (!supported) return;
    const el = hostRef.current;
    const section = el?.closest(".about-story");
    if (!section) return;

    const synth = window.speechSynthesis;
    // Warm up voices list in Chromium browsers
    synth.getVoices();

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting && !hasAutoPlayedRef.current) {
          hasAutoPlayedRef.current = true;
          startNarration();
        } else if (!entry.isIntersecting && synth.speaking) {
          stopNarration();
        }
      },
      { threshold: 0.45 },
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
      synth.cancel();
    };
  }, [supported, startNarration, stopNarration]);

  if (!supported) return null;

  return (
    <div ref={hostRef} className="about-story__voice-wrap">
      <button
        type="button"
        onClick={toggleNarration}
        className={`about-story__voice-btn ${isSpeaking ? "is-speaking" : ""}`}
        aria-pressed={isSpeaking}
      >
        <span className="about-story__voice-icon" aria-hidden="true">
          {isSpeaking ? (
            <span className="about-story__bars">
              <span />
              <span />
              <span />
            </span>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M11 5L6 9H2V15H6L11 19V5Z"
                fill="currentColor"
              />
              <path
                d="M15.5 8.5C16.8 9.8 16.8 14.2 15.5 15.5M18.5 5.5C21.3 8.3 21.3 15.7 18.5 18.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          )}
        </span>
        <span>{isSpeaking ? "Listening to Our Story — Stop" : "Listen to Our Story"}</span>
      </button>
    </div>
  );
}

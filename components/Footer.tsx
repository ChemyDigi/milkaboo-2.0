"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

const EXPLORE_LINKS = [
  { label: "Home", href: "/" },
  { label: "About Milkaboo", href: "/about" },
  { label: "Our Drinks", href: "/menu" },
  { label: "Showcase", href: "/#journey" },
] as const;

const CONTACT_INFO = {
  address: "83, Ward Place, Colombo 07",
  phoneDisplay: "070 165 5655",
  phoneHref: "tel:+94701655655",
  email: "info@edinboroughfoods.com",
  emailHref: "mailto:info@edinboroughfoods.com",
} as const;

function LeafIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M14.5 23.5C14.5 23.5 14.2 15.8 19.6 10.4C21.4 8.6 23.6 7.5 24.4 7.2C24.5 11.4 23.5 16.4 19.9 19.9C17.8 22 15.8 23.1 14.5 23.5Z"
        fill="#76C42C"
      />
      <path
        d="M14.5 23.5C15.9 18.8 18.8 14.3 23.2 9.4"
        stroke="#4D8E1B"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M13.6 23.3C13.6 23.3 13.7 17.6 9.8 13.7C8.4 12.3 6.7 11.5 6 11.3C6 14.4 6.7 18.1 9.4 20.7C11 22.2 12.6 23 13.6 23.3Z"
        fill="#96DC3C"
      />
      <path
        d="M13.6 23.3C12.6 19.8 10.5 16.5 7.2 13"
        stroke="#5FA422"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function HeadsetIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.5 15V13.5C6.5 9.36 9.86 6 14 6C18.14 6 21.5 9.36 21.5 13.5V15"
        stroke="#9B4DCA"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <rect
        x="4.5"
        y="13.5"
        width="3.8"
        height="6.2"
        rx="1.9"
        stroke="#9B4DCA"
        strokeWidth="1.9"
        fill="#F3E3FD"
      />
      <rect
        x="19.7"
        y="13.5"
        width="3.8"
        height="6.2"
        rx="1.9"
        stroke="#9B4DCA"
        strokeWidth="1.9"
        fill="#F3E3FD"
      />
      <path
        d="M21.5 19.5C21.5 21.4 19.8 22.8 17.6 22.8H15.5"
        stroke="#9B4DCA"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="14.5" cy="22.8" r="1.4" fill="#9B4DCA" />
    </svg>
  );
}

function EnvelopeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="4"
        y="7"
        width="20"
        height="14"
        rx="2.6"
        stroke="#9B4DCA"
        strokeWidth="2"
        fill="#F5E8FE"
      />
      <path
        d="M5.2 8.4L14 15.2L22.8 8.4"
        stroke="#9B4DCA"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="4.8"
        stroke="currentColor"
        strokeWidth="2.1"
      />
      <circle cx="12" cy="12" r="3.9" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
    </svg>
  );
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.8 5.2c.9 1.1 2.1 1.8 3.6 1.9v3a7.2 7.2 0 0 1-3.6-1.1v5.6a5.4 5.4 0 1 1-5.4-5.4c.4 0 .8 0 1.2.1v3.1a2.4 2.4 0 1 0 1.5 2.2V3.5h2.7v1.7Z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.6 20.5v-7.4h2.5l.4-2.9h-2.9V8.4c0-.8.3-1.4 1.5-1.4h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2H8v2.9h2.6v7.4h3Z" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/milkaboosrilanka",
    Icon: InstagramIcon,
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@milkaboosrilanka",
    Icon: TikTokIcon,
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/MilkaBooSriLanka",
    Icon: FacebookIcon,
  },
] as const;

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="relative z-10 w-full overflow-hidden select-none bg-transparent">
        {/* Main Content Wrapper — proportional bottom padding keeps cow & rocks anchored to the meadow grass across all desktop widths */}
        <div className="relative z-10 mx-auto w-full max-w-[1680px] px-3 pt-4 pb-6 sm:px-5 md:px-[2.5vw] md:pt-6 md:pb-[clamp(1rem,3.2vw,3.5rem)]">
          {/* ============================================================
            DESKTOP / TABLET: Illustrated Signboard with cqw-scaled content
           ============================================================ */}
          <div
            className="relative mx-auto hidden w-full md:block"
            style={{
              aspectRatio: "1024 / 473",
              containerType: "inline-size",
            }}
          >
            {/* Base transparent signboard + cow + branch illustration */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/footer-signboard.png"
              alt="Milka Boo wooden signboard with cute purple cow holding bubble tea"
              className="pointer-events-none h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(68,42,18,0.18)]"
            />

            {/* Left Wooden Plaque: Milka Boo Logo + Tagline */}
            <div
              className="absolute flex flex-col items-center justify-center text-center"
              style={{
                left: "10.3%",
                top: "29.5%",
                width: "11.1%",
                height: "24.8%",
                padding: "0.7cqw 0.4cqw 0.4cqw",
              }}
            >
              <Link
                href="/"
                aria-label="Milka Boo Home"
                className="flex flex-col items-center transition-transform duration-200 hover:scale-[1.03]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo.png"
                  alt="Milka Boo"
                  className="h-auto object-contain"
                  style={{
                    width: "6.3cqw",
                    filter: "drop-shadow(0 1px 2px rgba(60, 28, 12, 0.14))",
                  }}
                />
              </Link>
              <p
                className="font-jamoa leading-[1.02] tracking-wide"
                style={{
                  marginTop: "0.35cqw",
                  fontSize: "1.06cqw",
                  color: "#432215",
                  textShadow: "0 1px 0 rgba(255, 240, 218, 0.55)",
                }}
              >
                Happiness
                <br />
                in Every Cup
              </p>
            </div>

            {/* Inside the Large Hanging Cream Signboard: 3-Column Content */}
            <div
              className="absolute grid items-center"
              style={{
                left: "24.2%",
                top: "35.5%",
                width: "66.2%",
                height: "43.0%",
                gridTemplateColumns: "0.86fr 1.24fr 1.26fr",
              }}
            >
              {/* Column 1: Explore */}
              <div
                className="flex h-[84%] flex-col items-center justify-start border-r"
                style={{
                  borderColor: "rgba(182, 138, 98, 0.28)",
                  padding: "1.1cqw 1.4cqw 0.3cqw",
                }}
              >
                <LeafIcon className="mb-[0.3cqw] h-[2.1cqw] w-[2.1cqw]" />
                <h2
                  className="font-bherisi text-center font-normal tracking-wide"
                  style={{
                    fontSize: "1.95cqw",
                    lineHeight: 1.15,
                    color: "#3b1f47",
                    marginBottom: "0.85cqw",
                  }}
                >
                  Explore
                </h2>
                <ul
                  className="flex flex-col font-lato"
                  style={{
                    gap: "0.52cqw",
                    fontSize: "1.12cqw",
                    lineHeight: 1.28,
                    color: "#3c2747",
                  }}
                >
                  {EXPLORE_LINKS.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="font-medium no-underline transition-colors duration-150 hover:text-[#9333ea]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Column 2: Contact Us */}
              <div
                className="flex h-[84%] flex-col items-center justify-start border-r"
                style={{
                  borderColor: "rgba(182, 138, 98, 0.28)",
                  padding: "1.1cqw 1.35cqw 0.3cqw",
                }}
              >
                <HeadsetIcon className="mb-[0.3cqw] h-[2.1cqw] w-[2.1cqw]" />
                <h2
                  className="font-bherisi text-center font-normal tracking-wide"
                  style={{
                    fontSize: "1.95cqw",
                    lineHeight: 1.15,
                    color: "#3b1f47",
                    marginBottom: "0.85cqw",
                  }}
                >
                  Contact Us
                </h2>
                <ul
                  className="flex flex-col items-center text-center font-lato"
                  style={{
                    gap: "0.75cqw",
                    fontSize: "clamp(11.5px, 1.14cqw, 17px)",
                    lineHeight: 1.28,
                    color: "#3c2747",
                  }}
                >
                  <li className="font-medium">{CONTACT_INFO.address}</li>
                  <li>
                    <a
                      href={CONTACT_INFO.phoneHref}
                      className="font-medium no-underline transition-colors duration-150 hover:text-[#9333ea]"
                    >
                      {CONTACT_INFO.phoneDisplay}
                    </a>
                  </li>
                  <li>
                    <a
                      href={CONTACT_INFO.emailHref}
                      className="font-medium no-underline transition-colors duration-150 hover:text-[#9333ea]"
                    >
                      {CONTACT_INFO.email}
                    </a>
                  </li>
                </ul>
              </div>

              {/* Column 3: Stay Updated! */}
              <div
                className="flex h-[84%] flex-col items-center justify-start text-center"
                style={{
                  padding: "1.1cqw 1.8cqw 0.3cqw",
                }}
              >
                <EnvelopeIcon className="mb-[0.3cqw] h-[2.1cqw] w-[2.1cqw]" />
                <h2
                  className="font-bherisi font-normal tracking-wide"
                  style={{
                    fontSize: "1.95cqw",
                    lineHeight: 1.15,
                    color: "#3b1f47",
                    marginBottom: "0.45cqw",
                  }}
                >
                  Stay Updated!
                </h2>
                <p
                  className="font-lato"
                  style={{
                    fontSize: "1.0cqw",
                    lineHeight: 1.32,
                    color: "#4a3357",
                    maxWidth: "18cqw",
                    marginBottom: "0.75cqw",
                  }}
                >
                  Get the latest flavours, updates, and special offers!
                </p>

                {/* Newsletter Pill Input */}
                {subscribed ? (
                  <div
                    className="flex w-full max-w-[20.5cqw] items-center justify-center rounded-full font-lato font-semibold"
                    style={{
                      height: "2.8cqw",
                      fontSize: "0.98cqw",
                      backgroundColor: "#f3e4fe",
                      color: "#6b21a8",
                      padding: "0 1cqw",
                    }}
                  >
                    Thanks for joining our meadow!
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    className="flex w-full max-w-[20.5cqw] items-center rounded-full bg-white"
                    style={{
                      height: "2.85cqw",
                      padding: "0.24cqw 0.26cqw 0.24cqw 1.05cqw",
                      boxShadow: "0 4px 12px rgba(96, 52, 128, 0.12)",
                    }}
                  >
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      aria-label="Email address"
                      className="min-w-0 flex-1 bg-transparent font-lato outline-none placeholder:text-[#a291ae]"
                      style={{
                        fontSize: "0.96cqw",
                        color: "#3b1f47",
                      }}
                    />
                    <button
                      type="submit"
                      aria-label="Subscribe"
                      className="flex shrink-0 items-center justify-center rounded-full text-white transition-transform duration-150 hover:scale-105 active:scale-95"
                      style={{
                        width: "2.35cqw",
                        height: "2.35cqw",
                        background:
                          "linear-gradient(135deg, #b86be8 0%, #8f35d4 100%)",
                        boxShadow: "0 2px 6px rgba(143, 53, 212, 0.35)",
                      }}
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        style={{ width: "1.1cqw", height: "1.1cqw" }}
                        aria-hidden="true"
                      >
                        <path
                          d="M4.5 10H15.5M15.5 10L11 5.5M15.5 10L11 14.5"
                          stroke="currentColor"
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </form>
                )}

                {/* Social Icons Row */}
                <div
                  className="flex items-center justify-center"
                  style={{
                    gap: "1cqw",
                    marginTop: "0.9cqw",
                  }}
                >
                  {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={label}
                      className="flex items-center justify-center rounded-full transition-transform duration-150 hover:-translate-y-0.5 hover:scale-105"
                      style={{
                        width: "2.65cqw",
                        height: "2.65cqw",
                        backgroundColor: "#efd8fb",
                        color: "#3b1f47",
                        boxShadow: "0 2px 6px rgba(96, 52, 128, 0.1)",
                      }}
                    >
                      <Icon className="h-[1.35cqw] w-[1.35cqw]" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
            {/* Desktop Copyright nestled cleanly in the open bottom-center grass gap between cow & rocks */}
            <div
              className="absolute inset-x-0 flex justify-center"
              style={{ bottom: "1.8%" }}
            >
              <p
                className="rounded-full font-lato font-bold tracking-wide"
                style={{
                  padding: "0.35cqw 1.6cqw",
                  fontSize: "1.05cqw",
                  color: "#2a1b36",
                  background:
                    "radial-gradient(ellipse at center, rgba(255, 253, 224, 0.88) 0%, rgba(255, 253, 224, 0.35) 60%, rgba(255, 253, 224, 0) 100%)",
                  textShadow: "0 1px 6px rgba(255, 255, 240, 0.9)",
                }}
              >
                © 2026 Milka Boo. All rights reserved.
              </p>
            </div>
          </div>

          {/* ============================================================
            MOBILE: Illustrated Header + Scalloped Cream Signboard Card
           ============================================================ */}
          <div className="mx-auto flex max-w-md flex-col items-center md:hidden">
            <div
              className="relative w-full"
              style={{ aspectRatio: "1024 / 473", containerType: "inline-size" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/footer-signboard.png"
                alt="Milka Boo wooden signboard with cute purple cow holding bubble tea"
                className="pointer-events-none h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(68,42,18,0.16)]"
              />
              {/* Plaque Logo on mobile */}
              <div
                className="absolute flex flex-col items-center justify-center"
                style={{
                  left: "10.3%",
                  top: "29.5%",
                  width: "11.1%",
                  height: "24.8%",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo.png"
                  alt="Milka Boo"
                  className="w-[74%] h-auto object-contain"
                />
              </div>
              {/* Tagline inside cream board on mobile */}
              <div
                className="absolute flex flex-col items-center justify-center text-center px-3"
                style={{
                  left: "24%",
                  top: "35.5%",
                  width: "66%",
                  height: "43%",
                }}
              >
                <span
                  className="font-jamoa"
                  style={{ fontSize: "4.8cqw", color: "#3b1f47", lineHeight: 1.1 }}
                >
                  Happiness in Every Cup
                </span>
                <span
                  className="font-lato mt-1"
                  style={{ fontSize: "2.6cqw", color: "#684e75" }}
                >
                  Handcrafted meadow bubble tea
                </span>
              </div>
            </div>

            {/* Mobile Signboard Links Card */}
            <div
              className="mt-4 w-full rounded-[28px] px-6 py-7"
              style={{
                backgroundColor: "#fcecd9",
                border: "3px solid #d7a660",
                boxShadow: "0 12px 28px rgba(68, 42, 18, 0.14)",
              }}
            >
              <div className="grid grid-cols-1 gap-6 pb-6 border-b border-[#d7a660]/30 sm:grid-cols-2">
                <div className="flex flex-col items-center gap-2 text-center">
                  <LeafIcon className="h-6 w-6" />
                  <h2 className="font-bherisi text-xl font-normal text-[#3b1f47]">
                    Explore
                  </h2>
                  <ul className="flex flex-col gap-2 font-lato text-sm text-[#3c2747]">
                    {EXPLORE_LINKS.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          className="font-medium no-underline transition-colors duration-150 hover:text-[#9333ea]"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col items-center gap-2 text-center">
                  <HeadsetIcon className="h-6 w-6" />
                  <h2 className="font-bherisi text-xl font-normal text-[#3b1f47]">
                    Contact Us
                  </h2>
                  <ul className="flex flex-col items-center gap-2.5 font-lato text-sm text-[#3c2747]">
                    <li className="font-medium">{CONTACT_INFO.address}</li>
                    <li>
                      <a
                        href={CONTACT_INFO.phoneHref}
                        className="font-medium no-underline transition-colors duration-150 hover:text-[#9333ea]"
                      >
                        {CONTACT_INFO.phoneDisplay}
                      </a>
                    </li>
                    <li>
                      <a
                        href={CONTACT_INFO.emailHref}
                        className="break-all font-medium no-underline transition-colors duration-150 hover:text-[#9333ea]"
                      >
                        {CONTACT_INFO.email}
                      </a>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-col items-center gap-2.5 pt-6 text-center">
                <EnvelopeIcon className="h-6 w-6" />
                <h2 className="font-bherisi text-xl font-normal text-[#3b1f47]">
                  Stay Updated!
                </h2>
                <p className="font-lato text-xs text-[#4a3357] max-w-[230px]">
                  Get the latest flavours, updates, and special offers!
                </p>

                {subscribed ? (
                  <div className="w-full rounded-full bg-[#f3e4fe] py-2.5 text-xs font-semibold text-[#6b21a8]">
                    Thanks for joining our meadow!
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    className="flex w-full items-center rounded-full bg-white p-1 pl-4 shadow-sm"
                  >
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      aria-label="Email address"
                      className="min-w-0 flex-1 bg-transparent font-lato text-xs text-[#3b1f47] outline-none placeholder:text-[#a291ae]"
                    />
                    <button
                      type="submit"
                      aria-label="Subscribe"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                      style={{
                        background:
                          "linear-gradient(135deg, #b86be8 0%, #8f35d4 100%)",
                      }}
                    >
                      <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
                        <path
                          d="M4.5 10H15.5M15.5 10L11 5.5M15.5 10L11 14.5"
                          stroke="currentColor"
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </form>
                )}

                <div className="mt-4 flex items-center justify-center gap-3">
                  {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={label}
                      className="flex h-9 w-9 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: "#efd8fb",
                        color: "#3b1f47",
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

            {/* Mobile Copyright over the Sunlit Grass */}
            <div className="mt-5 flex justify-center md:hidden">
              <p
                className="rounded-full px-6 py-1.5 font-lato text-xs font-bold tracking-wide"
                style={{
                  color: "#2a1b36",
                  background:
                    "radial-gradient(ellipse at center, rgba(255, 253, 224, 0.88) 0%, rgba(255, 253, 224, 0.35) 60%, rgba(255, 253, 224, 0) 100%)",
                  textShadow: "0 1px 6px rgba(255, 255, 240, 0.9)",
                }}
              >
                © 2026 Milka Boo. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
        );
}

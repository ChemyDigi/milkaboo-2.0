"use client";

import { useState } from "react";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  iconBg: string;
  icon: React.ReactNode;
}

function BobaCupIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7" aria-hidden="true">
      {/* Straw */}
      <path d="M21 5L19 13" stroke="#e85aa1" strokeWidth="2.6" strokeLinecap="round" />
      {/* Lid dome */}
      <path d="M11 13C11 9.8 14.1 8 18 8C21.9 8 25 9.8 25 13H11Z" fill="#ffd1e6" stroke="#f089bc" strokeWidth="1.2" />
      {/* Cup body */}
      <path d="M11.5 13H24.5L22.6 29.5C22.4 30.6 21.5 31.3 20.4 31.3H15.6C14.5 31.3 13.6 30.6 13.4 29.5L11.5 13Z" fill="url(#faqBobaGrad)" />
      {/* Rim */}
      <rect x="10.2" y="12.2" width="15.6" height="2.4" rx="1.2" fill="#f79ac7" />
      {/* Boba pearls */}
      <circle cx="15.2" cy="27.8" r="1.45" fill="#46203d" />
      <circle cx="18.2" cy="28.6" r="1.45" fill="#46203d" />
      <circle cx="20.9" cy="27.6" r="1.45" fill="#46203d" />
      <circle cx="16.7" cy="25.5" r="1.25" fill="#5c2b50" />
      <circle cx="19.6" cy="25.4" r="1.25" fill="#5c2b50" />
      {/* Gloss */}
      <path d="M14.2 16.5L14.8 22.5" stroke="white" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" />
      <defs>
        <linearGradient id="faqBobaGrad" x1="18" y1="13" x2="18" y2="31.3" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ff9ecb" />
          <stop offset="1" stopColor="#e85aa1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function FreshLeavesIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7" aria-hidden="true">
      <path
        d="M18.2 28C18.2 28 18 18.2 24.8 11.4C27 9.2 29.8 7.8 30.8 7.4C31 12.8 29.6 19.2 25 23.6C22.4 26.2 19.9 27.5 18.2 28Z"
        fill="url(#faqLeafR)"
      />
      <path d="M18.4 27.6C20.2 21.8 23.8 16.2 29.2 10.2" stroke="#3f8214" strokeWidth="1.4" strokeLinecap="round" />
      <path
        d="M17.2 27.8C17.2 27.8 17.3 20.4 12.2 15.3C10.4 13.5 8.2 12.5 7.2 12.2C7.2 16.3 8.1 21.1 11.7 24.4C13.8 26.4 15.9 27.4 17.2 27.8Z"
        fill="url(#faqLeafL)"
      />
      <path d="M17 27.4C15.7 23 13 18.8 8.8 14.3" stroke="#4d991c" strokeWidth="1.3" strokeLinecap="round" />
      <defs>
        <linearGradient id="faqLeafR" x1="20" y1="9" x2="28" y2="27" gradientUnits="userSpaceOnUse">
          <stop stopColor="#9ce645" />
          <stop offset="1" stopColor="#58a81d" />
        </linearGradient>
        <linearGradient id="faqLeafL" x1="8" y1="12" x2="17" y2="27" gradientUnits="userSpaceOnUse">
          <stop stopColor="#b4f25c" />
          <stop offset="1" stopColor="#6dbf26" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function GoldenStarIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7" aria-hidden="true">
      <path
        d="M18 5.2L21.5 12.4L29.4 13.5L23.7 19.1L25 27L18 23.3L11 27L12.3 19.1L6.6 13.5L14.5 12.4L18 5.2Z"
        fill="url(#faqStarGrad)"
        stroke="#f59e0b"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M18 8.6L19.8 12.8" stroke="white" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />
      <defs>
        <linearGradient id="faqStarGrad" x1="18" y1="5" x2="18" y2="27" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffe566" />
          <stop offset="1" stopColor="#ffb300" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function PinkHeartIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7" aria-hidden="true">
      <path
        d="M18 29.5C18 29.5 7 22.8 7 14.5C7 10.7 9.9 7.8 13.4 7.8C15.6 7.8 17.3 9 18 10.6C18.7 9 20.4 7.8 22.6 7.8C26.1 7.8 29 10.7 29 14.5C29 22.8 18 29.5 18 29.5Z"
        fill="url(#faqHeartGrad)"
      />
      <path d="M11.2 12.2C11.9 10.8 13.2 10.2 14.4 10.4" stroke="white" strokeOpacity="0.6" strokeWidth="1.8" strokeLinecap="round" />
      <defs>
        <linearGradient id="faqHeartGrad" x1="18" y1="7.8" x2="18" y2="29.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ff7eb6" />
          <stop offset="1" stopColor="#ec367e" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function GiftBoxIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7" aria-hidden="true">
      {/* Box base */}
      <rect x="8.5" y="15.5" width="19" height="13.5" rx="2.8" fill="url(#faqGiftGrad)" />
      {/* Lid */}
      <rect x="7" y="11.5" width="22" height="4.8" rx="2" fill="#c084fc" />
      {/* Vertical ribbon */}
      <rect x="16" y="11.5" width="4" height="17.5" fill="#fbbf24" />
      {/* Bow loops */}
      <path d="M18 11.5C15.5 7.5 11.5 7.8 11.8 10.4C12 11.5 15 11.5 18 11.5Z" fill="#f59e0b" />
      <path d="M18 11.5C20.5 7.5 24.5 7.8 24.2 10.4C24 11.5 21 11.5 18 11.5Z" fill="#fbbf24" />
      <defs>
        <linearGradient id="faqGiftGrad" x1="18" y1="15.5" x2="18" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#b06ef3" />
          <stop offset="1" stopColor="#8b3fd9" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function QuestionMarkIcon() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7" aria-hidden="true">
      <path
        d="M13.2 13.2C13.5 10.3 15.6 8.5 18.4 8.5C21.3 8.5 23.3 10.3 23.3 12.8C23.3 14.9 22 16.1 20.1 17.2C18.8 17.9 18.1 18.8 18.1 20.4V21.2"
        stroke="url(#faqQGrad)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <circle cx="18.1" cy="26.8" r="2.5" fill="#2b8be6" />
      <defs>
        <linearGradient id="faqQGrad" x1="18" y1="8" x2="18" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60b7ff" />
          <stop offset="1" stopColor="#257ce0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "what-is-milkaboo",
    question: "What is Milka Boo?",
    answer:
      "Milka Boo is a handcrafted bubble tea and milk-drink brand born in Sri Lanka, blending creamy fresh milk, chewy tapioca pearls, and playful flavours to bring happiness in every cup.",
    iconBg: "#fde6f1",
    icon: <BobaCupIcon />,
  },
  {
    id: "fresh-ingredients",
    question: "Are the ingredients fresh and natural?",
    answer:
      "Yes! We prepare our drinks daily using fresh milk, real fruit purees, premium tea leaves, and carefully selected natural ingredients with no shortcuts.",
    iconBg: "#e6f7de",
    icon: <FreshLeavesIcon />,
  },
  {
    id: "dairy-free",
    question: "Do you offer dairy-free options?",
    answer:
      "Absolutely! We offer delicious plant-based milk alternatives and refreshing fruit-based teas so everyone can enjoy their favourite Milka Boo cup.",
    iconBg: "#fff3d4",
    icon: <GoldenStarIcon />,
  },
  {
    id: "where-to-find",
    question: "Where can I find Milka Boo?",
    answer:
      "You can visit our Milka Boo outlets across Sri Lanka or order online for convenient delivery and pickup. Follow our social pages for the latest pop-ups and store locations!",
    iconBg: "#fde3ee",
    icon: <PinkHeartIcon />,
  },
  {
    id: "special-offers",
    question: "Do you have any special offers?",
    answer:
      "Yes! We regularly launch seasonal flavours, bundle deals, and special treats. Subscribe to our newsletter below or follow us on Instagram and TikTok so you never miss an offer.",
    iconBg: "#f0e3fd",
    icon: <GiftBoxIcon />,
  },
  {
    id: "contact",
    question: "How can I contact you?",
    answer:
      "You can reach us anytime via direct message on Instagram, TikTok, or Facebook (@milkaboosrilanka). Our team is always happy to help!",
    iconBg: "#e1f1ff",
    icon: <QuestionMarkIcon />,
  },
];

export default function AboutFaq() {
  const [openId, setOpenId] = useState<string | null>(null);

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      className="about-faq"
      aria-labelledby="about-faq-heading"
    >
      {/* Dreamy cloudy backdrop + floating yellow sparkles */}
      <div className="about-faq__atmosphere" aria-hidden="true">
        <svg
          className="about-faq__cloud about-faq__cloud--left about-anim-float"
          viewBox="0 0 360 190"
          fill="none"
        >
          <defs>
            <filter id="faq-cloud-blur-l" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
            <linearGradient id="faq-cloud-grad-l" x1="0" y1="20" x2="0" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#f5e9ff" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <g filter="url(#faq-cloud-blur-l)">
            <path
              d="M26,136 C16,106 42,80 74,86 C90,48 142,38 174,66 C200,46 244,52 262,82 C296,78 326,102 320,136 C316,160 286,168 252,168 L64,168 C36,168 30,152 26,136 Z"
              fill="url(#faq-cloud-grad-l)"
            />
          </g>
        </svg>

        <svg
          className="about-faq__cloud about-faq__cloud--right about-anim-sway"
          viewBox="0 0 360 190"
          fill="none"
        >
          <defs>
            <filter id="faq-cloud-blur-r" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
            <linearGradient id="faq-cloud-grad-r" x1="0" y1="20" x2="0" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#fdebf7" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <g filter="url(#faq-cloud-blur-r)">
            <path
              d="M40,136 C32,104 60,78 94,84 C114,42 172,36 204,68 C232,50 274,60 290,90 C322,88 346,110 340,138 C336,160 308,168 276,168 L82,168 C54,168 44,152 40,136 Z"
              fill="url(#faq-cloud-grad-r)"
            />
          </g>
        </svg>

        {/* Floating golden 4-point sparkles */}
        <svg
          className="about-faq__sparkle about-faq__sparkle--1 about-anim-float"
          viewBox="0 0 28 28"
          fill="none"
        >
          <path
            d="M14 2C14.8 9.2 18.8 13.2 26 14C18.8 14.8 14.8 18.8 14 26C13.2 18.8 9.2 14.8 2 14C9.2 13.2 13.2 9.2 14 2Z"
            fill="#ffd23f"
          />
        </svg>
        <svg
          className="about-faq__sparkle about-faq__sparkle--2 about-anim-sway"
          viewBox="0 0 28 28"
          fill="none"
        >
          <path
            d="M14 2C14.8 9.2 18.8 13.2 26 14C18.8 14.8 14.8 18.8 14 26C13.2 18.8 9.2 14.8 2 14C9.2 13.2 13.2 9.2 14 2Z"
            fill="#ffd23f"
          />
        </svg>
        <svg
          className="about-faq__sparkle about-faq__sparkle--3 about-anim-float"
          viewBox="0 0 28 28"
          fill="none"
        >
          <path
            d="M14 2C14.8 9.2 18.8 13.2 26 14C18.8 14.8 14.8 18.8 14 26C13.2 18.8 9.2 14.8 2 14C9.2 13.2 13.2 9.2 14 2Z"
            fill="#ffd23f"
          />
        </svg>
      </div>

      <div className="about-faq__inner">
        {/* Header Row: Title + Peeking Cow resting on top of the FAQ list */}
        <div className="about-faq__top">
          <div className="about-faq__header">
            <div className="about-faq__title-row">
              {/* Pink doodle burst lines on the left of the heading */}
              <svg
                className="about-faq__burst"
                viewBox="0 0 42 42"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M27 7L32 18"
                  stroke="#f472b6"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <path
                  d="M14 15L25 22"
                  stroke="#f472b6"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <path
                  d="M9 28L22 29"
                  stroke="#f472b6"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              </svg>

              <h2 id="about-faq-heading" className="about-heading about-faq__title">
                Frequently
                <br />
                Asked Questions
              </h2>
            </div>

            <p className="about-faq__subtitle">
              Got a question? We&apos;re here to help!
            </p>
          </div>

          {/* Peeking Purple Cow with doodles & sparkles (hooves rest on top of the first card) */}
          <div className="about-faq__cow-wrap" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/about/faq-cow.png"
              alt=""
              className="about-faq__cow"
            />
          </div>
        </div>

        {/* Stacked Cream FAQ Accordion List */}
        <div className="about-faq__list">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`about-faq__item ${isOpen ? "about-faq__item--open" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  className="about-faq__trigger"
                >
                  <span
                    className="about-faq__icon-circle"
                    style={{ backgroundColor: item.iconBg }}
                  >
                    {item.icon}
                  </span>

                  <span className="about-faq__question">{item.question}</span>

                  <span className="about-faq__chevron" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                      <path
                        d="M5.5 7.75L10 12.25L14.5 7.75"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>

                <div
                  id={`faq-panel-${item.id}`}
                  role="region"
                  className="about-faq__panel"
                  aria-hidden={!isOpen}
                >
                  <div className="about-faq__panel-inner">
                    <p className="about-faq__answer">{item.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

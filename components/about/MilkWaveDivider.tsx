import { useId } from "react";

type MilkWaveDividerProps = {
  flip?: boolean;
};

/** Sculpted 3D white-on-white milky wave divider with a glossy right-edge splash curl & droplet. */
export default function MilkWaveDivider({ flip = false }: MilkWaveDividerProps) {
  const uid = useId().replace(/:/g, "");
  const shadowFilterId = `milk-wave-shadow-${uid}`;
  const waveGradId = `milk-wave-grad-${uid}`;
  const splashShadowId = `milk-splash-shadow-${uid}`;
  const splashGradId = `milk-splash-grad-${uid}`;

  return (
    <div
      className={`about-milk-divider ${
        flip ? "about-milk-divider--bottom about-milk-divider--flip" : "about-milk-divider--top"
      }`}
      aria-hidden="true"
    >
      {/* Full-width undulating milky wave crest */}
      <svg
        className="about-milk-divider__wave"
        viewBox="0 0 1440 110"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <filter id={shadowFilterId} x="-4%" y="-25%" width="108%" height="170%">
            <feDropShadow
              dx="0"
              dy="5"
              stdDeviation="7"
              floodColor="#9a90b0"
              floodOpacity="0.16"
            />
          </filter>
          <linearGradient id={waveGradId} x1="0" y1="0" x2="0" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#f8f6fb" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>

        <path
          d="M-20,0 L1460,0 L1460,54 C1310,66 1160,82 990,56 C830,31 690,74 520,54 C350,34 185,68 -20,44 Z"
          fill={`url(#${waveGradId})`}
          filter={`url(#${shadowFilterId})`}
        />
        <path
          d="M-20,44 C185,68 350,34 520,54 C690,74 830,31 990,56 C1160,82 1310,66 1460,54"
          stroke="rgba(255, 255, 255, 0.95)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      {/* Proportional right-anchored 3D milk splash curl + detached glossy droplet */}
      <svg
        className="about-milk-divider__splash"
        viewBox="0 0 220 120"
        fill="none"
      >
        <defs>
          <filter id={splashShadowId} x="-15%" y="-15%" width="135%" height="145%">
            <feDropShadow
              dx="0"
              dy="5"
              stdDeviation="6"
              floodColor="#9a90b0"
              floodOpacity="0.18"
            />
          </filter>
          <linearGradient id={splashGradId} x1="40" y1="10" x2="210" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#f6f3fa" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>

        <g filter={`url(#${splashShadowId})`}>
          {/* Sweeping glossy milk splash curl */}
          <path
            d="M220,4 L220,96 C194,100 162,92 126,76 C92,61 52,66 14,68 C78,66 128,48 158,18 C176,1 196,2 220,4 Z"
            fill={`url(#${splashGradId})`}
          />
          <path
            d="M158,18 C128,48 78,66 14,68"
            stroke="rgba(255, 255, 255, 0.96)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Cute detached glossy milk droplet */}
          <circle cx="118" cy="24" r="10.5" fill={`url(#${splashGradId})`} />
          <ellipse
            cx="114.5"
            cy="20.5"
            rx="3.6"
            ry="2.1"
            transform="rotate(-25 114.5 20.5)"
            fill="#ffffff"
            fillOpacity="0.9"
          />
        </g>
      </svg>
    </div>
  );
}

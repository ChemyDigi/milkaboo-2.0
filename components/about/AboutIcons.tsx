type IconProps = {
  className?: string;
  size?: number;
};

export function SparkleIcon({ className = "", size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function HeartOutlineIcon({ className = "", size = 24 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 20.5C12 20.5 4 15.2 4 9.5C4 6.6 6.2 4.5 8.8 4.5C10.4 4.5 11.4 5.3 12 6.3C12.6 5.3 13.6 4.5 15.2 4.5C17.8 4.5 20 6.6 20 9.5C20 15.2 12 20.5 12 20.5Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeartFilledIcon({ className = "", size = 24 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 20.5C12 20.5 4 15.2 4 9.5C4 6.6 6.2 4.5 8.8 4.5C10.4 4.5 11.4 5.3 12 6.3C12.6 5.3 13.6 4.5 15.2 4.5C17.8 4.5 20 6.6 20 9.5C20 15.2 12 20.5 12 20.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function HeartGlossyIcon({ className = "", size = 30 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="about-heart-gloss" x1="6" y1="5" x2="25" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff7bb4" />
          <stop offset="55%" stopColor="#ff3b8b" />
          <stop offset="100%" stopColor="#de1267" />
        </linearGradient>
      </defs>
      <path
        d="M16 27.2C16 27.2 4.5 19.6 4.5 11.8C4.5 7.7 7.6 4.8 11.4 4.8C13.6 4.8 15.1 5.9 16 7.4C16.9 5.9 18.4 4.8 20.6 4.8C24.4 4.8 27.5 7.7 27.5 11.8C27.5 19.6 16 27.2 16 27.2Z"
        fill="url(#about-heart-gloss)"
      />
      <ellipse
        cx="11"
        cy="10.2"
        rx="2.6"
        ry="1.4"
        transform="rotate(-28 11 10.2)"
        fill="#ffffff"
        fillOpacity="0.55"
      />
    </svg>
  );
}

export function LeafPairIcon({ className = "", size = 34 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 34 34"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="about-leaf-right" x1="17" y1="8" x2="29" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8be44c" />
          <stop offset="100%" stopColor="#2fa12c" />
        </linearGradient>
        <linearGradient id="about-leaf-left" x1="5" y1="11" x2="17" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a8ef65" />
          <stop offset="100%" stopColor="#49b73b" />
        </linearGradient>
      </defs>
      <path
        d="M17 28C17 17.5 22.2 9.5 29 7C29 17 24.5 24.2 17 28Z"
        fill="url(#about-leaf-right)"
        stroke="#278228"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M17 28C16.3 18.8 11.6 12.6 5 11.2C5.6 19.6 10 25.5 17 28Z"
        fill="url(#about-leaf-left)"
        stroke="#278228"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M17 27.5C19 20.5 22.8 14.5 27.2 9.5M17 27.5C14.8 21.5 11.5 16.5 7 13"
        stroke="#d8ffb5"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}

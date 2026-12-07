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

export function LeafPairIcon({ className = "", size = 28 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M14 23C14 14.5 18.5 8 24 6C24 14 20.5 20 14 23Z"
        fill="#69c86f"
        stroke="#2f8d46"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M14 23C13.5 15.5 9.5 10.5 4 9.5C4.5 16.5 8.2 21 14 23Z"
        fill="#8ae07a"
        stroke="#2f8d46"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

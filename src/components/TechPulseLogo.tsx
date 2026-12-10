import React from 'react';

interface TechPulseLogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
}

export const TechPulseLogo: React.FC<TechPulseLogoProps> = ({
  size = 34,
  showWordmark = true,
  showTagline = false,
}) => {
  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Rounded container subtle frame */}
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          className="fill-tp-bg stroke-tp-border"
          strokeWidth="2"
        />
        {/* + Spark Accent */}
        <path
          d="M50 10V17M46.5 13.5H53.5"
          stroke="#1D9BF0"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* T */}
        <path
          d="M10 22H23M16.5 22V39"
          className="stroke-tp-text"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* X */}
        <path
          d="M26 22L37.5 39"
          className="stroke-tp-text"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M37.5 22L26 39"
          stroke="#1D9BF0"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        {/* P */}
        <path
          d="M42 39V22H49C52.6 22 54.8 24.2 54.8 27.3C54.8 30.4 52.6 32.6 49 32.6H42"
          className="stroke-tp-text"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Pulse Signal Line */}
        <path
          d="M9.5 48.5H22L26.2 42.5L31 53.5L35.8 44.2L39.6 48.5H54.5"
          stroke="#1D9BF0"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="font-display font-extrabold text-[20px] tracking-tight text-tp-text whitespace-nowrap">
            Tech<span className="text-tp-accent">+</span>
          </span>
          {showTagline && (
            <span className="text-xs text-tp-text-secondary mt-0.5 whitespace-nowrap">
              Technology, understood.
            </span>
          )}
        </div>
      )}
    </div>
  );
};

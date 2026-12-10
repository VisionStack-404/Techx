import React from 'react';
import { ArrowLeft } from 'lucide-react';

export function toHandle(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 18);
  return `@${cleaned || 'techplus'}`;
}

export function toHashtag(category: string): string {
  const cleaned = category.replace(/[^a-zA-Z0-9]/g, '');
  return `#${cleaned || 'Tech'}`;
}

export const VerifiedBadge: React.FC<{ variant?: 'blue' | 'gold'; label?: string }> = ({
  variant = 'blue',
  label = 'Verified source',
}) => {
  const fill = variant === 'gold' ? '#E2B719' : '#1D9BF0';
  return (
    <svg
      viewBox="0 0 22 22"
      aria-label={label}
      className="w-[18px] h-[18px] shrink-0 inline-block align-text-bottom"
    >
      <g>
        <path
          fill={fill}
          d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"
        />
      </g>
    </svg>
  );
};

export const PublisherAvatar: React.FC<{
  name: string;
  size?: 'sm' | 'md' | 'lg';
  isAi?: boolean;
}> = ({ name, size = 'md', isAi = false }) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : (words[0]?.slice(0, 2) || 'TP').toUpperCase();

  const dims =
    size === 'lg'
      ? 'w-12 h-12 text-sm'
      : size === 'sm'
        ? 'w-8 h-8 text-[11px]'
        : 'w-10 h-10 text-xs';

  return (
    <div
      aria-hidden="true"
      className={`${dims} rounded-full shrink-0 flex items-center justify-center font-bold tracking-tight border ${
        isAi
          ? 'bg-tp-accent/15 border-tp-accent/40 text-tp-accent'
          : 'bg-tp-elevated border-tp-border text-tp-text'
      }`}
    >
      {isAi ? 'AI' : initials}
    </div>
  );
};

export const StickyXHeader: React.FC<{
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ title, subtitle, onBack, backLabel = 'Back', rightSlot, children }) => {
  return (
    <header className="sticky top-0 z-20 bg-tp-bg/80 backdrop-blur-md border-b border-tp-border">
      <div className="h-[53px] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-5 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel}
              className="w-9 h-9 -ml-2 rounded-full flex items-center justify-center text-tp-text hover:bg-tp-hover-strong transition-colors shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-display font-bold text-[19px] sm:text-[20px] leading-6 text-tp-text truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[13px] leading-4 text-tp-text-secondary truncate tabular-nums">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {rightSlot && <div className="flex items-center gap-1.5 shrink-0">{rightSlot}</div>}
      </div>
      {children}
    </header>
  );
};

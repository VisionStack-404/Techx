import React from 'react';
import type { SocialAccount } from '../types/techpulse';
import { PublisherAvatar, VerifiedBadge } from './XPrimitives';

interface FollowAccountRowProps {
  account: SocialAccount;
  isFollowing: boolean;
  onToggleFollow: () => void;
  onOpenProfile: () => void;
  compact?: boolean;
}

export const FollowAccountRow: React.FC<FollowAccountRowProps> = ({
  account,
  isFollowing,
  onToggleFollow,
  onOpenProfile,
  compact = false,
}) => {
  const buttonLabel = isFollowing
    ? 'Following'
    : account.followsCurrentUser
      ? 'Follow back'
      : 'Follow';

  return (
    <div className="px-4 py-3 flex items-start justify-between gap-3 hover:bg-tp-hover transition-colors">
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label={`Open profile for ${account.displayName}`}
        className="flex items-start gap-3 min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-tp-accent rounded-lg"
      >
        {account.avatarUrl ? (
          <img
            src={account.avatarUrl}
            alt={account.displayName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border border-tp-border bg-tp-elevated shrink-0"
          />
        ) : (
          <PublisherAvatar name={account.displayName} size="md" isAi={account.handle === '@txp_ai'} />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-[15px] font-bold text-tp-text truncate hover:underline">
              {account.displayName}
            </span>
            {account.verified && (
              <VerifiedBadge variant={account.accountKind === 'creator' ? 'gold' : 'blue'} />
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[13px] text-tp-text-secondary flex-wrap">
            <span className="truncate">{account.handle}</span>
            {account.followsCurrentUser && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-tp-text-secondary font-medium">Follows you</span>
              </>
            )}
          </div>

          {!compact && account.bio && (
            <p className="mt-1 text-[14px] text-tp-text/90 leading-[19px] line-clamp-2">
              {account.bio}
            </p>
          )}
        </div>
      </button>

      <button
        type="button"
        onClick={onToggleFollow}
        aria-label={`${buttonLabel} ${account.displayName}`}
        aria-pressed={isFollowing}
        className={`min-h-[34px] px-4 py-1.5 rounded-full text-[13px] font-bold whitespace-nowrap shrink-0 transition-colors ${
          isFollowing
            ? 'border border-tp-border text-tp-text hover:border-tp-danger/60 hover:text-tp-danger hover:bg-tp-danger/10'
            : 'bg-tp-btn-light-bg text-tp-btn-light-text hover:opacity-90'
        }`}
      >
        {buttonLabel}
      </button>
    </div>
  );
};

import React, { useState } from 'react';
import { Check, ExternalLink, Heart, Repeat2, Share, Trash2 } from 'lucide-react';
import type { UserSocialPost } from '../types/techpulse';
import { formatRelativeTime, sanitizeExternalUrl } from '../utils/intelligence';
import { PublisherAvatar, toHashtag, VerifiedBadge } from './XPrimitives';

interface SocialPostCardProps {
  post: UserSocialPost;
  isOwnPost?: boolean;
  onOpenAuthor: () => void;
  onToggleLike: () => void;
  onToggleRepost: () => void;
  onDelete?: () => void;
}

export const SocialPostCard: React.FC<SocialPostCardProps> = ({
  post,
  isOwnPost = false,
  onOpenAuthor,
  onToggleLike,
  onToggleRepost,
  onDelete,
}) => {
  const [copied, setCopied] = useState(false);
  const safeLink = sanitizeExternalUrl(post.linkUrl);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: `${post.authorName} on Tech+`, text: post.content });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${post.authorName} (${post.authorHandle}): ${post.content}`);
      }
    } catch {
      // Ignore cancel
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="px-4 py-3 border-b border-tp-border hover:bg-tp-hover transition-colors flex gap-3">
      <button
        type="button"
        onClick={onOpenAuthor}
        aria-label={`Open profile for ${post.authorName}`}
        className="w-10 h-10 rounded-full shrink-0 focus-visible:outline-2 focus-visible:outline-tp-accent"
      >
        {post.authorAvatarUrl ? (
          <img
            src={post.authorAvatarUrl}
            alt={post.authorName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border border-tp-border bg-tp-elevated"
          />
        ) : (
          <PublisherAvatar name={post.authorName} size="md" />
        )}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 text-[15px] leading-5">
          <button
            type="button"
            onClick={onOpenAuthor}
            className="flex items-center gap-1 min-w-0 text-left group"
          >
            <span className="font-bold text-tp-text truncate group-hover:underline">
              {post.authorName}
            </span>
            <VerifiedBadge variant="blue" />
            <span className="text-tp-text-secondary truncate">{post.authorHandle}</span>
            <span className="text-tp-text-secondary" aria-hidden="true">·</span>
            <span className="text-tp-text-secondary whitespace-nowrap">
              {formatRelativeTime(post.createdAt)}
            </span>
          </button>

          {isOwnPost && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete post"
              className="p-1.5 rounded-full text-tp-text-secondary hover:text-tp-danger hover:bg-tp-danger/10 transition-colors shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="mt-1 text-[15px] text-tp-text leading-[21px] whitespace-pre-wrap break-words">
          {post.content}{' '}
          <span className="text-tp-accent">{toHashtag(post.category)}</span>
        </p>

        {safeLink && (
          <a
            href={safeLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 px-3.5 py-2.5 rounded-2xl border border-tp-border bg-tp-bg-secondary flex items-center justify-between gap-2 text-[13px] hover:bg-tp-hover-strong transition-colors"
          >
            <span className="text-tp-accent truncate">{safeLink}</span>
            <ExternalLink className="w-4 h-4 text-tp-text-secondary shrink-0" aria-hidden="true" />
          </a>
        )}

        <div className="mt-2 -ml-2 flex items-center justify-between max-w-[360px] text-tp-text-secondary">
          <button
            type="button"
            onClick={onToggleRepost}
            aria-label={`Repost ${post.authorName}'s post`}
            aria-pressed={Boolean(post.repostedByMe)}
            className={`group inline-flex items-center gap-1 text-[13px] tabular-nums transition-colors ${
              post.repostedByMe ? 'text-tp-success' : 'hover:text-tp-success'
            }`}
          >
            <span className="p-2 rounded-full group-hover:bg-tp-success/10 transition-colors">
              <Repeat2 className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <span>{post.repostsCount > 0 ? post.repostsCount : ''}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLike}
            aria-label={`Like ${post.authorName}'s post`}
            aria-pressed={Boolean(post.likedByMe)}
            className={`group inline-flex items-center gap-1 text-[13px] tabular-nums transition-colors ${
              post.likedByMe ? 'text-pink-500' : 'hover:text-pink-500'
            }`}
          >
            <span className="p-2 rounded-full group-hover:bg-pink-500/10 transition-colors">
              <Heart
                className={`w-[18px] h-[18px] ${post.likedByMe ? 'fill-pink-500 text-pink-500' : ''}`}
                aria-hidden="true"
              />
            </span>
            <span>{post.likesCount > 0 ? post.likesCount : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label={`Share ${post.authorName}'s post`}
            className="p-2 rounded-full hover:bg-tp-accent/10 hover:text-tp-accent transition-colors"
          >
            {copied ? (
              <Check className="w-[18px] h-[18px] text-tp-success" aria-hidden="true" />
            ) : (
              <Share className="w-[18px] h-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
};

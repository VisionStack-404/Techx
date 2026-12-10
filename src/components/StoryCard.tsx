import React, { useState } from 'react';
import {
  BarChart2,
  Bookmark,
  Check,
  CheckCircle2,
  Code2,
  ExternalLink,
  MessageCircle,
  Play,
  Repeat2,
  Share,
  Star,
} from 'lucide-react';
import type { TechStory } from '../types/techpulse';
import {
  formatRelativeTime,
  inferStoryChannelType,
  sanitizeExternalUrl,
} from '../utils/intelligence';
import { PublisherAvatar, toHandle, toHashtag, VerifiedBadge } from './XPrimitives';

interface StoryCardProps {
  story: TechStory;
  saved: boolean;
  onOpen: () => void;
  onToggleSave: () => void;
  onOpenVerification?: () => void;
  onOpenDiscuss?: () => void;
  isFollowingPublisher?: boolean;
  onToggleFollowPublisher?: () => void;
  onOpenPublisherProfile?: () => void;
}

export const StoryCard: React.FC<StoryCardProps> = ({
  story,
  saved,
  onOpen,
  onToggleSave,
  onOpenVerification,
  onOpenDiscuss,
  isFollowingPublisher = false,
  onToggleFollowPublisher,
  onOpenPublisherProfile,
}) => {
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const safeUrl = sanitizeExternalUrl(story.originalUrl);
  const publisherHandle = toHandle(story.publisher);
  const isPrimaryConfirmed = story.evidenceStatus === 'Primary Source Confirmed';
  const channelType = inferStoryChannelType(story);

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareText = `${story.headline} — ${story.originalUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: story.headline, url: story.originalUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const sourceTagLabel =
    channelType === 'youtube'
      ? 'YouTube'
      : channelType === 'github'
        ? 'GitHub'
        : channelType === 'social_discussion'
          ? 'Social'
          : story.dataOrigin === 'live_source'
            ? 'Live'
            : 'Reference';

  return (
    <article className="border-b border-tp-border hover:bg-tp-hover transition-colors">
      {/* Top context line like X "Pinned / Breaking / Trending" indicator */}
      {(story.isBreaking || story.isTrending) && (
        <div className="px-4 pt-2.5 -mb-1 flex items-center gap-3 text-[13px] font-bold text-tp-text-secondary">
          <div className="w-10 flex justify-end shrink-0">
            <Repeat2 className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <span className={story.isBreaking ? 'text-tp-danger' : 'text-tp-text-secondary'}>
            {story.isBreaking ? 'Breaking technology update' : `Trending in ${story.topicGroup}`}
          </span>
        </div>
      )}

      {/* 1. Parent Post Row */}
      <div className="px-4 pt-3 pb-1 flex gap-3">
        {/* Left Avatar + Thread Spine */}
        <div className="flex flex-col items-center w-10 shrink-0">
          <button
            type="button"
            onClick={() => (onOpenPublisherProfile ? onOpenPublisherProfile() : onOpen())}
            aria-label={`Open profile for ${story.publisher}`}
            className="rounded-full focus-visible:outline-2 focus-visible:outline-tp-accent"
          >
            <PublisherAvatar name={story.publisher} />
          </button>
          <div className="w-[2px] flex-1 bg-tp-thread-line mt-1 min-h-[14px]" aria-hidden="true" />
        </div>

        {/* Right Post Body */}
        <div className="flex-1 min-w-0 pb-2">
          {/* Header Metadata Line */}
          <div className="flex items-center justify-between gap-2 text-[15px] leading-5">
            <div className="flex items-center gap-1 min-w-0 flex-wrap">
              <button
                type="button"
                onClick={() => (onOpenPublisherProfile ? onOpenPublisherProfile() : onOpen())}
                className="font-bold text-tp-text truncate hover:underline text-left"
              >
                {story.publisher}
              </button>
              <VerifiedBadge
                variant={isPrimaryConfirmed ? 'gold' : 'blue'}
                label={story.evidenceStatus}
              />
              <span className="text-tp-text-secondary truncate">{publisherHandle}</span>
              <span className="text-tp-text-secondary" aria-hidden="true">·</span>
              <span className="text-tp-text-secondary whitespace-nowrap">
                {formatRelativeTime(story.publishedAt)}
              </span>
              {onToggleFollowPublisher && (
                <>
                  <span className="text-tp-text-secondary" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onToggleFollowPublisher}
                    aria-label={`${isFollowingPublisher ? 'Unfollow' : 'Follow'} ${story.publisher}`}
                    aria-pressed={isFollowingPublisher}
                    className={`text-[13px] font-bold whitespace-nowrap hover:underline ${
                      isFollowingPublisher ? 'text-tp-text-secondary' : 'text-tp-accent'
                    }`}
                  >
                    {isFollowingPublisher ? 'Following' : 'Follow'}
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (onOpenVerification) onOpenVerification();
                else onOpen();
              }}
              title={story.evidenceStatus}
              className={`inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap shrink-0 hover:underline ${
                isPrimaryConfirmed ? 'text-tp-success' : 'text-tp-accent'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{sourceTagLabel}</span>
            </button>
          </div>

          {/* Clickable Post Copy & Media Card */}
          <div
            onClick={onOpen}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpen();
              }
            }}
            className="cursor-pointer focus-visible:outline-2 focus-visible:outline-tp-accent rounded-lg"
          >
            <div className="mt-1 space-y-1.5">
              <h2 className="text-[15px] font-bold text-tp-text leading-[20px]">
                {story.headline}
              </h2>
              <p className="text-[15px] text-tp-text/90 leading-[20px] line-clamp-3">
                {story.shortSummary}{' '}
                <span className="text-tp-accent">{toHashtag(story.category)}</span>
              </p>
            </div>

          {/* YouTube / Article Thumbnail Preview Card */}
          {story.thumbnailUrl && !imgFailed && (
            <div className="mt-3 rounded-2xl overflow-hidden border border-tp-border bg-tp-bg-secondary">
              <div className="relative aspect-[16/9] max-h-[260px] w-full overflow-hidden bg-tp-elevated">
                <img
                  src={story.thumbnailUrl}
                  alt={story.headline}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
                {channelType === 'youtube' && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center bg-black/20"
                  >
                    <span className="w-12 h-12 rounded-full bg-black/80 border border-white/25 flex items-center justify-center text-white shadow-lg">
                      <Play className="w-5 h-5 fill-white ml-0.5" />
                    </span>
                  </div>
                )}
              </div>
              <div className="px-3.5 py-2 border-t border-tp-border flex items-center justify-between gap-2 text-[13px]">
                <span className="text-tp-text-secondary truncate">
                  {story.publisher} · {story.category}
                </span>
                <span className="text-tp-accent font-medium shrink-0">
                  {channelType === 'youtube' ? 'Watch on YouTube' : sourceTagLabel}
                </span>
              </div>
            </div>
          )}

          {/* GitHub Repository Structured Link Preview Card (when no image banner) */}
          {(!story.thumbnailUrl || imgFailed) && channelType === 'github' && (
            <div className="mt-2.5 rounded-2xl border border-tp-border bg-tp-bg-secondary px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-tp-elevated border border-tp-border flex items-center justify-center text-tp-text shrink-0">
                  <Code2 className="w-4 h-4 text-tp-accent" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-tp-text truncate">
                    {story.headline.replace(/\s+—\s+Open-Source Repository$/, '')}
                  </p>
                  <p className="text-[12px] text-tp-text-secondary truncate">
                    GitHub Repository
                    {story.externalMetrics?.language ? ` · ${story.externalMetrics.language}` : ''}
                  </p>
                </div>
              </div>
              {typeof story.externalMetrics?.stars === 'number' && (
                <span className="inline-flex items-center gap-1 text-[12px] font-bold text-tp-text-secondary tabular-nums shrink-0">
                  <Star className="w-3.5 h-3.5 text-tp-warning fill-tp-warning" aria-hidden="true" />
                  <span>{story.externalMetrics.stars.toLocaleString()}</span>
                </span>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* 2. Connected Thread Reply ("Why it matters" synthesis + X Action Bar) */}
      <div className="px-4 pb-2.5 flex gap-3">
        <div className="flex flex-col items-center w-10 shrink-0">
          <div className="w-[2px] h-1.5 bg-tp-thread-line" aria-hidden="true" />
          <PublisherAvatar name="Tech+ AI" size="sm" isAi />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1 text-[14px] leading-5 flex-wrap">
            <span className="font-bold text-tp-text">Tech+ Synthesis</span>
            <VerifiedBadge variant="blue" label="AI-assisted breakdown" />
            <span className="text-tp-text-secondary">@txp_ai · Why it matters</span>
          </div>

          <p
            onClick={onOpen}
            className="mt-0.5 text-[14px] text-tp-text-secondary leading-[19px] cursor-pointer hover:text-tp-text transition-colors"
          >
            {story.whyItMatters}
          </p>

          {/* X 5-Slot Icon Action Bar (Real metadata only) */}
          <div className="mt-2 -ml-2 flex items-center justify-between max-w-[440px] text-tp-text-secondary">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onOpenDiscuss) onOpenDiscuss();
                else onOpen();
              }}
              aria-label={`Open full thread and breakdown for ${story.headline}`}
              className="group inline-flex items-center gap-1 text-[13px] hover:text-tp-accent transition-colors tabular-nums"
            >
              <span className="p-2 rounded-full group-hover:bg-tp-accent/10 transition-colors">
                <MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <span>
                {typeof story.externalMetrics?.comments === 'number' &&
                story.externalMetrics.comments > 0
                  ? story.externalMetrics.comments
                  : 'Thread'}
              </span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onOpenVerification) onOpenVerification();
                else onOpen();
              }}
              aria-label={`Inspect ${story.corroboratingSourcesCount} corroborating sources`}
              className="group inline-flex items-center gap-1 text-[13px] hover:text-tp-success transition-colors tabular-nums"
            >
              <span className="p-2 rounded-full group-hover:bg-tp-success/10 transition-colors">
                <Repeat2 className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              {story.corroboratingSourcesCount > 0 && (
                <span>{story.corroboratingSourcesCount} src</span>
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave();
              }}
              aria-label={saved ? `Remove bookmark for ${story.headline}` : `Bookmark ${story.headline}`}
              className={`group inline-flex items-center gap-1 text-[13px] transition-colors ${
                saved ? 'text-tp-accent' : 'hover:text-tp-accent'
              }`}
            >
              <span className="p-2 rounded-full group-hover:bg-tp-accent/10 transition-colors">
                <Bookmark
                  className={`w-[18px] h-[18px] ${saved ? 'fill-tp-accent text-tp-accent' : ''}`}
                  aria-hidden="true"
                />
              </span>
              <span className="sr-only sm:not-sr-only">{saved ? 'Saved' : ''}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpen();
              }}
              aria-label={`${story.readingTimeMinutes} minute read`}
              className="group inline-flex items-center gap-1 text-[13px] hover:text-tp-accent transition-colors tabular-nums"
            >
              <span className="p-2 rounded-full group-hover:bg-tp-accent/10 transition-colors">
                <BarChart2 className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <span>{story.readingTimeMinutes}m</span>
            </button>

            <div className="flex items-center">
              <button
                type="button"
                onClick={handleShare}
                aria-label={`Share ${story.headline}`}
                className="p-2 rounded-full hover:bg-tp-accent/10 hover:text-tp-accent transition-colors"
              >
                {copied ? (
                  <Check className="w-[18px] h-[18px] text-tp-success" aria-hidden="true" />
                ) : (
                  <Share className="w-[18px] h-[18px]" aria-hidden="true" />
                )}
              </button>
              {safeUrl && (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Open original link for ${story.headline}`}
                  className="p-2 rounded-full hover:bg-tp-accent/10 hover:text-tp-accent transition-colors"
                >
                  <ExternalLink className="w-[17px] h-[17px]" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpen}
            className="mt-1 text-[14px] text-tp-accent hover:underline font-normal"
          >
            Show this thread
          </button>
        </div>
      </div>
    </article>
  );
};

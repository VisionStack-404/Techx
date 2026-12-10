import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Link2, RefreshCw } from 'lucide-react';
import { SocialPostCard } from '../components/SocialPostCard';
import { StoryCard } from '../components/StoryCard';
import { toHandle } from '../components/XPrimitives';
import { IMAGE_ASSETS } from '../data/curatedKnowledge';
import { useTechPulse } from '../context/TechPulseContext';
import {
  SOURCE_CHANNEL_FILTERS,
  TECH_CATEGORIES,
  TOPIC_FILTERS,
  type SourceChannelFilter,
  type TechCategory,
  type TopicFilter,
} from '../types/techpulse';
import { filterStories, mapCategoryToTopicGroup, rankStoriesForUser } from '../utils/intelligence';
import { buildCreatorAccountFromPublisher, normalizeSocialHandle } from '../utils/social';

const BATCH_SIZE = 15;

export const HomeFeedScreen: React.FC = () => {
  const {
    user,
    stories,
    preferences,
    profileMedia,
    liveFeedLoading,
    liveFeedError,
    refreshLiveFeed,
    isItemSaved,
    toggleSaveItem,
    navigateTo,
    activeTopicFilter,
    recordReadCompletion,
    socialAccounts,
    followingList,
    isFollowingAccount,
    toggleFollowAccount,
    openSocialProfile,
    userSocialPosts,
    publishSocialPost,
    toggleLikeSocialPost,
    toggleRepostSocialPost,
    deleteSocialPost,
  } = useTechPulse();

  const [activeTab, setActiveTab] = useState<'for_you' | 'following' | 'latest'>('for_you');
  const [topicFilter, setTopicFilter] = useState<TopicFilter>(
    (TOPIC_FILTERS.includes(activeTopicFilter as TopicFilter)
      ? activeTopicFilter
      : 'All') as TopicFilter
  );
  const [channelFilter, setChannelFilter] = useState<SourceChannelFilter>('All');
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  // Inline X Post Composer State
  const [postText, setPostText] = useState('');
  const [postCategory, setPostCategory] = useState<TechCategory>(
    preferences.interests[0] || 'Artificial Intelligence'
  );
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [postLink, setPostLink] = useState('');
  const [postError, setPostError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const touchStartY = useRef<number | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [pullHint, setPullHint] = useState(false);

  const currentAvatarUrl =
    profileMedia.avatarDataUrl || user?.photoURL || IMAGE_ASSETS.defaultAvatar;
  const myUid = user?.uid || 'local-user';
  const myHandle = normalizeSocialHandle(preferences.displayName);

  const followedHandles = useMemo(() => followingList.map((a) => a.handle), [followingList]);

  const rankedAndFiltered = useMemo(() => {
    const ranked = rankStoriesForUser(stories, preferences, activeTab, followedHandles);
    return filterStories(ranked, {
      topic: topicFilter,
      sourceChannel: channelFilter,
    });
  }, [stories, preferences, activeTab, followedHandles, topicFilter, channelFilter]);

  const visibleSocialPosts = useMemo(() => {
    if (channelFilter !== 'All' && channelFilter !== 'Social') return [];
    const followedSet = new Set(followedHandles.map((h) => h.toLowerCase()));
    return userSocialPosts
      .filter((p) => {
        if (topicFilter !== 'All' && mapCategoryToTopicGroup(p.category) !== topicFilter) {
          return false;
        }
        if (activeTab === 'following') {
          const isOwn =
            p.authorUid === myUid || p.authorHandle.toLowerCase() === myHandle.toLowerCase();
          return isOwn || followedSet.has(p.authorHandle.toLowerCase());
        }
        return true;
      })
      .slice(0, activeTab === 'following' ? 12 : 4);
  }, [
    userSocialPosts,
    channelFilter,
    topicFilter,
    activeTab,
    followedHandles,
    myUid,
    myHandle,
  ]);

  const displayedStories = rankedAndFiltered.slice(0, visibleCount);
  const hasMore = visibleCount < rankedAndFiltered.length;

  // Reset batch position when switching filter views cleanly
  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [activeTab, topicFilter, channelFilter]);

  // Continuous Infinite Scroll Sentinel for unlimited daily feed browsing
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(rankedAndFiltered.length, prev + BATCH_SIZE));
        }
      },
      { rootMargin: '320px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, rankedAndFiltered.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0) {
      touchStartY.current = e.touches[0]?.clientY ?? null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const delta = (e.touches[0]?.clientY ?? 0) - touchStartY.current;
    if (delta > 55) setPullHint(true);
  };

  const handleTouchEnd = () => {
    if (pullHint) {
      setPullHint(false);
      void refreshLiveFeed(true);
    }
    touchStartY.current = null;
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="w-full"
    >
      {/* X Sticky Translucent Tab Bar ("For you" / "Following" / "Latest") */}
      <header className="sticky top-0 z-20 bg-tp-bg/75 backdrop-blur-md border-b border-tp-border">
        <div
          className="grid grid-cols-3 h-[53px]"
          role="tablist"
          aria-label="Feed ranking mode"
        >
          {(
            [
              { id: 'for_you', label: 'For you' },
              { id: 'following', label: 'Following' },
              { id: 'latest', label: 'Latest' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className="relative flex items-center justify-center hover:bg-tp-hover transition-colors whitespace-nowrap"
              >
                <span
                  className={`text-[15px] ${
                    active ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
                  }`}
                >
                  {tab.label}
                </span>
                {active && (
                  <span className="absolute bottom-0 w-14 h-1 rounded-full bg-tp-accent" />
                )}
              </button>
            );
          })}
        </div>
      </header>

      {pullHint && (
        <div className="text-center text-[13px] text-tp-accent py-2 border-b border-tp-border">
          Release to refresh live connectors...
        </div>
      )}

      {/* Compact X Inline Post Composer (So users can publish updates to followers) */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (posting) return;
          setPostError(null);
          setPosting(true);
          const res = await publishSocialPost(
            postText,
            postCategory,
            showLinkInput ? postLink : undefined
          );
          setPosting(false);
          if (!res.ok) {
            setPostError(res.error || 'Unable to publish post.');
            return;
          }
          setPostText('');
          setPostLink('');
          setShowLinkInput(false);
        }}
        className="px-4 py-3 border-b border-tp-border flex gap-3"
      >
        <button
          type="button"
          onClick={() => navigateTo('profile')}
          aria-label="Open your profile"
          className="w-10 h-10 rounded-full shrink-0 overflow-hidden border border-tp-border bg-tp-elevated"
        >
          <img
            src={currentAvatarUrl}
            alt={preferences.displayName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </button>

        <div className="flex-1 min-w-0">
          <textarea
            value={postText}
            onChange={(e) => {
              setPostText(e.target.value);
              if (postError) setPostError(null);
            }}
            rows={2}
            maxLength={500}
            placeholder="Share a tech update, repo, or insight with followers..."
            aria-label="Compose a tech post"
            className="w-full bg-transparent text-[15px] sm:text-[17px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none resize-none leading-6"
          />

          {showLinkInput && (
            <input
              type="url"
              value={postLink}
              onChange={(e) => setPostLink(e.target.value)}
              placeholder="https://github.com/..."
              aria-label="Attach link URL"
              className="mt-1.5 w-full px-3 py-1.5 rounded-xl bg-tp-elevated border border-tp-border text-[13px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none focus:border-tp-accent"
            />
          )}

          {postError && (
            <p role="alert" className="mt-1 text-[13px] text-tp-danger">
              {postError}
            </p>
          )}

          <div className="mt-2 pt-2 border-t border-tp-border/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setShowLinkInput((v) => !v)}
                aria-label="Attach URL"
                aria-pressed={showLinkInput}
                className={`p-2 rounded-full transition-colors ${
                  showLinkInput
                    ? 'bg-tp-accent/15 text-tp-accent'
                    : 'text-tp-accent hover:bg-tp-accent/10'
                }`}
              >
                <Link2 className="w-4 h-4" aria-hidden="true" />
              </button>

              <select
                value={postCategory}
                onChange={(e) => setPostCategory(e.target.value as TechCategory)}
                aria-label="Post topic category"
                className="max-w-[165px] px-2.5 py-1 rounded-full bg-tp-elevated text-[12px] font-bold text-tp-text-secondary focus:outline-none truncate"
              >
                {TECH_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {postText.length > 0 && (
                <span className="text-[12px] text-tp-text-secondary tabular-nums">
                  {postText.length}/500
                </span>
              )}
              <button
                type="submit"
                disabled={posting || postText.trim().length === 0}
                className="px-4 py-1.5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold transition-colors disabled:opacity-45"
              >
                {posting ? 'Posting...' : 'Post'}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Multi-Source Channel Switcher + Live Sync Row */}
      <div className="px-4 py-2 border-b border-tp-border flex items-center justify-between gap-2">
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0"
          role="group"
          aria-label="Source platform filter"
        >
          {SOURCE_CHANNEL_FILTERS.map((src) => {
            const active = channelFilter === src;
            return (
              <button
                key={src}
                type="button"
                onClick={() => setChannelFilter(src)}
                aria-pressed={active}
                className={`px-3 py-1 rounded-full text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-tp-accent text-white'
                    : 'bg-tp-elevated text-tp-text-secondary hover:text-tp-text'
                }`}
              >
                {src}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-[12px] text-tp-text-secondary tabular-nums">
            {rankedAndFiltered.length} posts
          </span>
          <button
            type="button"
            onClick={() => void refreshLiveFeed(true)}
            disabled={liveFeedLoading}
            aria-label="Refresh daily feed"
            className="w-8 h-8 rounded-full flex items-center justify-center text-tp-accent hover:bg-tp-accent/10 transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${liveFeedLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Horizontal Topic Filter Pills */}
      <div
        className="px-4 py-2 border-b border-tp-border flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        aria-label="Topic filter"
      >
        {TOPIC_FILTERS.map((topic) => {
          const active = topicFilter === topic;
          return (
            <button
              key={topic}
              type="button"
              onClick={() => setTopicFilter(topic)}
              aria-pressed={active}
              className={`px-3 py-1 rounded-full text-[12px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-tp-btn-light-bg text-tp-btn-light-text'
                  : 'bg-transparent border border-tp-border text-tp-text-secondary hover:text-tp-text'
              }`}
            >
              {topic}
            </button>
          );
        })}
      </div>

      {/* Connector Error Banner */}
      {liveFeedError && (
        <div
          role="alert"
          className="px-4 py-3 border-b border-tp-border bg-tp-danger/10 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-[14px] text-tp-text">
            <AlertCircle className="w-4 h-4 text-tp-danger shrink-0" aria-hidden="true" />
            <span>
              Live connectors unavailable ({liveFeedError}). Showing cached &amp; reference stories.
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refreshLiveFeed(true)}
            className="px-3.5 py-1 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[13px] font-bold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {liveFeedLoading && displayedStories.length === 0 && (
        <div aria-label="Loading stories">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="px-4 py-4 border-b border-tp-border flex gap-3 animate-pulse">
              <div className="w-10 h-10 rounded-full bg-tp-elevated shrink-0" />
              <div className="flex-1 space-y-2.5">
                <div className="h-3.5 w-44 bg-tp-elevated rounded" />
                <div className="h-4 w-5/6 bg-tp-elevated rounded" />
                <div className="h-14 w-full bg-tp-elevated rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!liveFeedLoading && displayedStories.length === 0 && (
        <div className="px-6 py-12 text-center border-b border-tp-border space-y-3">
          <h2 className="font-display text-xl font-extrabold text-tp-text">
            Nothing matches this timeline filter
          </h2>
          <p className="text-[14px] text-tp-text-secondary">
            Reset topic or source filters to restore your full daily stream.
          </p>
          <button
            type="button"
            onClick={() => {
              setTopicFilter('All');
              setChannelFilter('All');
            }}
            className="px-5 py-2 rounded-full bg-tp-accent text-white text-[14px] font-bold hover:bg-tp-accent-hover"
          >
            Reset filters
          </button>
        </div>
      )}

      {/* Community & User Social Posts Stream */}
      {visibleSocialPosts.length > 0 && (
        <div>
          {visibleSocialPosts.map((post) => {
            const isOwn =
              post.authorUid === myUid ||
              post.authorHandle.toLowerCase() === myHandle.toLowerCase();
            const matchedAccount = socialAccounts.find(
              (a) =>
                a.uid === post.authorUid ||
                a.handle.toLowerCase() === post.authorHandle.toLowerCase()
            );
            return (
              <SocialPostCard
                key={post.id}
                post={{
                  ...post,
                  authorAvatarUrl:
                    post.authorAvatarUrl || (isOwn ? currentAvatarUrl : matchedAccount?.avatarUrl),
                }}
                isOwnPost={isOwn}
                onOpenAuthor={() => {
                  if (isOwn) {
                    navigateTo('profile');
                  } else if (matchedAccount) {
                    openSocialProfile(matchedAccount);
                  }
                }}
                onToggleLike={() => toggleLikeSocialPost(post.id)}
                onToggleRepost={() => toggleRepostSocialPost(post.id)}
                onDelete={isOwn ? () => void deleteSocialPost(post.id) : undefined}
              />
            );
          })}
        </div>
      )}

      {/* Unlimited Edge-to-Edge X Timeline Posts */}
      <div>
        {displayedStories.map((story) => {
          const pubHandle = toHandle(story.publisher).toLowerCase();
          const matchedPublisher =
            socialAccounts.find((a) => a.handle.toLowerCase() === pubHandle) ||
            buildCreatorAccountFromPublisher(story.publisher, story.category);
          return (
            <StoryCard
              key={story.id}
              story={story}
              saved={isItemSaved(story.id)}
              isFollowingPublisher={isFollowingAccount(matchedPublisher.id)}
              onToggleFollowPublisher={() => void toggleFollowAccount(matchedPublisher)}
              onOpenPublisherProfile={() => openSocialProfile(matchedPublisher)}
              onOpen={() => {
                void recordReadCompletion({
                  itemType: 'article',
                  itemId: story.id,
                  title: story.headline,
                  category: story.category,
                  durationMinutes: story.readingTimeMinutes,
                });
                navigateTo('detail', { storyId: story.id });
              }}
              onToggleSave={() =>
                void toggleSaveItem({
                  itemType: story.cardType === 'ai_research' ? 'research' : 'article',
                  itemId: story.id,
                  title: story.headline,
                  subtitle: story.shortSummary,
                  category: story.category,
                  collectionId:
                    story.topicGroup === 'Cloud'
                      ? 'col-cloud'
                      : story.topicGroup === 'Data'
                        ? 'col-data'
                        : story.topicGroup === 'Careers'
                          ? 'col-career'
                          : story.topicGroup === 'Research'
                            ? 'col-research'
                            : 'col-ai-eng',
                  url: story.originalUrl,
                })
              }
              onOpenVerification={() => navigateTo('verification', { storyId: story.id })}
              onOpenDiscuss={() => navigateTo('detail', { storyId: story.id })}
            />
          );
        })}
      </div>

      {/* Continuous Infinite Scroll Sentinel + Manual Fallback */}
      {hasMore ? (
        <div ref={sentinelRef} className="border-b border-tp-border">
          <button
            type="button"
            onClick={() =>
              setVisibleCount((c) => Math.min(rankedAndFiltered.length, c + BATCH_SIZE))
            }
            className="w-full py-4 text-center text-[14px] text-tp-accent hover:bg-tp-hover transition-colors tabular-nums"
          >
            Loading more daily updates ({displayedStories.length} of {rankedAndFiltered.length})
          </button>
        </div>
      ) : (
        rankedAndFiltered.length > 0 && (
          <div className="px-4 py-6 border-b border-tp-border text-center space-y-2">
            <p className="text-[13px] text-tp-text-secondary tabular-nums">
              Showing all {rankedAndFiltered.length} daily updates
            </p>
            <button
              type="button"
              onClick={() => void refreshLiveFeed(true)}
              disabled={liveFeedLoading}
              className="px-4 py-1.5 rounded-full border border-tp-border text-[13px] font-bold text-tp-accent hover:bg-tp-hover-strong disabled:opacity-50"
            >
              {liveFeedLoading ? 'Syncing latest feeds...' : 'Fetch new updates'}
            </button>
          </div>
        )
      )}
    </div>
  );
};

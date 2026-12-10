import React, { useMemo } from 'react';
import { Calendar } from 'lucide-react';
import { SocialPostCard } from '../components/SocialPostCard';
import { StoryCard } from '../components/StoryCard';
import { PublisherAvatar, StickyXHeader, VerifiedBadge } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import { getPresetBannerById } from '../utils/mediaUpload';
import { storyMatchesAccount } from '../utils/social';

export const UserProfileScreen: React.FC = () => {
  const {
    selectedSocialProfile,
    isFollowingAccount,
    toggleFollowAccount,
    userSocialPosts,
    toggleLikeSocialPost,
    toggleRepostSocialPost,
    stories,
    isItemSaved,
    toggleSaveItem,
    recordReadCompletion,
    navigateTo,
    openFollowersScreen,
  } = useTechPulse();

  const account = selectedSocialProfile;

  const accountPosts = useMemo(() => {
    if (!account) return [];
    return userSocialPosts.filter(
      (p) => p.authorUid === account.uid || p.authorHandle.toLowerCase() === account.handle.toLowerCase()
    );
  }, [account, userSocialPosts]);

  const accountStories = useMemo(() => {
    if (!account) return [];
    return stories.filter((s) => storyMatchesAccount(s, account)).slice(0, 20);
  }, [account, stories]);

  if (!account) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-[15px] font-bold text-tp-text">Profile unavailable</p>
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="px-4 py-2 rounded-full bg-tp-accent text-white text-[14px] font-bold"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const following = isFollowingAccount(account.id);
  const preset = getPresetBannerById(account.bannerPresetId);
  const followButtonLabel = following
    ? 'Following'
    : account.followsCurrentUser
      ? 'Follow back'
      : 'Follow';

  return (
    <div className="w-full">
      <StickyXHeader
        title={account.displayName}
        subtitle={`${accountPosts.length + accountStories.length} posts`}
        onBack={() => navigateTo('followers')}
      />

      {/* Cover Banner */}
      <div
        aria-hidden="true"
        className="h-[150px] sm:h-[180px] bg-tp-bg-secondary border-b border-tp-border"
        style={{
          backgroundImage: preset.backgroundCss,
          backgroundSize:
            preset.id === 'circuit-grid'
              ? '24px 24px, 24px 24px, 100% 100%, 100% 100%'
              : 'cover',
        }}
      />

      {/* Profile Header */}
      <div className="px-4 pb-4 border-b border-tp-border">
        <div className="flex items-end justify-between -mt-12 mb-3 relative z-10">
          {account.avatarUrl ? (
            <img
              src={account.avatarUrl}
              alt={account.displayName}
              referrerPolicy="no-referrer"
              className="w-24 h-24 rounded-full object-cover border-4 border-tp-bg bg-tp-elevated"
            />
          ) : (
            <div className="w-24 h-24 rounded-full border-4 border-tp-bg bg-tp-elevated flex items-center justify-center">
              <PublisherAvatar name={account.displayName} size="lg" isAi={account.handle === '@txp_ai'} />
            </div>
          )}

          <button
            type="button"
            onClick={() => void toggleFollowAccount(account)}
            aria-label={`${followButtonLabel} ${account.displayName}`}
            aria-pressed={following}
            className={`px-5 py-2 rounded-full text-[14px] font-bold whitespace-nowrap transition-colors ${
              following
                ? 'border border-tp-border text-tp-text hover:border-tp-danger/60 hover:text-tp-danger hover:bg-tp-danger/10'
                : 'bg-tp-btn-light-bg text-tp-btn-light-text hover:opacity-90'
            }`}
          >
            {followButtonLabel}
          </button>
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center gap-1">
            <h2 className="font-display text-xl font-extrabold text-tp-text">
              {account.displayName}
            </h2>
            {account.verified && (
              <VerifiedBadge variant={account.accountKind === 'creator' ? 'gold' : 'blue'} />
            )}
          </div>
          <div className="flex items-center gap-2 text-[14px] text-tp-text-secondary">
            <span>{account.handle}</span>
            {account.followsCurrentUser && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-tp-text-secondary">Follows you</span>
              </>
            )}
          </div>
        </div>

        <p className="mt-2.5 text-[15px] text-tp-text leading-5">{account.bio}</p>

        <div className="mt-2 flex items-center gap-1.5 text-[14px] text-tp-text-secondary">
          <Calendar className="w-4 h-4" aria-hidden="true" />
          <span>{account.category}</span>
        </div>

        {/* Followers & Following Counts */}
        <div className="mt-3 flex flex-wrap items-center gap-5 text-[14px] tabular-nums">
          <button
            type="button"
            onClick={() => openFollowersScreen('following')}
            className="hover:underline"
          >
            <strong className="text-tp-text">{account.followingCount.toLocaleString()}</strong>{' '}
            <span className="text-tp-text-secondary">Following</span>
          </button>
          <button
            type="button"
            onClick={() => openFollowersScreen('followers')}
            className="hover:underline"
          >
            <strong className="text-tp-text">{account.followersCount.toLocaleString()}</strong>{' '}
            <span className="text-tp-text-secondary">Followers</span>
          </button>
        </div>
      </div>

      {/* Posts Feed Section */}
      <div className="px-4 py-3 border-b border-tp-border">
        <span className="text-[14px] font-bold text-tp-text">Posts &amp; Updates</span>
      </div>

      {accountPosts.map((post) => (
        <SocialPostCard
          key={post.id}
          post={post}
          onOpenAuthor={() => {}}
          onToggleLike={() => toggleLikeSocialPost(post.id)}
          onToggleRepost={() => toggleRepostSocialPost(post.id)}
        />
      ))}

      {accountStories.map((story) => (
        <StoryCard
          key={story.id}
          story={story}
          saved={isItemSaved(story.id)}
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
              collectionId: 'col-ai-eng',
              url: story.originalUrl,
            })
          }
          onOpenVerification={() => navigateTo('verification', { storyId: story.id })}
          onOpenDiscuss={() => navigateTo('detail', { storyId: story.id })}
        />
      ))}

      {accountPosts.length === 0 && accountStories.length === 0 && (
        <div className="px-6 py-12 text-center text-[14px] text-tp-text-secondary border-b border-tp-border">
          No posts from {account.displayName} in the current feed yet.
        </div>
      )}
    </div>
  );
};

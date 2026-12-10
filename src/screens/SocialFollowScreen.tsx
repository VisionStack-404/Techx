import React, { useMemo, useState } from 'react';
import { MessageSquarePlus, Search, UserPlus, Users } from 'lucide-react';
import { FollowAccountRow } from '../components/FollowAccountRow';
import { PostComposer } from '../components/PostComposer';
import { StickyXHeader, toHandle } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import { filterSocialAccounts } from '../utils/social';

export const SocialFollowScreen: React.FC = () => {
  const {
    preferences,
    socialAccounts,
    followingList,
    followersList,
    followersCount,
    followingCount,
    followTabMode,
    setFollowTabMode,
    isFollowingAccount,
    toggleFollowAccount,
    openSocialProfile,
    navigateTo,
  } = useTechPulse();

  const [query, setQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);

  const activePool = useMemo(() => {
    if (followTabMode === 'followers') return followersList;
    if (followTabMode === 'following') return followingList;
    return socialAccounts;
  }, [followTabMode, followersList, followingList, socialAccounts]);

  const filtered = useMemo(() => filterSocialAccounts(activePool, query), [activePool, query]);

  return (
    <div className="w-full">
      <StickyXHeader
        title={preferences.displayName}
        subtitle={toHandle(preferences.displayName)}
        onBack={() => navigateTo('profile')}
        rightSlot={
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            aria-expanded={composerOpen}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[13px] font-bold transition-colors"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{composerOpen ? 'Close' : 'New Post'}</span>
          </button>
        }
      >
        <div
          className="grid grid-cols-3 h-[48px] border-t border-tp-border/40"
          role="tablist"
          aria-label="Followers and Following views"
        >
          {(
            [
              { id: 'followers', label: `Followers (${followersCount})` },
              { id: 'following', label: `Following (${followingCount})` },
              { id: 'discover', label: 'Connect' },
            ] as const
          ).map((tab) => {
            const active = followTabMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFollowTabMode(tab.id)}
                className="relative flex items-center justify-center hover:bg-tp-hover transition-colors whitespace-nowrap"
              >
                <span
                  className={`text-[14px] tabular-nums ${
                    active ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
                  }`}
                >
                  {tab.label}
                </span>
                {active && (
                  <span className="absolute bottom-0 w-16 h-1 rounded-full bg-tp-accent" />
                )}
              </button>
            );
          })}
        </div>
      </StickyXHeader>

      {composerOpen && (
        <PostComposer onPublished={() => setComposerOpen(false)} />
      )}

      {/* Search People & Tech Creators */}
      <div className="px-4 py-2.5 border-b border-tp-border">
        <div className="flex items-center gap-3 h-[40px] px-4 rounded-full bg-tp-elevated border border-transparent focus-within:bg-tp-bg focus-within:border-tp-accent transition-colors">
          <Search className="w-4 h-4 text-tp-text-secondary shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, handles, or topics"
            aria-label="Search followers and accounts"
            className="w-full bg-transparent text-[14px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none"
          />
        </div>
      </div>

      {/* Accounts List */}
      {filtered.length === 0 ? (
        <div className="px-6 py-12 text-center space-y-3 border-b border-tp-border">
          {followTabMode === 'following' ? (
            <UserPlus className="w-7 h-7 text-tp-accent mx-auto" aria-hidden="true" />
          ) : (
            <Users className="w-7 h-7 text-tp-accent mx-auto" aria-hidden="true" />
          )}
          <h2 className="font-display text-[18px] font-extrabold text-tp-text">
            {query.trim()
              ? 'No matching accounts'
              : followTabMode === 'following'
                ? 'Not following anyone yet'
                : 'No followers yet'}
          </h2>
          <p className="text-[14px] text-tp-text-secondary max-w-sm mx-auto">
            {followTabMode === 'following'
              ? 'Explore Tech+ builders and feed creators to customize your Following timeline.'
              : 'Share your tech updates and follow builders across Tech+ to grow your network.'}
          </p>
          {followTabMode !== 'discover' && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFollowTabMode('discover');
              }}
              className="px-5 py-2 rounded-full bg-tp-accent text-white text-[14px] font-bold hover:bg-tp-accent-hover"
            >
              Find people to follow
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-tp-border">
          {filtered.map((account) => (
            <FollowAccountRow
              key={account.id}
              account={account}
              isFollowing={isFollowingAccount(account.id)}
              onToggleFollow={() => void toggleFollowAccount(account)}
              onOpenProfile={() => openSocialProfile(account)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Bookmark,
  Compass,
  Cpu,
  Home,
  MoreHorizontal,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  User as UserIcon,
  Users,
  Wrench,
} from 'lucide-react';
import { IMAGE_ASSETS } from '../data/curatedKnowledge';
import { useTechPulse } from '../context/TechPulseContext';
import type { ScreenId } from '../types/techpulse';
import { FollowAccountRow } from './FollowAccountRow';
import { PWAInstallButton } from './PWAInstallButton';
import { TechPulseLogo } from './TechPulseLogo';
import { toHandle, VerifiedBadge } from './XPrimitives';

interface AppShellProps {
  children: React.ReactNode;
}

const LEFT_NAV_PRIMARY: {
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'briefing', label: 'Briefing', icon: BookOpen },
  { id: 'saved', label: 'Bookmarks', icon: Bookmark },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

const MORE_NAV_ITEMS: {
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'followers', label: 'People & Followers', icon: Users },
  { id: 'deep_dive', label: 'Deep Dive', icon: Cpu },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'trending', label: 'Trending Tech', icon: TrendingUp },
  { id: 'tools', label: 'New Tools', icon: Wrench },
  { id: 'verification', label: 'Source Trust', icon: ShieldCheck },
  { id: 'interests', label: 'Topics & Interests', icon: Compass },
  { id: 'settings', label: 'Settings & Privacy', icon: Settings },
];

const MOBILE_BOTTOM_NAV: {
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explore', label: 'Explore', icon: Search },
  { id: 'briefing', label: 'Briefing', icon: BookOpen },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    screen,
    navigateTo,
    user,
    preferences,
    profileMedia,
    unreadNotificationCount,
    stories,
    trending,
    connectorHealth,
    socialAccounts,
    suggestedAccounts,
    isFollowingAccount,
    toggleFollowAccount,
    openSocialProfile,
    openFollowersScreen,
  } = useTechPulse();

  const [moreOpen, setMoreOpen] = useState(false);
  const [railQuery, setRailQuery] = useState('');
  const moreRef = useRef<HTMLDivElement | null>(null);

  const liveOkCount = connectorHealth.filter((c) => c.status === 'ok').length;
  const userHandle = toHandle(preferences.displayName || 'reader');
  const avatarSrc = profileMedia.avatarDataUrl || user?.photoURL || IMAGE_ASSETS.defaultAvatar;
  const whoToFollowPool = (suggestedAccounts.length > 0 ? suggestedAccounts : socialAccounts).slice(0, 3);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    if (moreOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [moreOpen]);

  const isMoreScreenActive = MORE_NAV_ITEMS.some((item) => item.id === screen);

  return (
    <div className="min-h-screen bg-tp-bg text-tp-text">
      {/* Authentic X 3-Column Layout Container */}
      <div className="max-w-[1265px] mx-auto flex justify-center min-h-screen">
        {/* 1. Streamlined Left Navigation Rail */}
        <header className="hidden sm:flex flex-col justify-between w-[72px] xl:w-[265px] shrink-0 sticky top-0 h-screen px-2 xl:px-3 py-2 select-none">
          <div className="flex flex-col items-center xl:items-start gap-1.5">
            {/* Brand Mark (TXP Symbol + Tech+ Wordmark on wide viewports) */}
            <button
              type="button"
              onClick={() => navigateTo('home')}
              aria-label="Go to Tech+ Home"
              className="h-[52px] px-2 xl:px-3 rounded-full flex items-center justify-center hover:bg-tp-hover-strong transition-colors focus-visible:outline-2 focus-visible:outline-tp-accent"
            >
              <span className="xl:hidden">
                <TechPulseLogo size={32} showWordmark={false} />
              </span>
              <span className="hidden xl:inline-flex">
                <TechPulseLogo size={32} showWordmark />
              </span>
            </button>

            {/* Primary 5-Destination Nav Stack */}
            <nav aria-label="Primary navigation" className="w-full flex flex-col items-center xl:items-start gap-0.5">
              {LEFT_NAV_PRIMARY.map((item) => {
                const Icon = item.icon;
                const isActive = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                    className="group w-fit xl:w-auto flex items-center gap-5 p-3 xl:pr-6 rounded-full hover:bg-tp-hover-strong transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-tp-accent"
                  >
                    <Icon
                      className={`w-[26px] h-[26px] shrink-0 ${
                        isActive ? 'text-tp-text stroke-[2.4]' : 'text-tp-text stroke-[1.8]'
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`hidden xl:inline text-[20px] leading-6 ${
                        isActive ? 'font-bold text-tp-text' : 'font-normal text-tp-text'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}

              {/* "More" Menu (Deep Dive, Notifications, Trending, Tools, Source Trust, Interests, Settings) */}
              <div className="relative w-fit xl:w-auto" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => setMoreOpen((v) => !v)}
                  aria-expanded={moreOpen}
                  aria-label="More Tech+ sections"
                  className="flex items-center gap-5 p-3 xl:pr-6 rounded-full hover:bg-tp-hover-strong transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="relative flex items-center justify-center">
                    <MoreHorizontal
                      className={`w-[26px] h-[26px] shrink-0 ${
                        isMoreScreenActive ? 'text-tp-accent stroke-[2.4]' : 'text-tp-text'
                      }`}
                      aria-hidden="true"
                    />
                    {unreadNotificationCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-tp-accent" />
                    )}
                  </span>
                  <span
                    className={`hidden xl:inline text-[20px] leading-6 ${
                      isMoreScreenActive ? 'font-bold text-tp-text' : 'font-normal text-tp-text'
                    }`}
                  >
                    More
                  </span>
                </button>

                {moreOpen && (
                  <div
                    role="menu"
                    aria-label="More Tech+ sections"
                    className="absolute left-0 top-12 z-50 w-64 rounded-2xl bg-tp-bg border border-tp-border shadow-[0_0_15px_rgba(255,255,255,0.12)] py-2 overflow-hidden"
                  >
                    {MORE_NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = screen === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMoreOpen(false);
                            navigateTo(item.id);
                          }}
                          className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left text-[15px] font-bold hover:bg-tp-hover transition-colors ${
                            active ? 'text-tp-accent' : 'text-tp-text'
                          }`}
                        >
                          <span className="flex items-center gap-3.5">
                            <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </span>
                          {item.id === 'notifications' && unreadNotificationCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-tp-accent text-white text-[11px] font-bold tabular-nums">
                              {unreadNotificationCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>

            {/* Primary CTA + Install Tech+ PWA Button */}
            <div className="mt-2 w-full flex flex-col items-center xl:items-start gap-2.5">
              <button
                type="button"
                onClick={() => navigateTo('briefing')}
                aria-label="Start Daily Briefing"
                className="w-[52px] xl:w-[90%] h-[48px] rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white font-bold text-[16px] flex items-center justify-center transition-colors shadow-sm"
              >
                <BookOpen className="w-5 h-5 xl:hidden" aria-hidden="true" />
                <span className="hidden xl:inline whitespace-nowrap">Daily Briefing</span>
              </button>

              <PWAInstallButton variant="rail" />
            </div>
          </div>

          {/* Bottom Account Pill */}
          <button
            type="button"
            onClick={() => navigateTo('profile')}
            aria-label="Open user profile"
            className="w-full p-2.5 rounded-full hover:bg-tp-hover-strong transition-colors flex items-center justify-center xl:justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={avatarSrc}
                alt={preferences.displayName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-tp-border bg-tp-elevated shrink-0"
              />
              <div className="hidden xl:flex flex-col items-start min-w-0 text-left">
                <span className="text-[15px] font-bold text-tp-text truncate max-w-[130px]">
                  {preferences.displayName}
                </span>
                <span className="text-[13px] text-tp-text-secondary truncate max-w-[130px]">
                  {userHandle}
                </span>
              </div>
            </div>
            <MoreHorizontal className="hidden xl:block w-5 h-5 text-tp-text-secondary shrink-0" aria-hidden="true" />
          </button>
        </header>

        {/* 2. Center Timeline Viewport (Edge-to-edge 600px column bounded by 1px border-x) */}
        <main className="flex-1 w-full min-w-0 max-w-[600px] border-x border-tp-border min-h-screen pb-16 sm:pb-8 overflow-x-clip">
          {/* Mobile Compact Top Strip (< 640px) */}
          <div className="sm:hidden flex items-center justify-between px-3.5 h-[53px] border-b border-tp-border bg-tp-bg/90 backdrop-blur-md">
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              aria-label="Open Profile"
              className="min-w-[44px] min-h-[44px] flex items-center justify-start shrink-0"
            >
              <img
                src={avatarSrc}
                alt={preferences.displayName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-tp-border"
              />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('home')}
              aria-label="Tech+ Home"
              className="flex items-center gap-1.5"
            >
              <TechPulseLogo size={28} showWordmark />
            </button>

            <div className="flex items-center gap-1">
              <PWAInstallButton variant="compact" />
              <button
                type="button"
                onClick={() => navigateTo('settings')}
                aria-label="Open Settings"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-tp-text hover:bg-tp-hover-strong"
              >
                <Settings className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {children}
        </main>

        {/* 3. Right Intelligence & Trends Column */}
        <aside className="hidden lg:flex flex-col w-[350px] shrink-0 pl-7 pr-3 py-1.5 gap-3 sticky top-0 h-screen overflow-y-auto no-scrollbar">
          {/* Rounded-full Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateTo('search');
            }}
            className="sticky top-0 z-10 bg-tp-bg py-1"
          >
            <div className="flex items-center gap-3 h-[42px] px-4 rounded-full bg-tp-elevated border border-transparent focus-within:bg-tp-bg focus-within:border-tp-accent transition-colors">
              <Search className="w-[18px] h-[18px] text-tp-text-secondary shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={railQuery}
                onChange={(e) => setRailQuery(e.target.value)}
                onFocus={() => {
                  if (screen !== 'search') navigateTo('search');
                }}
                placeholder="Search Tech+"
                aria-label="Search Tech+"
                className="w-full bg-transparent text-[15px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none"
              />
            </div>
          </form>

          {/* What's happening (Trending Topics) */}
          <section className="rounded-2xl bg-tp-bg-secondary border border-tp-border overflow-hidden shrink-0">
            <h2 className="px-4 pt-3 pb-1.5 font-display font-extrabold text-[18px] leading-6 text-tp-text">
              What’s happening
            </h2>
            <div>
              {trending.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo('trending')}
                  className="w-full text-left px-4 py-2.5 hover:bg-tp-hover transition-colors flex flex-col gap-0.5"
                >
                  <span className="text-[12px] text-tp-text-secondary">
                    {item.category} · Trending
                  </span>
                  <span className="text-[14px] font-bold text-tp-text leading-5">
                    {item.name}
                  </span>
                  <span className="text-[12px] text-tp-text-secondary line-clamp-1">
                    {item.editorialImportance} importance · {item.sourceName}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigateTo('trending')}
              className="w-full text-left px-4 py-2.5 text-[14px] text-tp-accent hover:bg-tp-hover transition-colors"
            >
              Show more
            </button>
          </section>

          {/* Who to follow (X Social Connections Card) */}
          <section className="rounded-2xl bg-tp-bg-secondary border border-tp-border overflow-hidden shrink-0">
            <h2 className="px-4 pt-3 pb-1 font-display font-extrabold text-[18px] leading-6 text-tp-text">
              Who to follow
            </h2>
            <div className="divide-y divide-tp-border/60">
              {whoToFollowPool.map((acc) => (
                <FollowAccountRow
                  key={acc.id}
                  account={acc}
                  isFollowing={isFollowingAccount(acc.id)}
                  onToggleFollow={() => void toggleFollowAccount(acc)}
                  onOpenProfile={() => openSocialProfile(acc)}
                  compact
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => openFollowersScreen('discover')}
              className="w-full text-left px-4 py-2.5 text-[14px] text-tp-accent hover:bg-tp-hover transition-colors"
            >
              Show more
            </button>
          </section>

          {/* Live Multi-Source Streams Status */}
          <section className="rounded-2xl bg-tp-bg-secondary border border-tp-border overflow-hidden shrink-0">
            <h2 className="px-4 pt-3 pb-1.5 font-display font-extrabold text-[18px] leading-6 text-tp-text">
              Live Streams
            </h2>
            <div className="px-4 py-2.5 pb-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-[14px] font-bold text-tp-text truncate">
                    Multi-Source Feed
                  </span>
                  <VerifiedBadge variant="gold" />
                </div>
                <p className="text-[12px] text-tp-text-secondary tabular-nums">
                  {stories.length} daily posts ·{' '}
                  {connectorHealth.length > 0
                    ? `${liveOkCount}/${connectorHealth.length} feeds live`
                    : 'syncing feeds'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('verification')}
                className="px-3.5 py-1 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[13px] font-bold hover:opacity-90 shrink-0"
              >
                Sources
              </button>
            </div>
          </section>

          {/* Compact X Footer */}
          <footer className="px-4 pb-4 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-tp-text-secondary shrink-0">
            <button type="button" onClick={() => navigateTo('deep_dive')} className="hover:underline">
              Deep Dive
            </button>
            <button type="button" onClick={() => navigateTo('tools')} className="hover:underline">
              Tools
            </button>
            <button type="button" onClick={() => navigateTo('interests')} className="hover:underline">
              Topics
            </button>
            <button type="button" onClick={() => navigateTo('settings')} className="hover:underline">
              Settings
            </button>
            <span>© 2026 Tech+</span>
          </footer>
        </aside>
      </div>

      {/* Mobile Fixed Bottom Navigation (53px X bar) */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 h-[53px] bg-tp-bg/95 backdrop-blur-md border-t border-tp-border grid grid-cols-5 items-center"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = screen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              aria-label={item.label}
              className={`flex items-center justify-center min-h-[44px] h-full transition-colors ${
                isActive ? 'text-tp-text' : 'text-tp-text-secondary hover:text-tp-text'
              }`}
            >
              <Icon
                className={`w-[24px] h-[24px] ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
};

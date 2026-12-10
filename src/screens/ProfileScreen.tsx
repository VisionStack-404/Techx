import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, Calendar, Camera, Check, ImagePlus, MessageSquarePlus, RotateCcw, Settings, Users, X } from 'lucide-react';
import { PostComposer } from '../components/PostComposer';
import { SocialPostCard } from '../components/SocialPostCard';
import { StickyXHeader, toHandle, VerifiedBadge } from '../components/XPrimitives';
import { IMAGE_ASSETS } from '../data/curatedKnowledge';
import { useTechPulse } from '../context/TechPulseContext';
import { EXPLANATION_STYLES, type ExplanationStyle } from '../types/techpulse';
import { formatRelativeTime } from '../utils/intelligence';
import {
  compressProfileImage,
  getPresetBannerById,
  PRESET_TECH_BANNERS,
} from '../utils/mediaUpload';
import { normalizeSocialHandle } from '../utils/social';

export const ProfileScreen: React.FC = () => {
  const {
    user,
    authError,
    preferences,
    updatePreferences,
    profileMedia,
    updateProfileMedia,
    resetProfileMedia,
    savedItems,
    readingHistory,
    completedBriefingIds,
    completedModuleIds,
    navigateTo,
    signInWithGoogle,
    followersCount,
    followingCount,
    openFollowersScreen,
    userSocialPosts,
    toggleLikeSocialPost,
    toggleRepostSocialPost,
    deleteSocialPost,
  } = useTechPulse();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [nameInput, setNameInput] = useState(preferences.displayName);
  const [bioInput, setBioInput] = useState(preferences.bio || '');
  const [draftBannerPreset, setDraftBannerPreset] = useState(
    preferences.bannerPresetId || 'txp-horizon'
  );
  const [draftAvatar, setDraftAvatar] = useState<string | undefined>(profileMedia.avatarDataUrl);
  const [draftBanner, setDraftBanner] = useState<string | undefined>(profileMedia.bannerDataUrl);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadingKind, setUploadingKind] = useState<'avatar' | 'banner' | null>(null);
  const [activeTab, setActiveTab] = useState<'posts' | 'history' | 'interests' | 'preferences'>('posts');

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  const articlesReadCount = readingHistory.filter((h) => h.itemType === 'article').length;
  const topicsExplored = Array.from(new Set(readingHistory.map((h) => h.category)));
  const myUid = user?.uid || 'local-user';
  const myHandle = normalizeSocialHandle(preferences.displayName);
  const myPosts = useMemo(
    () =>
      userSocialPosts.filter(
        (p) => p.authorUid === myUid || p.authorHandle.toLowerCase() === myHandle.toLowerCase()
      ),
    [userSocialPosts, myUid, myHandle]
  );

  const currentAvatarUrl =
    profileMedia.avatarDataUrl || user?.photoURL || IMAGE_ASSETS.defaultAvatar;
  const activePreset = getPresetBannerById(preferences.bannerPresetId);

  const openEditModal = () => {
    setNameInput(preferences.displayName);
    setBioInput(preferences.bio || '');
    setDraftBannerPreset(preferences.bannerPresetId || 'txp-horizon');
    setDraftAvatar(profileMedia.avatarDataUrl);
    setDraftBanner(profileMedia.bannerDataUrl);
    setUploadError(null);
    setEditModalOpen(true);
  };

  const handleFilePicked = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'avatar' | 'banner'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    setUploadingKind(kind);
    try {
      const dataUrl = await compressProfileImage(file, kind);
      if (kind === 'avatar') {
        setDraftAvatar(dataUrl);
      } else {
        setDraftBanner(dataUrl);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setUploadingKind(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = nameInput.trim().slice(0, 80) || preferences.displayName;
    const safeBio = bioInput.trim().slice(0, 160);
    updateProfileMedia({
      avatarDataUrl: draftAvatar,
      bannerDataUrl: draftBanner,
    });
    await updatePreferences({
      displayName: safeName,
      bio: safeBio,
      bannerPresetId: draftBannerPreset,
    });
    setEditModalOpen(false);
  };

  const draftPreset = getPresetBannerById(draftBannerPreset);

  return (
    <div className="w-full">
      <StickyXHeader
        title={preferences.displayName}
        subtitle={`${readingHistory.length} items read`}
        onBack={() => navigateTo('home')}
        rightSlot={
          <button
            type="button"
            onClick={() => navigateTo('settings')}
            aria-label="Open Settings"
            className="w-9 h-9 rounded-full flex items-center justify-center text-tp-text hover:bg-tp-hover-strong"
          >
            <Settings className="w-5 h-5" aria-hidden="true" />
          </button>
        }
      />

      {/* X Profile Cover Banner (Uploaded Custom Image OR Selected Tech Preset) */}
      <div className="h-[150px] sm:h-[190px] bg-tp-bg-secondary border-b border-tp-border relative overflow-hidden">
        {profileMedia.bannerDataUrl ? (
          <img
            src={profileMedia.bannerDataUrl}
            alt="Profile cover banner"
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full"
            style={{
              backgroundImage: activePreset.backgroundCss,
              backgroundSize: activePreset.id === 'circuit-grid' ? '24px 24px, 24px 24px, 100% 100%, 100% 100%' : 'cover',
            }}
          />
        )}
      </div>

      {/* Avatar + Action Row */}
      <div className="px-4 pb-4 border-b border-tp-border">
        <div className="flex items-end justify-between -mt-12 mb-3 relative z-10">
          <img
            src={currentAvatarUrl}
            alt={preferences.displayName}
            referrerPolicy="no-referrer"
            className="w-24 h-24 rounded-full object-cover border-4 border-tp-bg bg-tp-elevated"
          />

          <div className="flex items-center gap-2 pt-12">
            {!user && (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-4 py-1.5 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[14px] font-bold hover:opacity-90"
              >
                Sign in to Sync
              </button>
            )}
            <button
              type="button"
              onClick={openEditModal}
              className="px-4 py-1.5 rounded-full border border-tp-border text-[14px] font-bold text-tp-text hover:bg-tp-hover-strong transition-colors"
            >
              Edit profile
            </button>
          </div>
        </div>

        {authError && (
          <p
            role="alert"
            className="mb-3 px-3.5 py-2 rounded-xl bg-tp-danger/10 border border-tp-danger/30 text-[13px] text-tp-danger"
          >
            {authError}
          </p>
        )}

        {/* Name, Handle, Bio */}
        <div className="space-y-0.5">
          <div className="flex items-center gap-1">
            <h2 className="font-display text-xl font-extrabold text-tp-text">
              {preferences.displayName}
            </h2>
            <VerifiedBadge variant="blue" />
          </div>
          <p className="text-[14px] text-tp-text-secondary">
            {toHandle(preferences.displayName)}
            {user?.email ? ` · ${user.email}` : ''}
          </p>
        </div>

        <p className="mt-2.5 text-[15px] text-tp-text leading-5">
          {preferences.bio ||
            `${preferences.experienceLevel} · Prefers ${preferences.explanationStyle.toLowerCase()}.`}
        </p>

        <div className="mt-2 flex items-center gap-1.5 text-[14px] text-tp-text-secondary">
          <Calendar className="w-4 h-4" aria-hidden="true" />
          <span>Tech+ Reader · {preferences.readingSpeedWpm} wpm reading pace</span>
        </div>

        {/* X-style Following / Followers Row + Activity Counts */}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[14px] tabular-nums">
          <button
            type="button"
            onClick={() => openFollowersScreen('following')}
            aria-label={`View ${followingCount} accounts you follow`}
            className="hover:underline text-left"
          >
            <strong className="text-tp-text">{followingCount}</strong>{' '}
            <span className="text-tp-text-secondary">Following</span>
          </button>
          <button
            type="button"
            onClick={() => openFollowersScreen('followers')}
            aria-label={`View ${followersCount} followers`}
            className="hover:underline text-left"
          >
            <strong className="text-tp-text">{followersCount}</strong>{' '}
            <span className="text-tp-text-secondary">Followers</span>
          </button>
          <button
            type="button"
            onClick={() => openFollowersScreen('discover')}
            className="inline-flex items-center gap-1 text-[13px] font-bold text-tp-accent hover:underline"
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Connect</span>
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-tp-text-secondary tabular-nums">
          <span>
            <strong className="text-tp-text">{articlesReadCount}</strong> Read
          </span>
          <span>
            <strong className="text-tp-text">{completedBriefingIds.length}</strong> Briefings
          </span>
          <span>
            <strong className="text-tp-text">{completedModuleIds.length}</strong> Modules
          </span>
          <span>
            <strong className="text-tp-text">{savedItems.length}</strong> Saved
          </span>
        </div>
      </div>

      {/* Profile Underline Tabs */}
      <div className="grid grid-cols-4 h-[48px] border-b border-tp-border">
        {(
          [
            { id: 'posts', label: 'Posts' },
            { id: 'history', label: 'History' },
            { id: 'interests', label: 'Topics' },
            { id: 'preferences', label: 'Clarity' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="relative flex items-center justify-center hover:bg-tp-hover whitespace-nowrap"
            >
              <span
                className={`text-[14px] ${
                  active ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
                }`}
              >
                {tab.label}
              </span>
              {active && <span className="absolute bottom-0 w-14 h-1 rounded-full bg-tp-accent" />}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'posts' && (
        <section>
          <PostComposer />
          {myPosts.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2 border-b border-tp-border">
              <MessageSquarePlus className="w-6 h-6 text-tp-accent mx-auto" aria-hidden="true" />
              <p className="text-[15px] font-bold text-tp-text">Share your first tech post</p>
              <p className="text-[14px] text-tp-text-secondary max-w-sm mx-auto">
                Updates you write above appear here and in the feeds of your {followersCount}{' '}
                followers.
              </p>
            </div>
          ) : (
            <div>
              {myPosts.map((post) => (
                <SocialPostCard
                  key={post.id}
                  post={{
                    ...post,
                    authorAvatarUrl: post.authorAvatarUrl || currentAvatarUrl,
                  }}
                  isOwnPost
                  onOpenAuthor={() => {}}
                  onToggleLike={() => toggleLikeSocialPost(post.id)}
                  onToggleRepost={() => toggleRepostSocialPost(post.id)}
                  onDelete={() => void deleteSocialPost(post.id)}
                />
              ))}
            </div>
          )}
        </section>
      )}
      {activeTab === 'history' && (
        <section>
          {topicsExplored.length > 0 && (
            <div className="px-4 py-2.5 border-b border-tp-border text-[13px] text-tp-text-secondary">
              Explored: {topicsExplored.join(' · ')}
            </div>
          )}

          {readingHistory.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2 border-b border-tp-border">
              <BookOpen className="w-6 h-6 text-tp-accent mx-auto" aria-hidden="true" />
              <p className="text-[15px] font-bold text-tp-text">No reading history yet</p>
              <p className="text-[14px] text-tp-text-secondary">
                Stories, briefings, and Deep Dive modules you open will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-tp-border">
              {readingHistory.slice(0, 15).map((entry) => (
                <li
                  key={entry.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-tp-hover"
                >
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-tp-text truncate">{entry.title}</p>
                    <p className="text-[13px] text-tp-text-secondary capitalize">
                      {entry.itemType} · {entry.category} · {formatRelativeTime(entry.completedAt)}
                    </p>
                  </div>
                  <span className="text-[13px] text-tp-text-secondary tabular-nums shrink-0">
                    {entry.durationMinutes}m
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {activeTab === 'interests' && (
        <section className="px-4 py-5 space-y-4 border-b border-tp-border">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-[15px] text-tp-text">
              Followed Topics ({preferences.interests.length})
            </h3>
            <button
              type="button"
              onClick={() => navigateTo('interests')}
              className="px-4 py-1.5 rounded-full bg-tp-accent text-white text-[13px] font-bold hover:bg-tp-accent-hover"
            >
              Edit topics
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {preferences.interests.length > 0 ? (
              preferences.interests.map((topic) => (
                <span
                  key={topic}
                  className="px-3.5 py-1.5 rounded-full bg-tp-elevated text-[13px] font-medium text-tp-text"
                >
                  {topic}
                </span>
              ))
            ) : (
              <p className="text-[14px] text-tp-text-secondary">No specific interests selected yet.</p>
            )}
          </div>
        </section>
      )}

      {activeTab === 'preferences' && (
        <section className="px-4 py-5 space-y-3 border-b border-tp-border">
          <label htmlFor="profile-exp-style" className="block text-[14px] font-bold text-tp-text">
            Default Explanation Level
          </label>
          <select
            id="profile-exp-style"
            value={preferences.explanationStyle}
            onChange={(e) =>
              void updatePreferences({ explanationStyle: e.target.value as ExplanationStyle })
            }
            className="w-full px-4 py-2.5 rounded-full bg-tp-elevated text-[14px] text-tp-text focus:outline-none"
          >
            {EXPLANATION_STYLES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </section>
      )}

      {/* X-Style Edit Profile Modal (Avatar Upload + Banner Upload + Preset Tech Banners) */}
      {editModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-[580px] sm:rounded-2xl bg-tp-bg border border-tp-border flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Modal Top Bar */}
            <div className="px-4 h-[53px] border-b border-tp-border flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  aria-label="Close edit profile modal"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-tp-text hover:bg-tp-hover-strong"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
                <h2 id="edit-profile-title" className="font-display text-[19px] font-extrabold text-tp-text">
                  Edit profile
                </h2>
              </div>

              <button
                type="submit"
                disabled={uploadingKind !== null}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[14px] font-bold hover:opacity-90 disabled:opacity-50"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Save</span>
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto pb-6">
              {/* Editable Cover Banner */}
              <div className="relative h-[160px] bg-tp-bg-secondary border-b border-tp-border overflow-hidden">
                {draftBanner ? (
                  <img
                    src={draftBanner}
                    alt="Cover banner preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full"
                    style={{
                      backgroundImage: draftPreset.backgroundCss,
                      backgroundSize:
                        draftPreset.id === 'circuit-grid'
                          ? '24px 24px, 24px 24px, 100% 100%, 100% 100%'
                          : 'cover',
                    }}
                  />
                )}

                <div className="absolute inset-0 bg-black/35 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => bannerInputRef.current?.click()}
                    aria-label="Upload cover banner image"
                    className="w-11 h-11 rounded-full bg-black/70 hover:bg-black/85 text-white flex items-center justify-center border border-white/20 transition-colors"
                  >
                    <ImagePlus className="w-5 h-5" aria-hidden="true" />
                  </button>
                  {draftBanner && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftBanner(undefined);
                        resetProfileMedia('banner');
                      }}
                      aria-label="Remove uploaded cover banner"
                      className="w-11 h-11 rounded-full bg-black/70 hover:bg-black/85 text-white flex items-center justify-center border border-white/20 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/*"
                  aria-label="Cover banner file input"
                  onChange={(e) => void handleFilePicked(e, 'banner')}
                  className="hidden"
                />
              </div>

              {/* Editable Circular Profile Avatar */}
              <div className="px-4 flex items-end justify-between -mt-11 mb-4 relative z-10">
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-tp-bg bg-tp-elevated">
                  <img
                    src={draftAvatar || user?.photoURL || IMAGE_ASSETS.defaultAvatar}
                    alt="Profile picture preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="Upload profile picture"
                    className="absolute inset-0 bg-black/45 hover:bg-black/60 text-white flex items-center justify-center transition-colors"
                  >
                    <Camera className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    aria-label="Profile picture file input"
                    onChange={(e) => void handleFilePicked(e, 'avatar')}
                    className="hidden"
                  />
                </div>

                {draftAvatar && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftAvatar(undefined);
                      resetProfileMedia('avatar');
                    }}
                    className="text-[13px] font-bold text-tp-accent hover:underline"
                  >
                    Reset photo
                  </button>
                )}
              </div>

              <div className="px-4 space-y-5">
                {uploadError && (
                  <p role="alert" className="text-[13px] font-medium text-tp-danger">
                    {uploadError}
                  </p>
                )}

                {/* Preset Tech Banners Selector */}
                <div className="space-y-2">
                  <p className="text-[13px] font-bold text-tp-text-secondary">
                    Preset Tech Banners (or upload your own above)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PRESET_TECH_BANNERS.map((preset) => {
                      const active = !draftBanner && draftBannerPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setDraftBanner(undefined);
                            setDraftBannerPreset(preset.id);
                          }}
                          className={`rounded-xl overflow-hidden border text-left transition-all ${
                            active
                              ? 'border-tp-accent ring-1 ring-tp-accent'
                              : 'border-tp-border hover:border-tp-text-secondary'
                          }`}
                        >
                          <div
                            className="h-11 w-full"
                            style={{
                              backgroundImage: preset.backgroundCss,
                              backgroundSize:
                                preset.id === 'circuit-grid'
                                  ? '16px 16px, 16px 16px, 100% 100%, 100% 100%'
                                  : 'cover',
                            }}
                          />
                          <div className="px-2 py-1 text-[11px] font-bold text-tp-text bg-tp-bg-secondary truncate">
                            {preset.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Display Name Field */}
                <div className="space-y-1.5">
                  <label htmlFor="edit-display-name" className="block text-[13px] font-bold text-tp-text-secondary">
                    Name
                  </label>
                  <input
                    id="edit-display-name"
                    type="text"
                    value={nameInput}
                    maxLength={80}
                    required
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-tp-elevated border border-tp-border text-[15px] text-tp-text focus:outline-none focus:border-tp-accent"
                  />
                </div>

                {/* Bio Field */}
                <div className="space-y-1.5">
                  <label htmlFor="edit-bio" className="block text-[13px] font-bold text-tp-text-secondary">
                    Bio
                  </label>
                  <textarea
                    id="edit-bio"
                    rows={3}
                    maxLength={160}
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    placeholder="What technologies are you tracking on Tech+?"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-tp-elevated border border-tp-border text-[15px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none focus:border-tp-accent resize-none"
                  />
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

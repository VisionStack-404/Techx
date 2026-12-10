import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  onAuthStateChanged,
  OperationType,
  signInWithPopup,
  signOut,
  type User,
} from '../firebase';
import {
  BRIEFING_ARCHIVES,
  CURATED_STORIES,
  CURATED_TOOLS,
  CURATED_TRENDING,
  INITIAL_NOTIFICATIONS,
  LEARNING_MODULES,
} from '../data/curatedKnowledge';
import type { ConnectorHealth } from '../server/connectors';
import type {
  BriefingArchive,
  LearningModule,
  NotificationItem,
  ProfileMedia,
  ReadingHistoryEntry,
  SavedCollection,
  SavedItem,
  ScreenId,
  SocialAccount,
  TechCategory,
  TechStory,
  TechTool,
  TrendingItem,
  UserPreferences,
  UserSocialPost,
} from '../types/techpulse';
import {
  buildFollowDocId,
  COMMUNITY_SOCIAL_ACCOUNTS,
  computeSocialGraphLists,
  DEFAULT_FOLLOWED_ACCOUNT_IDS,
  mergeSocialAccounts,
  normalizeSocialHandle,
  SEEDED_SOCIAL_POSTS,
  validateSocialPostInput,
} from '../utils/social';

const STORAGE_KEYS = {
  prefs: 'techpulse_prefs_v1',
  collections: 'techpulse_collections_v1',
  saved: 'techpulse_saved_v1',
  history: 'techpulse_history_v1',
  notifications: 'techpulse_notifications_v1',
  recentSearches: 'techpulse_searches_v1',
  completedBriefings: 'techpulse_completed_briefings_v1',
  completedModules: 'techpulse_completed_modules_v1',
  profileMedia: 'techplus_profile_media_v1',
  cachedLiveFeed: 'techplus_cached_feed_v1',
  followedAccounts: 'techplus_followed_accounts_v1',
  discoveredCreators: 'techplus_discovered_creators_v1',
  socialPosts: 'techplus_social_posts_v1',
  socialPostLikes: 'techplus_social_post_likes_v1',
  socialPostReposts: 'techplus_social_post_reposts_v1',
};

const DEFAULT_COLLECTIONS: SavedCollection[] = [
  { id: 'col-ai-eng', name: 'AI Engineering', description: 'Agents, model architectures, and inference systems', createdAt: '2026-12-01T00:00:00Z' },
  { id: 'col-cloud', name: 'Cloud Computing', description: 'Kubernetes, eBPF, and distributed infra', createdAt: '2026-12-01T00:00:00Z' },
  { id: 'col-data', name: 'Data Engineering', description: 'Columnar engines, lakehouses, and pipelines', createdAt: '2026-12-01T00:00:00Z' },
  { id: 'col-career', name: 'Career Preparation', description: 'Skills, interviews, and architecture study notes', createdAt: '2026-12-01T00:00:00Z' },
  { id: 'col-tools', name: 'Developer Tools', description: 'Verified developer CLIs, linters, and runtimes', createdAt: '2026-12-01T00:00:00Z' },
  { id: 'col-research', name: 'Research Papers', description: 'arXiv preprints and empirical benchmarks', createdAt: '2026-12-01T00:00:00Z' },
];

const DEFAULT_PREFS: UserPreferences = {
  displayName: 'Guest Explorer',
  interests: [
    'Artificial Intelligence',
    'AI Agents',
    'Software Development',
    'Cloud Computing',
    'Open Source',
  ],
  experienceLevel: 'Intermediate',
  explanationStyle: 'Balanced technical explanations',
  theme: 'dark',
  notificationFrequency: 'daily',
  onboardingCompleted: true,
  interestsCompleted: true,
  readingSpeedWpm: 200,
  language: 'English',
  bannerPresetId: 'txp-horizon',
  bio: 'Following daily technology intelligence across AI, open-source repositories, and systems engineering.',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted modes
  }
}

interface TechPulseContextValue {
  user: User | null;
  authReady: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;

  screen: ScreenId;
  selectedStoryId: string;
  selectedModuleId: string;
  activeTopicFilter: string;
  navigateTo: (screen: ScreenId, opts?: { storyId?: string; moduleId?: string; topic?: string }) => void;

  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  profileMedia: ProfileMedia;
  updateProfileMedia: (patch: Partial<ProfileMedia>) => void;
  resetProfileMedia: (target?: 'avatar' | 'banner' | 'all') => void;

  stories: TechStory[];
  tools: TechTool[];
  trending: TrendingItem[];
  modules: LearningModule[];
  briefingArchives: BriefingArchive[];

  liveFeedLoading: boolean;
  liveFeedError: string | null;
  connectorHealth: ConnectorHealth[];
  lastIngestedAt: string | null;
  refreshLiveFeed: (force?: boolean) => Promise<void>;

  collections: SavedCollection[];
  savedItems: SavedItem[];
  isItemSaved: (itemId: string) => boolean;
  toggleSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => Promise<void>;
  createCollection: (name: string, description: string) => Promise<void>;
  moveSavedItemToCollection: (itemId: string, collectionId: string) => Promise<void>;

  readingHistory: ReadingHistoryEntry[];
  recordReadCompletion: (entry: Omit<ReadingHistoryEntry, 'id' | 'completedAt'>) => Promise<void>;
  completedBriefingIds: string[];
  completedModuleIds: string[];

  notifications: NotificationItem[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  resetAllLocalData: () => Promise<void>;

  // Social Media Follower Graph & User Posts
  socialAccounts: SocialAccount[];
  followedAccountIds: string[];
  followingList: SocialAccount[];
  followersList: SocialAccount[];
  suggestedAccounts: SocialAccount[];
  followingCount: number;
  followersCount: number;
  isFollowingAccount: (accountId: string) => boolean;
  toggleFollowAccount: (account: SocialAccount) => Promise<void>;
  followTabMode: 'followers' | 'following' | 'discover';
  setFollowTabMode: (tab: 'followers' | 'following' | 'discover') => void;
  openFollowersScreen: (tab?: 'followers' | 'following' | 'discover') => void;
  selectedSocialProfile: SocialAccount | null;
  openSocialProfile: (account: SocialAccount) => void;
  userSocialPosts: UserSocialPost[];
  publishSocialPost: (
    content: string,
    category: TechCategory,
    linkUrl?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleLikeSocialPost: (postId: string) => void;
  toggleRepostSocialPost: (postId: string) => void;
  deleteSocialPost: (postId: string) => Promise<void>;
}

const TechPulseContext = createContext<TechPulseContextValue | null>(null);

export const TechPulseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    readStorage(STORAGE_KEYS.prefs, DEFAULT_PREFS)
  );
  const preferencesRef = useRef<UserPreferences>(preferences);
  preferencesRef.current = preferences;

  const [profileMedia, setProfileMedia] = useState<ProfileMedia>(() =>
    readStorage(STORAGE_KEYS.profileMedia, {})
  );

  // Streamlined PWA startup: route straight into the live X-style Home timeline
  const [screen, setScreen] = useState<ScreenId>('home');

  const [selectedStoryId, setSelectedStoryId] = useState<string>(CURATED_STORIES[0].id);
  const [selectedModuleId, setSelectedModuleId] = useState<string>(LEARNING_MODULES[0].id);
  const [activeTopicFilter, setActiveTopicFilter] = useState<string>('All');

  const [liveStories, setLiveStories] = useState<TechStory[]>(() =>
    readStorage<TechStory[]>(STORAGE_KEYS.cachedLiveFeed, [])
  );
  const [liveFeedLoading, setLiveFeedLoading] = useState(false);
  const [liveFeedError, setLiveFeedError] = useState<string | null>(null);
  const [connectorHealth, setConnectorHealth] = useState<ConnectorHealth[]>([]);
  const [lastIngestedAt, setLastIngestedAt] = useState<string | null>(null);

  const [collections, setCollections] = useState<SavedCollection[]>(() =>
    readStorage(STORAGE_KEYS.collections, DEFAULT_COLLECTIONS)
  );
  const [savedItems, setSavedItems] = useState<SavedItem[]>(() =>
    readStorage(STORAGE_KEYS.saved, [])
  );
  const savedItemsRef = useRef<SavedItem[]>(savedItems);
  savedItemsRef.current = savedItems;
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryEntry[]>(() =>
    readStorage(STORAGE_KEYS.history, [])
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    readStorage(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.recentSearches, [
      'AI agent frameworks',
      'KV cache compression',
      'GitHub Actions SHA pinning',
    ])
  );
  const [completedBriefingIds, setCompletedBriefingIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.completedBriefings, ['briefing-2026-12-08'])
  );
  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.completedModules, [])
  );

  // Social Graph State
  const [followedAccountIds, setFollowedAccountIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.followedAccounts, DEFAULT_FOLLOWED_ACCOUNT_IDS)
  );
  const followedAccountIdsRef = useRef<string[]>(followedAccountIds);
  followedAccountIdsRef.current = followedAccountIds;

  const [discoveredCreators, setDiscoveredCreators] = useState<SocialAccount[]>(() =>
    readStorage(STORAGE_KEYS.discoveredCreators, [])
  );
  const [remoteProfiles, setRemoteProfiles] = useState<SocialAccount[]>([]);
  const [remoteFollowerUids, setRemoteFollowerUids] = useState<string[]>([]);
  const [followTabMode, setFollowTabMode] = useState<'followers' | 'following' | 'discover'>('followers');
  const [selectedSocialProfileId, setSelectedSocialProfileId] = useState<string | null>(null);

  const [localSocialPosts, setLocalSocialPosts] = useState<UserSocialPost[]>(() =>
    readStorage(STORAGE_KEYS.socialPosts, SEEDED_SOCIAL_POSTS)
  );
  const [remoteSocialPosts, setRemoteSocialPosts] = useState<UserSocialPost[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.socialPostLikes, [])
  );
  const [repostedPostIds, setRepostedPostIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.socialPostReposts, [])
  );

  // Apply Dark / Light / System theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'dark' | 'light') => {
      if (mode === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    if (preferences.theme === 'system') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mql.matches ? 'dark' : 'light');
      const listener = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
      mql.addEventListener('change', listener);
      return () => mql.removeEventListener('change', listener);
    }

    apply(preferences.theme);
  }, [preferences.theme]);

  // Persist local copies
  useEffect(() => writeStorage(STORAGE_KEYS.prefs, preferences), [preferences]);
  useEffect(() => writeStorage(STORAGE_KEYS.collections, collections), [collections]);
  useEffect(() => writeStorage(STORAGE_KEYS.saved, savedItems), [savedItems]);
  useEffect(() => writeStorage(STORAGE_KEYS.history, readingHistory), [readingHistory]);
  useEffect(() => writeStorage(STORAGE_KEYS.notifications, notifications), [notifications]);
  useEffect(() => writeStorage(STORAGE_KEYS.recentSearches, recentSearches), [recentSearches]);
  useEffect(() => writeStorage(STORAGE_KEYS.completedBriefings, completedBriefingIds), [completedBriefingIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.completedModules, completedModuleIds), [completedModuleIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.profileMedia, profileMedia), [profileMedia]);
  useEffect(() => writeStorage(STORAGE_KEYS.followedAccounts, followedAccountIds), [followedAccountIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.discoveredCreators, discoveredCreators), [discoveredCreators]);
  useEffect(() => writeStorage(STORAGE_KEYS.socialPosts, localSocialPosts), [localSocialPosts]);
  useEffect(() => writeStorage(STORAGE_KEYS.socialPostLikes, likedPostIds), [likedPostIds]);
  useEffect(() => writeStorage(STORAGE_KEYS.socialPostReposts, repostedPostIds), [repostedPostIds]);

  // Sync Firebase Auth & hydrate Firestore profile/collections when authenticated
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) return;

      const uid = nextUser.uid;
      const userRef = doc(db, 'users', uid);

      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          setPreferences((prev) => ({
            ...prev,
            displayName: typeof data.displayName === 'string' ? data.displayName : prev.displayName,
            email: typeof data.email === 'string' ? data.email : nextUser.email || undefined,
            experienceLevel: data.experienceLevel || prev.experienceLevel,
            explanationStyle: data.explanationStyle || prev.explanationStyle,
            interests: Array.isArray(data.interests) ? (data.interests as TechCategory[]) : prev.interests,
            theme: data.theme || prev.theme,
            notificationFrequency: data.notificationFrequency || prev.notificationFrequency,
            onboardingCompleted: true,
            interestsCompleted: true,
          }));
        } else {
          const cur = preferencesRef.current;
          const initialName = (nextUser.displayName || nextUser.email?.split('@')[0] || cur.displayName || 'Tech+ Reader').slice(0, 80);
          await setDoc(userRef, {
            uid,
            displayName: initialName,
            email: (nextUser.email || '').slice(0, 160),
            experienceLevel: cur.experienceLevel,
            explanationStyle: cur.explanationStyle,
            interests: cur.interests.slice(0, 18),
            theme: cur.theme,
            notificationFrequency: cur.notificationFrequency,
            briefingsCompleted: completedBriefingIds.length,
            articlesRead: readingHistory.filter((h) => h.itemType === 'article').length,
            modulesCompleted: completedModuleIds.length,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setPreferences((prev) => ({
            ...prev,
            displayName: initialName,
            email: nextUser.email || undefined,
          }));
        }

        // Load user's saved collections & saved items (bounded query with where ownerUid == uid)
        const colQ = query(
          collection(db, 'users', uid, 'collections'),
          where('ownerUid', '==', uid),
          limit(30)
        );
        const colSnap = await getDocs(colQ);
        if (!colSnap.empty) {
          const loadedCols: SavedCollection[] = colSnap.docs.map((d) => ({
            id: d.id,
            name: String(d.data().name || 'Collection'),
            description: String(d.data().description || ''),
            createdAt: new Date().toISOString(),
          }));
          setCollections((prev) => {
            const existingIds = new Set(loadedCols.map((c) => c.id));
            return [...loadedCols, ...prev.filter((p) => !existingIds.has(p.id))];
          });
        }

        const savedQ = query(
          collection(db, 'users', uid, 'savedItems'),
          where('ownerUid', '==', uid),
          limit(50)
        );
        const savedSnap = await getDocs(savedQ);
        if (!savedSnap.empty) {
          const loadedItems: SavedItem[] = savedSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              itemType: data.itemType,
              itemId: String(data.itemId),
              title: String(data.title),
              subtitle: String(data.subtitle || ''),
              category: String(data.category),
              collectionId: String(data.collectionId || 'col-ai-eng'),
              url: data.url ? String(data.url) : undefined,
              savedAt: new Date().toISOString(),
            };
          });
          setSavedItems(loadedItems);
        }

        // Sync user's non-PII publicProfile for social discovery & followers
        const curPrefs = preferencesRef.current;
        const pubName = (
          nextUser.displayName ||
          curPrefs.displayName ||
          nextUser.email?.split('@')[0] ||
          'Tech+ Reader'
        ).slice(0, 80);
        const pubRef = doc(db, 'publicProfiles', uid);
        const pubSnap = await getDoc(pubRef);
        const avatarHint =
          nextUser.photoURL && nextUser.photoURL.startsWith('http')
            ? nextUser.photoURL.slice(0, 300)
            : '';
        if (!pubSnap.exists()) {
          await setDoc(pubRef, {
            uid,
            displayName: pubName,
            handle: normalizeSocialHandle(pubName),
            bio: (curPrefs.bio || '').slice(0, 160),
            ...(avatarHint ? { avatarHint } : {}),
            bannerPresetId: (curPrefs.bannerPresetId || 'txp-horizon').slice(0, 40),
            isDiscoverable: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        // Load discoverable Tech+ members
        const pubQ = query(
          collection(db, 'publicProfiles'),
          where('isDiscoverable', '==', true),
          limit(40)
        );
        const pubListSnap = await getDocs(pubQ);
        const loadedProfiles: SocialAccount[] = pubListSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            uid: String(data.uid || d.id),
            displayName: String(data.displayName || 'Tech+ Member'),
            handle: String(data.handle || normalizeSocialHandle(String(data.displayName || 'member'))),
            bio: String(data.bio || 'Tech+ community member'),
            category: 'Artificial Intelligence',
            avatarUrl: typeof data.avatarHint === 'string' && data.avatarHint ? data.avatarHint : undefined,
            bannerPresetId: String(data.bannerPresetId || 'txp-horizon'),
            accountKind: 'member',
            verified: false,
            followersCount: 1,
            followingCount: 1,
            isRealUser: true,
          };
        });
        setRemoteProfiles(loadedProfiles);

        // Load user's outgoing following edges & incoming follower edges
        const followingQ = query(
          collection(db, 'follows'),
          where('followerUid', '==', uid),
          limit(100)
        );
        const followingSnap = await getDocs(followingQ);
        if (!followingSnap.empty) {
          const remoteTargetIds = followingSnap.docs.map((d) => String(d.data().targetUid));
          setFollowedAccountIds((prev) => Array.from(new Set([...prev, ...remoteTargetIds])));
        }

        const followersQ = query(
          collection(db, 'follows'),
          where('targetUid', '==', uid),
          limit(100)
        );
        const followersSnap = await getDocs(followersQ);
        setRemoteFollowerUids(followersSnap.docs.map((d) => String(d.data().followerUid)));

        // Load visible socialPosts from Firestore community
        const postsQ = query(
          collection(db, 'socialPosts'),
          where('isVisible', '==', true),
          limit(40)
        );
        const postsSnap = await getDocs(postsQ);
        if (!postsSnap.empty) {
          const loadedPosts: UserSocialPost[] = postsSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorUid: String(data.authorUid),
              authorName: String(data.authorName || 'Tech+ Member'),
              authorHandle: String(data.authorHandle || '@techplus'),
              content: String(data.content || ''),
              category: (data.category as TechCategory) || 'Artificial Intelligence',
              linkUrl: typeof data.linkUrl === 'string' && data.linkUrl ? data.linkUrl : undefined,
              createdAt:
                data.createdAt && typeof data.createdAt.toDate === 'function'
                  ? data.createdAt.toDate().toISOString()
                  : new Date().toISOString(),
              likesCount: 0,
              repostsCount: 0,
            };
          });
          setRemoteSocialPosts(loadedPosts);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshLiveFeed = useCallback(async (force = false) => {
    setLiveFeedLoading(true);
    setLiveFeedError(null);
    try {
      const res = await fetch(`/api/feed/live${force ? '?refresh=1' : ''}`);
      if (!res.ok) {
        throw new Error(`Feed service returned HTTP ${res.status}`);
      }
      const data = await res.json();
      if (Array.isArray(data.stories)) {
        setLiveStories(data.stories);
        writeStorage(STORAGE_KEYS.cachedLiveFeed, data.stories.slice(0, 120));
      }
      if (Array.isArray(data.health)) {
        setConnectorHealth(data.health);
      }
      if (data.ingestedAt) {
        setLastIngestedAt(data.ingestedAt);
      }
    } catch (err) {
      setLiveFeedError(err instanceof Error ? err.message : 'Unable to reach live connectors');
    } finally {
      setLiveFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshLiveFeed(false);
  }, [refreshLiveFeed]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed');
      return false;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      setPreferences((prev) => ({
        ...prev,
        email: undefined,
      }));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed');
    }
  }, []);

  const ensureUserDoc = useCallback(async (currentUser: User, prefsSnapshot: UserPreferences) => {
    const uid = currentUser.uid;
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) return true;
    const safeName = (
      prefsSnapshot.displayName ||
      currentUser.displayName ||
      currentUser.email?.split('@')[0] ||
      'Reader'
    ).slice(0, 80);
    await setDoc(userRef, {
      uid,
      displayName: safeName,
      email: (currentUser.email || '').slice(0, 160),
      experienceLevel: prefsSnapshot.experienceLevel,
      explanationStyle: prefsSnapshot.explanationStyle,
      interests: prefsSnapshot.interests.slice(0, 18),
      theme: prefsSnapshot.theme,
      notificationFrequency: prefsSnapshot.notificationFrequency,
      briefingsCompleted: 0,
      articlesRead: 0,
      modulesCompleted: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return false;
  }, []);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const nextPrefs: UserPreferences = { ...preferencesRef.current, ...patch };
      preferencesRef.current = nextPrefs;
      setPreferences(nextPrefs);

      if (auth.currentUser) {
        const currentUser = auth.currentUser;
        const uid = currentUser.uid;
        const userRef = doc(db, 'users', uid);
        const safeName = (
          nextPrefs.displayName ||
          currentUser.displayName ||
          currentUser.email?.split('@')[0] ||
          'Reader'
        ).slice(0, 80);

        try {
          const existed = await ensureUserDoc(currentUser, nextPrefs);
          if (existed) {
            await updateDoc(userRef, {
              displayName: safeName,
              experienceLevel: nextPrefs.experienceLevel,
              explanationStyle: nextPrefs.explanationStyle,
              interests: nextPrefs.interests.slice(0, 18),
              theme: nextPrefs.theme,
              notificationFrequency: nextPrefs.notificationFrequency,
              updatedAt: serverTimestamp(),
            });
          }
          // Keep public social profile in sync with displayName / bio / bannerPresetId
          const pubRef = doc(db, 'publicProfiles', uid);
          const pubSnap = await getDoc(pubRef);
          if (pubSnap.exists()) {
            await updateDoc(pubRef, {
              displayName: safeName,
              handle: normalizeSocialHandle(safeName),
              bio: (nextPrefs.bio || '').slice(0, 160),
              bannerPresetId: (nextPrefs.bannerPresetId || 'txp-horizon').slice(0, 40),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }
    },
    [ensureUserDoc]
  );

  const updateProfileMedia = useCallback((patch: Partial<ProfileMedia>) => {
    setProfileMedia((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetProfileMedia = useCallback((target: 'avatar' | 'banner' | 'all' = 'all') => {
    setProfileMedia((prev) => {
      if (target === 'avatar') return { ...prev, avatarDataUrl: undefined };
      if (target === 'banner') return { ...prev, bannerDataUrl: undefined };
      return {};
    });
  }, []);

  const navigateTo = useCallback(
    (nextScreen: ScreenId, opts?: { storyId?: string; moduleId?: string; topic?: string }) => {
      if (opts?.storyId) setSelectedStoryId(opts.storyId);
      if (opts?.moduleId) setSelectedModuleId(opts.moduleId);
      if (opts?.topic !== undefined) setActiveTopicFilter(opts.topic);
      setScreen(nextScreen);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const isItemSaved = useCallback(
    (itemId: string) => savedItems.some((item) => item.itemId === itemId),
    [savedItems]
  );

  const toggleSaveItem = useCallback(
    async (item: Omit<SavedItem, 'id' | 'savedAt'>) => {
      const existing = savedItems.find((s) => s.itemId === item.itemId);
      const safeDocId = item.itemId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || 'item';

      if (existing) {
        setSavedItems((prev) => prev.filter((s) => s.itemId !== item.itemId));
        if (auth.currentUser) {
          const uid = auth.currentUser.uid;
          try {
            await deleteDoc(doc(db, 'users', uid, 'savedItems', existing.id));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, `users/${uid}/savedItems/${existing.id}`);
          }
        }
        return;
      }

      const newEntry: SavedItem = {
        ...item,
        id: safeDocId,
        savedAt: new Date().toISOString(),
      };
      setSavedItems((prev) => [newEntry, ...prev]);

      if (auth.currentUser) {
        const currentUser = auth.currentUser;
        const uid = currentUser.uid;
        try {
          await ensureUserDoc(currentUser, preferencesRef.current);
          await setDoc(doc(db, 'users', uid, 'savedItems', safeDocId), {
            ownerUid: uid,
            itemType: item.itemType,
            itemId: safeDocId,
            title: item.title.slice(0, 220),
            subtitle: (item.subtitle || '').slice(0, 360),
            category: item.category.slice(0, 80),
            collectionId: item.collectionId.slice(0, 128),
            url: (item.url || '').slice(0, 500),
            savedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${uid}/savedItems/${safeDocId}`);
        }
      }
    },
    [ensureUserDoc, savedItems]
  );

  const createCollection = useCallback(async (name: string, description: string) => {
    const cleanName = name.trim().slice(0, 60);
    if (!cleanName) return;
    const id = `col-${Date.now()}`;
    const newCol: SavedCollection = {
      id,
      name: cleanName,
      description: description.trim().slice(0, 200),
      createdAt: new Date().toISOString(),
    };
    setCollections((prev) => [newCol, ...prev]);

    if (auth.currentUser) {
      const currentUser = auth.currentUser;
      const uid = currentUser.uid;
      try {
        await ensureUserDoc(currentUser, preferencesRef.current);
        await setDoc(doc(db, 'users', uid, 'collections', id), {
          ownerUid: uid,
          name: cleanName,
          description: newCol.description,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${uid}/collections/${id}`);
      }
    }
  }, [ensureUserDoc]);

  const moveSavedItemToCollection = useCallback(async (itemId: string, collectionId: string) => {
    const matched = savedItemsRef.current.find(
      (item) => item.itemId === itemId || item.id === itemId
    );
    const targetDocId = matched?.id || itemId;

    const nextItems = savedItemsRef.current.map((item) =>
      item.itemId === itemId || item.id === itemId ? { ...item, collectionId } : item
    );
    savedItemsRef.current = nextItems;
    setSavedItems(nextItems);

    if (auth.currentUser) {
      const uid = auth.currentUser.uid;
      try {
        await updateDoc(doc(db, 'users', uid, 'savedItems', targetDocId), {
          collectionId: collectionId.slice(0, 128),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/savedItems/${targetDocId}`);
      }
    }
  }, []);

  const recordReadCompletion = useCallback(
    async (entry: Omit<ReadingHistoryEntry, 'id' | 'completedAt'>) => {
      const historyId = `${entry.itemType}-${entry.itemId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
      const record: ReadingHistoryEntry = {
        ...entry,
        id: historyId,
        completedAt: new Date().toISOString(),
      };

      setReadingHistory((prev) => {
        if (prev.some((p) => p.id === historyId)) return prev;
        return [record, ...prev].slice(0, 100);
      });

      if (entry.itemType === 'briefing') {
        setCompletedBriefingIds((prev) => (prev.includes(entry.itemId) ? prev : [...prev, entry.itemId]));
      }
      if (entry.itemType === 'module') {
        setCompletedModuleIds((prev) => (prev.includes(entry.itemId) ? prev : [...prev, entry.itemId]));
      }

      if (auth.currentUser) {
        const currentUser = auth.currentUser;
        const uid = currentUser.uid;
        try {
          await ensureUserDoc(currentUser, preferencesRef.current);
          await setDoc(doc(db, 'users', uid, 'readingHistory', historyId), {
            ownerUid: uid,
            itemType: entry.itemType,
            itemId: historyId,
            title: entry.title.slice(0, 220),
            category: entry.category.slice(0, 80),
            durationMinutes: Math.max(0, Math.min(600, Math.round(entry.durationMinutes))),
            completedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${uid}/readingHistory/${historyId}`);
        }
      }
    },
    [ensureUserDoc]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const addRecentSearch = useCallback((q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((item) => item !== clean)].slice(0, 8));
  }, []);

  const resetAllLocalData = useCallback(async () => {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    preferencesRef.current = DEFAULT_PREFS;
    savedItemsRef.current = [];
    followedAccountIdsRef.current = DEFAULT_FOLLOWED_ACCOUNT_IDS;
    setProfileMedia({});
    setPreferences(DEFAULT_PREFS);
    setCollections(DEFAULT_COLLECTIONS);
    setSavedItems([]);
    setReadingHistory([]);
    setNotifications(INITIAL_NOTIFICATIONS);
    setCompletedBriefingIds([]);
    setCompletedModuleIds([]);
    setFollowedAccountIds(DEFAULT_FOLLOWED_ACCOUNT_IDS);
    setDiscoveredCreators([]);
    setLocalSocialPosts(SEEDED_SOCIAL_POSTS);
    setLikedPostIds([]);
    setRepostedPostIds([]);
    if (auth.currentUser) {
      const uid = auth.currentUser.uid;
      try {
        await deleteDoc(doc(db, 'users', uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
      }
      await signOut(auth);
    }
    setScreen('home');
  }, []);

  // Merge community creators + dynamically discovered feed publishers + real Firestore users
  const socialAccounts = useMemo(() => {
    const basePool = [...COMMUNITY_SOCIAL_ACCOUNTS];
    const seen = new Set(basePool.map((a) => a.id));
    for (const c of discoveredCreators) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        basePool.push(c);
      }
    }
    return mergeSocialAccounts({
      communityAccounts: basePool,
      remoteProfiles,
      currentUserUid: user?.uid || null,
      followedIds: followedAccountIds,
      remoteFollowerUids,
    });
  }, [discoveredCreators, remoteProfiles, user?.uid, followedAccountIds, remoteFollowerUids]);

  const {
    followingList,
    followersList,
    suggestedList: suggestedAccounts,
    followingCount,
    followersCount,
  } = useMemo(
    () => computeSocialGraphLists(socialAccounts, followedAccountIds),
    [socialAccounts, followedAccountIds]
  );

  const isFollowingAccount = useCallback(
    (accountId: string) => followedAccountIds.includes(accountId),
    [followedAccountIds]
  );

  const toggleFollowAccount = useCallback(async (account: SocialAccount) => {
    setDiscoveredCreators((prev) =>
      prev.some((c) => c.id === account.id) ? prev : [account, ...prev].slice(0, 60)
    );

    const currentlyFollowed = followedAccountIdsRef.current.includes(account.id);
    const nextIds = currentlyFollowed
      ? followedAccountIdsRef.current.filter((id) => id !== account.id)
      : [account.id, ...followedAccountIdsRef.current];
    followedAccountIdsRef.current = nextIds;
    setFollowedAccountIds(nextIds);

    if (auth.currentUser) {
      const uid = auth.currentUser.uid;
      if (account.uid === uid) return;
      const edgeId = buildFollowDocId(uid, account.uid);
      const edgeRef = doc(db, 'follows', edgeId);
      try {
        if (currentlyFollowed) {
          await deleteDoc(edgeRef);
        } else {
          await setDoc(edgeRef, {
            followerUid: uid,
            targetUid: account.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'creator',
            targetType: account.accountKind === 'member' ? 'user' : 'creator',
            targetName: account.displayName.slice(0, 80),
            targetHandle: account.handle.slice(0, 36),
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(
          error,
          currentlyFollowed ? OperationType.DELETE : OperationType.CREATE,
          `follows/${edgeId}`
        );
      }
    }
  }, []);

  const openFollowersScreen = useCallback(
    (tab: 'followers' | 'following' | 'discover' = 'followers') => {
      setFollowTabMode(tab);
      setScreen('followers');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const openSocialProfile = useCallback((account: SocialAccount) => {
    setDiscoveredCreators((prev) =>
      prev.some((c) => c.id === account.id) ? prev : [account, ...prev].slice(0, 60)
    );
    setSelectedSocialProfileId(account.id);
    setScreen('user_profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selectedSocialProfile = useMemo(() => {
    if (!selectedSocialProfileId) return socialAccounts[0] || null;
    return (
      socialAccounts.find(
        (a) => a.id === selectedSocialProfileId || a.uid === selectedSocialProfileId
      ) ||
      discoveredCreators.find((a) => a.id === selectedSocialProfileId) ||
      null
    );
  }, [selectedSocialProfileId, socialAccounts, discoveredCreators]);

  const userSocialPosts = useMemo(() => {
    const merged = new Map<string, UserSocialPost>();
    for (const p of [...localSocialPosts, ...remoteSocialPosts]) {
      merged.set(p.id, {
        ...p,
        likedByMe: likedPostIds.includes(p.id),
        repostedByMe: repostedPostIds.includes(p.id),
        likesCount: p.likesCount + (likedPostIds.includes(p.id) ? 1 : 0),
        repostsCount: p.repostsCount + (repostedPostIds.includes(p.id) ? 1 : 0),
      });
    }
    return Array.from(merged.values()).sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
  }, [localSocialPosts, remoteSocialPosts, likedPostIds, repostedPostIds]);

  const publishSocialPost = useCallback(
    async (
      rawContent: string,
      category: TechCategory,
      rawLinkUrl?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const check = validateSocialPostInput(rawContent, rawLinkUrl);
      if (!check.valid) {
        return { ok: false, error: check.error };
      }
      const authorUid = auth.currentUser?.uid || 'local-user';
      const authorName = preferencesRef.current.displayName || 'Guest Explorer';
      const authorHandle = normalizeSocialHandle(authorName);
      const postId = `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const createdPost: UserSocialPost = {
        id: postId,
        authorUid,
        authorName,
        authorHandle,
        authorAvatarUrl: profileMedia.avatarDataUrl || user?.photoURL || undefined,
        content: check.content,
        category,
        linkUrl: check.linkUrl,
        createdAt: new Date().toISOString(),
        likesCount: 0,
        repostsCount: 0,
      };
      setLocalSocialPosts((prev) => [createdPost, ...prev]);

      if (auth.currentUser) {
        try {
          await setDoc(doc(db, 'socialPosts', postId), {
            authorUid,
            authorName: authorName.slice(0, 80),
            authorHandle: authorHandle.slice(0, 36),
            content: check.content.slice(0, 500),
            category: category.slice(0, 60),
            ...(check.linkUrl ? { linkUrl: check.linkUrl.slice(0, 500) } : {}),
            isVisible: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `socialPosts/${postId}`);
        }
      }
      return { ok: true };
    },
    [profileMedia.avatarDataUrl, user?.photoURL]
  );

  const toggleLikeSocialPost = useCallback((postId: string) => {
    setLikedPostIds((prev) =>
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]
    );
  }, []);

  const toggleRepostSocialPost = useCallback((postId: string) => {
    setRepostedPostIds((prev) =>
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]
    );
  }, []);

  const deleteSocialPost = useCallback(async (postId: string) => {
    setLocalSocialPosts((prev) => prev.filter((p) => p.id !== postId));
    setRemoteSocialPosts((prev) => prev.filter((p) => p.id !== postId));
    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'socialPosts', postId));
      } catch {
        // Ignore if local-only or already removed
      }
    }
  }, []);

  const stories = useMemo(() => {
    // Combine freshest live multi-source stories with curated reference stories (live first so today's daily stream leads)
    return [...liveStories, ...CURATED_STORIES];
  }, [liveStories]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const briefingArchives = useMemo(
    () =>
      BRIEFING_ARCHIVES.map((b) => ({
        ...b,
        completed: completedBriefingIds.includes(b.id),
      })),
    [completedBriefingIds]
  );

  const value: TechPulseContextValue = {
    user,
    authReady,
    authError,
    signInWithGoogle,
    signOutUser,
    screen,
    selectedStoryId,
    selectedModuleId,
    activeTopicFilter,
    navigateTo,
    preferences,
    updatePreferences,
    profileMedia,
    updateProfileMedia,
    resetProfileMedia,
    stories,
    tools: CURATED_TOOLS,
    trending: CURATED_TRENDING,
    modules: LEARNING_MODULES,
    briefingArchives,
    liveFeedLoading,
    liveFeedError,
    connectorHealth,
    lastIngestedAt,
    refreshLiveFeed,
    collections,
    savedItems,
    isItemSaved,
    toggleSaveItem,
    createCollection,
    moveSavedItemToCollection,
    readingHistory,
    recordReadCompletion,
    completedBriefingIds,
    completedModuleIds,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    recentSearches,
    addRecentSearch,
    resetAllLocalData,
    socialAccounts,
    followedAccountIds,
    followingList,
    followersList,
    suggestedAccounts,
    followingCount,
    followersCount,
    isFollowingAccount,
    toggleFollowAccount,
    followTabMode,
    setFollowTabMode,
    openFollowersScreen,
    selectedSocialProfile,
    openSocialProfile,
    userSocialPosts,
    publishSocialPost,
    toggleLikeSocialPost,
    toggleRepostSocialPost,
    deleteSocialPost,
  };

  return <TechPulseContext.Provider value={value}>{children}</TechPulseContext.Provider>;
};

export function useTechPulse(): TechPulseContextValue {
  const ctx = useContext(TechPulseContext);
  if (!ctx) throw new Error('useTechPulse must be used within TechPulseProvider');
  return ctx;
}

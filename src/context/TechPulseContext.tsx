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
import {
  EXPERIENCE_LEVELS,
  EXPLANATION_STYLES,
  type BriefingArchive,
  type LearningModule,
  type NotificationItem,
  type ProfileMedia,
  type ReadingHistoryEntry,
  type SavedCollection,
  type SavedItem,
  type ScreenId,
  type SocialAccount,
  type TechCategory,
  type TechStory,
  type TechTool,
  type TrendingItem,
  type UserPreferences,
  type UserSocialPost,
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
import {
  extractReadingHistoryEntityId,
  formatFirebaseAuthError,
  inspectPublicProfileCompliance,
  inspectUserDocCompliance,
  sanitizeFirestoreId,
} from '../utils/firebaseHelpers';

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
    const parsed = JSON.parse(raw) as unknown;
    return parsed !== null && parsed !== undefined ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function readArrayStorage<T>(key: string, fallback: T[]): T[] {
  const parsed = readStorage<unknown>(key, fallback);
  return Array.isArray(parsed) ? (parsed as T[]) : fallback;
}

function sanitizePreferences(raw: Partial<UserPreferences> | null | undefined): UserPreferences {
  const src = raw && typeof raw === 'object' ? raw : {};
  const experienceLevel = EXPERIENCE_LEVELS.includes(src.experienceLevel as UserPreferences['experienceLevel'])
    ? (src.experienceLevel as UserPreferences['experienceLevel'])
    : DEFAULT_PREFS.experienceLevel;
  const explanationStyle = EXPLANATION_STYLES.includes(src.explanationStyle as UserPreferences['explanationStyle'])
    ? (src.explanationStyle as UserPreferences['explanationStyle'])
    : DEFAULT_PREFS.explanationStyle;
  const theme =
    src.theme === 'dark' || src.theme === 'light' || src.theme === 'system'
      ? src.theme
      : DEFAULT_PREFS.theme;
  const notificationFrequency =
    src.notificationFrequency === 'daily' ||
    src.notificationFrequency === 'important_only' ||
    src.notificationFrequency === 'paused'
      ? src.notificationFrequency
      : DEFAULT_PREFS.notificationFrequency;

  return {
    ...DEFAULT_PREFS,
    ...src,
    displayName:
      typeof src.displayName === 'string' && src.displayName.trim().length > 0
        ? src.displayName.slice(0, 80)
        : DEFAULT_PREFS.displayName,
    interests: Array.isArray(src.interests)
      ? src.interests.filter((item): item is TechCategory => typeof item === 'string').slice(0, 18)
      : DEFAULT_PREFS.interests,
    experienceLevel,
    explanationStyle,
    theme,
    notificationFrequency,
    readingSpeedWpm:
      typeof src.readingSpeedWpm === 'number' && Number.isFinite(src.readingSpeedWpm)
        ? src.readingSpeedWpm
        : DEFAULT_PREFS.readingSpeedWpm,
  };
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
    sanitizePreferences(readStorage<Partial<UserPreferences>>(STORAGE_KEYS.prefs, DEFAULT_PREFS))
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
    readArrayStorage<TechStory>(STORAGE_KEYS.cachedLiveFeed, [])
  );
  const [liveFeedLoading, setLiveFeedLoading] = useState(false);
  const [liveFeedError, setLiveFeedError] = useState<string | null>(null);
  const [connectorHealth, setConnectorHealth] = useState<ConnectorHealth[]>([]);
  const [lastIngestedAt, setLastIngestedAt] = useState<string | null>(null);

  const [collections, setCollections] = useState<SavedCollection[]>(() =>
    readArrayStorage(STORAGE_KEYS.collections, DEFAULT_COLLECTIONS)
  );
  const [savedItems, setSavedItems] = useState<SavedItem[]>(() =>
    readArrayStorage(STORAGE_KEYS.saved, [])
  );
  const savedItemsRef = useRef<SavedItem[]>(savedItems);
  savedItemsRef.current = savedItems;
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryEntry[]>(() =>
    readArrayStorage(STORAGE_KEYS.history, [])
  );
  const readingHistoryRef = useRef<ReadingHistoryEntry[]>(readingHistory);
  readingHistoryRef.current = readingHistory;
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    readArrayStorage(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    readArrayStorage(STORAGE_KEYS.recentSearches, [
      'AI agent frameworks',
      'KV cache compression',
      'GitHub Actions SHA pinning',
    ])
  );
  const [completedBriefingIds, setCompletedBriefingIds] = useState<string[]>(() =>
    readArrayStorage(STORAGE_KEYS.completedBriefings, ['briefing-2026-12-08'])
  );
  const completedBriefingIdsRef = useRef<string[]>(completedBriefingIds);
  completedBriefingIdsRef.current = completedBriefingIds;
  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>(() =>
    readArrayStorage(STORAGE_KEYS.completedModules, [])
  );
  const completedModuleIdsRef = useRef<string[]>(completedModuleIds);
  completedModuleIdsRef.current = completedModuleIds;

  // Social Graph State
  const [followedAccountIds, setFollowedAccountIds] = useState<string[]>(() =>
    readArrayStorage(STORAGE_KEYS.followedAccounts, DEFAULT_FOLLOWED_ACCOUNT_IDS)
  );
  const followedAccountIdsRef = useRef<string[]>(followedAccountIds);
  followedAccountIdsRef.current = followedAccountIds;

  const [discoveredCreators, setDiscoveredCreators] = useState<SocialAccount[]>(() =>
    readArrayStorage(STORAGE_KEYS.discoveredCreators, [])
  );
  const [remoteProfiles, setRemoteProfiles] = useState<SocialAccount[]>([]);
  const [remoteFollowerUids, setRemoteFollowerUids] = useState<string[]>([]);
  const [followTabMode, setFollowTabMode] = useState<'followers' | 'following' | 'discover'>('followers');
  const [selectedSocialProfileId, setSelectedSocialProfileId] = useState<string | null>(null);

  const [localSocialPosts, setLocalSocialPosts] = useState<UserSocialPost[]>(() =>
    readArrayStorage(STORAGE_KEYS.socialPosts, SEEDED_SOCIAL_POSTS)
  );
  const [remoteSocialPosts, setRemoteSocialPosts] = useState<UserSocialPost[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<string[]>(() =>
    readArrayStorage(STORAGE_KEYS.socialPostLikes, [])
  );
  const [repostedPostIds, setRepostedPostIds] = useState<string[]>(() =>
    readArrayStorage(STORAGE_KEYS.socialPostReposts, [])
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

  const ensureUserDoc = useCallback(async (currentUser: User, prefsSnapshot: UserPreferences) => {
    const safePrefs = sanitizePreferences(prefsSnapshot);
    const uid = currentUser.uid;
    const userRef = doc(db, 'users', uid);
    const safeName =
      (
        safePrefs.displayName ||
        currentUser.displayName ||
        currentUser.email?.split('@')[0] ||
        'Tech+ Reader'
      )
        .trim()
        .slice(0, 80) || 'Tech+ Reader';

    const briefingsCompleted = Math.max(
      0,
      Math.min(100000, Math.round(completedBriefingIdsRef.current.length))
    );
    const articlesRead = Math.max(
      0,
      Math.min(
        1000000,
        Math.round(readingHistoryRef.current.filter((h) => h.itemType === 'article').length)
      )
    );
    const modulesCompleted = Math.max(
      0,
      Math.min(100000, Math.round(completedModuleIdsRef.current.length))
    );

    const writeFreshUserDoc = async () => {
      await setDoc(userRef, {
        uid,
        displayName: safeName,
        email: (currentUser.email || '').slice(0, 160),
        experienceLevel: safePrefs.experienceLevel,
        explanationStyle: safePrefs.explanationStyle,
        interests: safePrefs.interests.slice(0, 18),
        theme: safePrefs.theme,
        notificationFrequency: safePrefs.notificationFrequency,
        briefingsCompleted,
        articlesRead,
        modulesCompleted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    };

    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await writeFreshUserDoc();
      return false;
    }

    const compliance = inspectUserDocCompliance(snap.data(), uid, {
      displayName: safeName,
      preferences: safePrefs,
      briefingsCompleted,
      articlesRead,
      modulesCompleted,
    });

    if (compliance.status === 'recreate') {
      await deleteDoc(userRef);
      await writeFreshUserDoc();
      return false;
    }

    if (compliance.status === 'patch') {
      await updateDoc(userRef, {
        ...(compliance.patchFields || {}),
        updatedAt: serverTimestamp(),
      });
    }

    return true;
  }, []);

  const ensurePublicProfileDoc = useCallback(
    async (currentUser: User, prefsSnapshot: UserPreferences, syncLatest = false) => {
      const safePrefs = sanitizePreferences(prefsSnapshot);
      const uid = currentUser.uid;
      const pubRef = doc(db, 'publicProfiles', uid);
      const safeName =
        (
          safePrefs.displayName ||
          currentUser.displayName ||
          currentUser.email?.split('@')[0] ||
          'Tech+ Reader'
        )
          .trim()
          .slice(0, 80) || 'Tech+ Reader';
      const safeHandle = normalizeSocialHandle(safeName);
      const safeBio = (safePrefs.bio || '').slice(0, 160);
      const safeBannerPreset = (safePrefs.bannerPresetId || 'txp-horizon').trim().slice(0, 40) || 'txp-horizon';
      const avatarHint =
        currentUser.photoURL && currentUser.photoURL.startsWith('http')
          ? currentUser.photoURL.slice(0, 300)
          : '';

      const writeFreshPubDoc = async () => {
        await setDoc(pubRef, {
          uid,
          displayName: safeName,
          handle: safeHandle,
          bio: safeBio,
          ...(avatarHint ? { avatarHint } : {}),
          bannerPresetId: safeBannerPreset,
          isDiscoverable: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      };

      const pubSnap = await getDoc(pubRef);
      if (!pubSnap.exists()) {
        await writeFreshPubDoc();
        return;
      }

      const compliance = inspectPublicProfileCompliance(pubSnap.data(), uid, {
        displayName: safeName,
        handle: safeHandle,
        bio: safeBio,
        bannerPresetId: safeBannerPreset,
      });

      if (compliance.status === 'recreate') {
        await deleteDoc(pubRef);
        await writeFreshPubDoc();
        return;
      }

      if (compliance.status === 'patch' || syncLatest) {
        await updateDoc(pubRef, {
          ...(compliance.patchFields || {}),
          ...(syncLatest
            ? {
                displayName: safeName,
                handle: safeHandle,
                bio: safeBio,
                bannerPresetId: safeBannerPreset,
                isDiscoverable: true,
              }
            : {}),
          updatedAt: serverTimestamp(),
        });
      }
    },
    []
  );

  // Sync Firebase Auth & hydrate Firestore profile/collections when authenticated
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) return;

      setAuthError(null);

      if (!nextUser.emailVerified) {
        setAuthError('Verify your Google account email to sync your data with Firestore.');
        return;
      }

      const uid = nextUser.uid;
      const userRef = doc(db, 'users', uid);

      const reportSyncStep = async (op: OperationType, path: string, fn: () => Promise<void>) => {
        try {
          await fn();
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          setAuthError((prev) => prev || `Cloud sync error on ${path}: ${msg}`);
          handleFirestoreError(error, op, path);
        }
      };

      await Promise.allSettled([
        reportSyncStep(OperationType.GET, `users/${uid}`, async () => {
          const snap = await getDoc(userRef);
          let nextPrefs = preferencesRef.current;

          if (snap.exists()) {
            const data = snap.data();
            nextPrefs = sanitizePreferences({
              ...nextPrefs,
              displayName:
                typeof data.displayName === 'string' ? data.displayName : nextPrefs.displayName,
              email: typeof data.email === 'string' ? data.email : nextUser.email || undefined,
              experienceLevel: data.experienceLevel || nextPrefs.experienceLevel,
              explanationStyle: data.explanationStyle || nextPrefs.explanationStyle,
              interests: Array.isArray(data.interests)
                ? (data.interests as TechCategory[])
                : nextPrefs.interests,
              theme: data.theme || nextPrefs.theme,
              notificationFrequency:
                data.notificationFrequency || nextPrefs.notificationFrequency,
              onboardingCompleted: true,
              interestsCompleted: true,
            });
            preferencesRef.current = nextPrefs;
            setPreferences(nextPrefs);
          }

          const existed = await ensureUserDoc(nextUser, nextPrefs);
          if (!existed) {
            const initialName =
              (
                nextUser.displayName ||
                nextUser.email?.split('@')[0] ||
                nextPrefs.displayName ||
                'Tech+ Reader'
              )
                .trim()
                .slice(0, 80) || 'Tech+ Reader';
            nextPrefs = sanitizePreferences({
              ...nextPrefs,
              displayName: initialName,
              email: nextUser.email || undefined,
            });
            preferencesRef.current = nextPrefs;
            setPreferences(nextPrefs);
          }

          // Hydrate non-PII publicProfile (bio + bannerPresetId) and ensure compliance
          const pubRef = doc(db, 'publicProfiles', uid);
          const pubSnap = await getDoc(pubRef);
          if (pubSnap.exists()) {
            const pubData = pubSnap.data();
            nextPrefs = sanitizePreferences({
              ...nextPrefs,
              bio: typeof pubData.bio === 'string' ? pubData.bio : nextPrefs.bio,
              bannerPresetId:
                typeof pubData.bannerPresetId === 'string' && pubData.bannerPresetId.length > 0
                  ? pubData.bannerPresetId
                  : nextPrefs.bannerPresetId,
            });
            preferencesRef.current = nextPrefs;
            setPreferences(nextPrefs);
          }
          await ensurePublicProfileDoc(nextUser, nextPrefs, false);
        }),
      ]);

      // Hydrate subcollections & community graph independently so one query never blocks others
      await Promise.allSettled([
        reportSyncStep(OperationType.LIST, `users/${uid}/collections`, async () => {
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
              createdAt:
                d.data().createdAt && typeof d.data().createdAt.toDate === 'function'
                  ? d.data().createdAt.toDate().toISOString()
                  : new Date().toISOString(),
            }));
            setCollections((prev) => {
              const existingIds = new Set(loadedCols.map((c) => c.id));
              return [...loadedCols, ...prev.filter((p) => !existingIds.has(p.id))];
            });
          }
        }),

        reportSyncStep(OperationType.LIST, `users/${uid}/savedItems`, async () => {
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
                savedAt:
                  data.savedAt && typeof data.savedAt.toDate === 'function'
                    ? data.savedAt.toDate().toISOString()
                    : new Date().toISOString(),
              };
            });
            setSavedItems(loadedItems);
          }
        }),

        reportSyncStep(OperationType.LIST, `users/${uid}/readingHistory`, async () => {
          const histQ = query(
            collection(db, 'users', uid, 'readingHistory'),
            where('ownerUid', '==', uid),
            limit(50)
          );
          const histSnap = await getDocs(histQ);
          if (!histSnap.empty) {
            const loadedHistory: ReadingHistoryEntry[] = histSnap.docs
              .map((d) => {
                const data = d.data();
                const itemType = (
                  data.itemType === 'briefing' || data.itemType === 'module'
                    ? data.itemType
                    : 'article'
                ) as ReadingHistoryEntry['itemType'];
                return {
                  id: d.id,
                  itemType,
                  itemId: extractReadingHistoryEntityId(String(data.itemId || d.id), itemType),
                  title: String(data.title || 'Tech+ Reading'),
                  category: (String(data.category || 'Artificial Intelligence') as TechCategory),
                  durationMinutes:
                    typeof data.durationMinutes === 'number' ? data.durationMinutes : 3,
                  completedAt:
                    data.completedAt && typeof data.completedAt.toDate === 'function'
                      ? data.completedAt.toDate().toISOString()
                      : new Date().toISOString(),
                };
              })
              .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));

            setReadingHistory((prev) => {
              const seen = new Set(loadedHistory.map((h) => h.id));
              return [...loadedHistory, ...prev.filter((p) => !seen.has(p.id))].slice(0, 100);
            });

            const remoteBriefings = loadedHistory
              .filter((h) => h.itemType === 'briefing')
              .map((h) => h.itemId);
            if (remoteBriefings.length > 0) {
              setCompletedBriefingIds((prev) => Array.from(new Set([...prev, ...remoteBriefings])));
            }

            const remoteModules = loadedHistory
              .filter((h) => h.itemType === 'module')
              .map((h) => h.itemId);
            if (remoteModules.length > 0) {
              setCompletedModuleIds((prev) => Array.from(new Set([...prev, ...remoteModules])));
            }
          }
        }),

        reportSyncStep(OperationType.LIST, 'publicProfiles', async () => {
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
              avatarUrl:
                typeof data.avatarHint === 'string' && data.avatarHint ? data.avatarHint : undefined,
              bannerPresetId: String(data.bannerPresetId || 'txp-horizon'),
              accountKind: 'member',
              verified: false,
              followersCount: 1,
              followingCount: 1,
              isRealUser: true,
            };
          });
          setRemoteProfiles(loadedProfiles);
        }),

        reportSyncStep(OperationType.LIST, 'follows', async () => {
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
        }),

        reportSyncStep(OperationType.LIST, 'socialPosts', async () => {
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
                linkUrl:
                  typeof data.linkUrl === 'string' && data.linkUrl ? data.linkUrl : undefined,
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
        }),
      ]);
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ensurePublicProfileDoc, ensureUserDoc]);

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
      const hostname = typeof window !== 'undefined' ? window.location.hostname : undefined;
      setAuthError(formatFirebaseAuthError(err, hostname));
      return false;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setRemoteProfiles([]);
      setRemoteFollowerUids([]);
      setRemoteSocialPosts([]);
      setPreferences((prev) => ({
        ...prev,
        email: undefined,
      }));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed');
    }
  }, []);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const nextPrefs = sanitizePreferences({ ...preferencesRef.current, ...patch });
      preferencesRef.current = nextPrefs;
      setPreferences(nextPrefs);

      if (auth.currentUser) {
        const currentUser = auth.currentUser;
        const uid = currentUser.uid;
        const userRef = doc(db, 'users', uid);
        const safeName =
          (
            nextPrefs.displayName ||
            currentUser.displayName ||
            currentUser.email?.split('@')[0] ||
            'Tech+ Reader'
          )
            .trim()
            .slice(0, 80) || 'Tech+ Reader';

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
          await ensurePublicProfileDoc(currentUser, nextPrefs, true);
        } catch (error) {
          setAuthError('Unable to sync your profile preferences to Firestore right now.');
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }
    },
    [ensurePublicProfileDoc, ensureUserDoc]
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
      const safeDocId = sanitizeFirestoreId(item.itemId, 'item');
      const safeTitle = (item.title || '').trim().slice(0, 220) || 'Untitled Tech Update';
      const safeCategory =
        (item.category || '').trim().slice(0, 80) || 'Artificial Intelligence';
      const safeCollectionId = (item.collectionId || 'col-ai-eng').slice(0, 128);

      if (existing) {
        setSavedItems((prev) => prev.filter((s) => s.itemId !== item.itemId));
        if (auth.currentUser) {
          const uid = auth.currentUser.uid;
          const deleteId = sanitizeFirestoreId(existing.id, safeDocId);
          try {
            await deleteDoc(doc(db, 'users', uid, 'savedItems', deleteId));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, `users/${uid}/savedItems/${deleteId}`);
          }
        }
        return;
      }

      const newEntry: SavedItem = {
        ...item,
        id: safeDocId,
        title: safeTitle,
        category: safeCategory,
        collectionId: safeCollectionId,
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
            title: safeTitle,
            subtitle: (item.subtitle || '').slice(0, 360),
            category: safeCategory,
            collectionId: safeCollectionId,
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
    const targetDocId = sanitizeFirestoreId(matched?.id || itemId, 'item');

    const nextItems = savedItemsRef.current.map((item) =>
      item.itemId === itemId || item.id === itemId ? { ...item, collectionId } : item
    );
    savedItemsRef.current = nextItems;
    setSavedItems(nextItems);

    if (auth.currentUser) {
      const currentUser = auth.currentUser;
      const uid = currentUser.uid;
      const itemRef = doc(db, 'users', uid, 'savedItems', targetDocId);
      try {
        await ensureUserDoc(currentUser, preferencesRef.current);
        const snap = await getDoc(itemRef);
        if (snap.exists()) {
          await updateDoc(itemRef, {
            collectionId: collectionId.slice(0, 128),
          });
        } else if (matched) {
          await setDoc(itemRef, {
            ownerUid: uid,
            itemType: matched.itemType,
            itemId: targetDocId,
            title: (matched.title || '').trim().slice(0, 220) || 'Untitled Tech Update',
            subtitle: (matched.subtitle || '').slice(0, 360),
            category: (matched.category || '').trim().slice(0, 80) || 'Artificial Intelligence',
            collectionId: collectionId.slice(0, 128),
            url: (matched.url || '').slice(0, 500),
            savedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/savedItems/${targetDocId}`);
      }
    }
  }, [ensureUserDoc]);

  const recordReadCompletion = useCallback(
    async (entry: Omit<ReadingHistoryEntry, 'id' | 'completedAt'>) => {
      const historyId = sanitizeFirestoreId(`${entry.itemType}-${entry.itemId}`, 'history_item');
      const safeTitle = (entry.title || '').trim().slice(0, 220) || 'Tech+ Reading';
      const safeCategory =
        (entry.category || '').trim().slice(0, 80) || 'Artificial Intelligence';
      const record: ReadingHistoryEntry = {
        ...entry,
        title: safeTitle,
        category: safeCategory as TechCategory,
        id: historyId,
        completedAt: new Date().toISOString(),
      };

      const nextHistory = readingHistoryRef.current.some((p) => p.id === historyId)
        ? readingHistoryRef.current
        : [record, ...readingHistoryRef.current].slice(0, 100);
      readingHistoryRef.current = nextHistory;
      setReadingHistory(nextHistory);

      const nextBriefings =
        entry.itemType === 'briefing' && !completedBriefingIdsRef.current.includes(entry.itemId)
          ? [...completedBriefingIdsRef.current, entry.itemId]
          : completedBriefingIdsRef.current;
      completedBriefingIdsRef.current = nextBriefings;
      setCompletedBriefingIds(nextBriefings);

      const nextModules =
        entry.itemType === 'module' && !completedModuleIdsRef.current.includes(entry.itemId)
          ? [...completedModuleIdsRef.current, entry.itemId]
          : completedModuleIdsRef.current;
      completedModuleIdsRef.current = nextModules;
      setCompletedModuleIds(nextModules);

      if (auth.currentUser) {
        const currentUser = auth.currentUser;
        const uid = currentUser.uid;
        try {
          await ensureUserDoc(currentUser, preferencesRef.current);
          const histRef = doc(db, 'users', uid, 'readingHistory', historyId);
          // readingHistory rule forbids updates (allow update: if false), so only create if absent
          const existingHist = await getDoc(histRef);
          if (!existingHist.exists()) {
            await setDoc(histRef, {
              ownerUid: uid,
              itemType: entry.itemType,
              itemId: historyId,
              title: safeTitle,
              category: safeCategory,
              durationMinutes: Math.max(0, Math.min(600, Math.round(entry.durationMinutes || 0))),
              completedAt: serverTimestamp(),
            });
            await updateDoc(doc(db, 'users', uid), {
              briefingsCompleted: Math.max(0, Math.min(100000, nextBriefings.length)),
              articlesRead: Math.max(
                0,
                Math.min(1000000, nextHistory.filter((h) => h.itemType === 'article').length)
              ),
              modulesCompleted: Math.max(0, Math.min(100000, nextModules.length)),
              updatedAt: serverTimestamp(),
            });
          }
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
    readingHistoryRef.current = [];
    completedBriefingIdsRef.current = [];
    completedModuleIdsRef.current = [];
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
    setRemoteProfiles([]);
    setRemoteFollowerUids([]);
    setRemoteSocialPosts([]);
    setLocalSocialPosts(SEEDED_SOCIAL_POSTS);
    setLikedPostIds([]);
    setRepostedPostIds([]);
    setAuthError(null);
    if (auth.currentUser) {
      const uid = auth.currentUser.uid;
      try {
        await Promise.all([
          deleteDoc(doc(db, 'users', uid)),
          deleteDoc(doc(db, 'publicProfiles', uid)),
        ]);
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
      const targetUid = sanitizeFirestoreId(account.uid, 'creator');
      if (targetUid === uid) return;
      const safeName = (account.displayName || '').trim().slice(0, 80) || 'Tech+ Creator';
      const safeHandle =
        (account.handle || '').trim().slice(0, 36) || normalizeSocialHandle(safeName);
      const edgeId = buildFollowDocId(uid, targetUid);
      const edgeRef = doc(db, 'follows', edgeId);
      try {
        if (currentlyFollowed) {
          await deleteDoc(edgeRef);
        } else {
          await setDoc(edgeRef, {
            followerUid: uid,
            targetUid,
            targetType: account.accountKind === 'member' ? 'user' : 'creator',
            targetName: safeName,
            targetHandle: safeHandle,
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
      const authorName =
        (preferencesRef.current.displayName || user?.displayName || 'Tech+ Reader')
          .trim()
          .slice(0, 80) || 'Tech+ Reader';
      const authorHandle = normalizeSocialHandle(authorName).slice(0, 36);
      const safeCategory = (category || 'Artificial Intelligence').slice(0, 60);
      const postId = `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const createdPost: UserSocialPost = {
        id: postId,
        authorUid,
        authorName,
        authorHandle,
        authorAvatarUrl: profileMedia.avatarDataUrl || user?.photoURL || undefined,
        content: check.content,
        category: safeCategory as TechCategory,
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
            authorName,
            authorHandle,
            content: check.content.slice(0, 500),
            category: safeCategory,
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
    [profileMedia.avatarDataUrl, user?.displayName, user?.photoURL]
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

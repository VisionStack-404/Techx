import type { SocialAccount, TechCategory, TechStory, UserSocialPost } from '../types/techpulse';
import { sanitizeExternalUrl } from './intelligence';

export const COMMUNITY_SOCIAL_ACCOUNTS: SocialAccount[] = [
  {
    id: 'acc-txp-ai',
    uid: 'acc-txp-ai',
    displayName: 'Tech+ Synthesis',
    handle: '@txp_ai',
    bio: 'Automated daily engineering briefs, research synthesis, and source verification across Tech+.',
    category: 'Artificial Intelligence',
    bannerPresetId: 'txp-horizon',
    accountKind: 'creator',
    verified: true,
    followersCount: 1420,
    followingCount: 18,
    followsCurrentUser: true,
  },
  {
    id: 'acc-fireship',
    uid: 'acc-fireship',
    displayName: 'Fireship (YouTube)',
    handle: '@fireship_youtube',
    bio: 'High-intensity code reports, modern web engineering, and AI tooling breakdowns.',
    category: 'Software Development',
    bannerPresetId: 'circuit-grid',
    accountKind: 'creator',
    verified: true,
    followersCount: 980,
    followingCount: 12,
    followsCurrentUser: false,
  },
  {
    id: 'acc-github-oss',
    uid: 'acc-github-oss',
    displayName: 'GitHub Open Source',
    handle: '@github_open_source',
    bio: 'Daily fast-rising repositories, MCP servers, local inference runtimes, and developer CLIs.',
    category: 'Open Source',
    bannerPresetId: 'lights-out',
    accountKind: 'creator',
    verified: true,
    followersCount: 1250,
    followingCount: 24,
    followsCurrentUser: false,
  },
  {
    id: 'acc-arjun-systems',
    uid: 'acc-arjun-systems',
    displayName: 'Arjun Nair',
    handle: '@arjun_systems',
    bio: 'Distributed systems & eBPF engineer. Sharing production Kubernetes and Go notes.',
    category: 'Cloud Computing',
    bannerPresetId: 'kernel-glow',
    accountKind: 'member',
    verified: false,
    followersCount: 312,
    followingCount: 148,
    followsCurrentUser: true,
  },
  {
    id: 'acc-maya-agents',
    uid: 'acc-maya-agents',
    displayName: 'Maya Lin',
    handle: '@maya_agents',
    bio: 'Building tool-calling AI agents, eval harnesses, and open-weights workflows.',
    category: 'AI Agents',
    bannerPresetId: 'txp-horizon',
    accountKind: 'member',
    verified: true,
    followersCount: 540,
    followingCount: 210,
    followsCurrentUser: true,
  },
  {
    id: 'acc-huggingface',
    uid: 'acc-huggingface',
    displayName: 'Hugging Face Blog',
    handle: '@huggingface_blog',
    bio: 'Open models, quantization recipes, datasets, and ML community research updates.',
    category: 'Machine Learning',
    bannerPresetId: 'kernel-glow',
    accountKind: 'creator',
    verified: true,
    followersCount: 890,
    followingCount: 19,
    followsCurrentUser: false,
  },
  {
    id: 'acc-elena-rust',
    uid: 'acc-elena-rust',
    displayName: 'Elena Vance',
    handle: '@elena_rust',
    bio: 'Compilers, DuckDB lakehouses, and low-latency data pipelines.',
    category: 'Data Engineering',
    bannerPresetId: 'circuit-grid',
    accountKind: 'member',
    verified: false,
    followersCount: 268,
    followingCount: 94,
    followsCurrentUser: true,
  },
  {
    id: 'acc-karthik-ml',
    uid: 'acc-karthik-ml',
    displayName: 'Karthik Rao',
    handle: '@karthik_ml',
    bio: 'Indic speech models, Bengaluru AI meetups, and applied ML engineering.',
    category: 'Indian Technology Ecosystem',
    bannerPresetId: 'txp-horizon',
    accountKind: 'member',
    verified: false,
    followersCount: 415,
    followingCount: 162,
    followsCurrentUser: false,
  },
];

export const DEFAULT_FOLLOWED_ACCOUNT_IDS = ['acc-txp-ai', 'acc-github-oss'];

export const SEEDED_SOCIAL_POSTS: UserSocialPost[] = [
  {
    id: 'sp-maya-1',
    authorUid: 'acc-maya-agents',
    authorName: 'Maya Lin',
    authorHandle: '@maya_agents',
    content:
      'Switched our internal agent evals to trace every tool-call round-trip via MCP. Latency dropped 18% just by removing duplicate schema serialization.',
    category: 'AI Agents',
    createdAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    likesCount: 14,
    repostsCount: 3,
  },
  {
    id: 'sp-arjun-1',
    authorUid: 'acc-arjun-systems',
    authorName: 'Arjun Nair',
    authorHandle: '@arjun_systems',
    content:
      'Zero-instrumentation eBPF tracing on Kubernetes caught a tail-latency spike in gRPC retries within 5 minutes—zero app code changes required.',
    category: 'Cloud Computing',
    createdAt: new Date(Date.now() - 1000 * 60 * 170).toISOString(),
    likesCount: 9,
    repostsCount: 2,
  },
  {
    id: 'sp-elena-1',
    authorUid: 'acc-elena-rust',
    authorName: 'Elena Vance',
    authorHandle: '@elena_rust',
    content:
      'Running DuckDB directly against partitioned Parquet on object storage replaced three separate staging jobs for our analytics team.',
    category: 'Data Engineering',
    createdAt: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
    likesCount: 11,
    repostsCount: 1,
  },
];

export function normalizeSocialHandle(displayName: string): string {
  const cleaned = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 26);
  return `@${cleaned || 'techplus'}`;
}

export function buildFollowDocId(followerUid: string, targetUid: string): string {
  const a = followerUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 56) || 'u';
  const b = targetUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 56) || 't';
  return `${a}__${b}`.slice(0, 128);
}

export function mergeSocialAccounts(options: {
  communityAccounts?: SocialAccount[];
  remoteProfiles?: SocialAccount[];
  currentUserUid?: string | null;
  followedIds: string[];
  remoteFollowerUids?: string[];
}): SocialAccount[] {
  const {
    communityAccounts = COMMUNITY_SOCIAL_ACCOUNTS,
    remoteProfiles = [],
    currentUserUid,
    followedIds,
    remoteFollowerUids = [],
  } = options;

  const followedSet = new Set(followedIds);
  const remoteFollowerSet = new Set(remoteFollowerUids);
  const map = new Map<string, SocialAccount>();

  for (const acc of communityAccounts) {
    map.set(acc.id, {
      ...acc,
      followsCurrentUser: Boolean(acc.followsCurrentUser || remoteFollowerSet.has(acc.uid)),
    });
  }

  for (const remote of remoteProfiles) {
    if (currentUserUid && remote.uid === currentUserUid) continue;
    const existing = map.get(remote.uid);
    map.set(remote.uid, {
      ...existing,
      ...remote,
      id: remote.uid,
      isRealUser: true,
      followsCurrentUser: Boolean(
        existing?.followsCurrentUser || remoteFollowerSet.has(remote.uid)
      ),
    });
  }

  return Array.from(map.values()).map((acc) => {
    const isFollowed = followedSet.has(acc.id);
    const defaultFollowed = DEFAULT_FOLLOWED_ACCOUNT_IDS.includes(acc.id);
    const delta = isFollowed === defaultFollowed ? 0 : isFollowed ? 1 : -1;
    return {
      ...acc,
      followersCount: Math.max(0, acc.followersCount + delta),
    };
  });
}

export function computeSocialGraphLists(
  accounts: SocialAccount[],
  followedIds: string[]
): {
  followingList: SocialAccount[];
  followersList: SocialAccount[];
  suggestedList: SocialAccount[];
  followingCount: number;
  followersCount: number;
} {
  const followedSet = new Set(followedIds);
  const followingList = accounts.filter((a) => followedSet.has(a.id));
  const followersList = accounts.filter((a) => a.followsCurrentUser);
  const suggestedList = accounts.filter((a) => !followedSet.has(a.id));

  return {
    followingList,
    followersList,
    suggestedList,
    followingCount: followingList.length,
    followersCount: followersList.length,
  };
}

export function filterSocialAccounts(accounts: SocialAccount[], query: string): SocialAccount[] {
  const q = query.trim().toLowerCase();
  if (!q) return accounts;
  return accounts.filter(
    (acc) =>
      acc.displayName.toLowerCase().includes(q) ||
      acc.handle.toLowerCase().includes(q) ||
      acc.bio.toLowerCase().includes(q) ||
      acc.category.toLowerCase().includes(q)
  );
}

export function storyMatchesAccount(story: TechStory, account: SocialAccount): boolean {
  const pubHandle = normalizeSocialHandle(story.publisher);
  const accHandle = account.handle.toLowerCase();
  if (pubHandle === accHandle) return true;
  if ((story.authorHandle || '').toLowerCase() === accHandle) return true;
  return story.publisher.toLowerCase().includes(account.displayName.replace(/\s*\(.*?\)\s*/g, '').toLowerCase());
}

export function validateSocialPostInput(
  content: string,
  linkUrl?: string
): { valid: true; content: string; linkUrl?: string } | { valid: false; error: string } {
  const trimmed = content.replace(/\s+/g, ' ').trim();
  if (trimmed.length === 0) {
    return { valid: false, error: 'Write a short tech update before posting.' };
  }
  if (trimmed.length > 500) {
    return { valid: false, error: 'Posts must be 500 characters or fewer.' };
  }
  const rawLink = (linkUrl || '').trim();
  if (rawLink.length > 0) {
    const safe = sanitizeExternalUrl(rawLink);
    if (!safe) {
      return { valid: false, error: 'Attach a valid https:// or http:// link.' };
    }
    return { valid: true, content: trimmed, linkUrl: safe.slice(0, 500) };
  }
  return { valid: true, content: trimmed };
}

export function buildCreatorAccountFromPublisher(
  publisher: string,
  category: TechCategory
): SocialAccount {
  const handle = normalizeSocialHandle(publisher);
  const id = `creator-${handle.replace(/[^a-z0-9_]/g, '')}`;
  return {
    id,
    uid: id,
    displayName: publisher,
    handle,
    bio: `Verified ${category} feed publisher tracked across Tech+.`,
    category,
    bannerPresetId: 'txp-horizon',
    accountKind: 'creator',
    verified: true,
    followersCount: 640,
    followingCount: 14,
    followsCurrentUser: false,
  };
}

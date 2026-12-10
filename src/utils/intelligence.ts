import type {
  EvidenceStatus,
  NormalizedSourceRecord,
  SourceChannelFilter,
  SourceChannelType,
  StoryCardType,
  StorySourceLink,
  TechCategory,
  TechStory,
  TopicFilter,
  UserPreferences,
} from '../types/techpulse.js';

export function sanitizeExternalUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function calculateReadingTimeMinutes(texts: string[], wordsPerMinute = 200): number {
  const safeWpm = Math.max(80, Math.min(450, wordsPerMinute));
  const combined = texts
    .filter((t) => typeof t === 'string' && t.trim().length > 0)
    .join(' ');
  const words = combined
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (words === 0) return 1;
  return Math.max(1, Math.ceil(words / safeWpm));
}

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'of',
  'to',
  'in',
  'for',
  'on',
  'with',
  'by',
  'is',
  'are',
  'new',
  'announces',
  'releases',
  'how',
  'why',
]);

export function tokenizeNormalizedTitle(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

export function jaccardSimilarity(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function clusterSourceRecords(
  records: NormalizedSourceRecord[],
  similarityThreshold = 0.45
): NormalizedSourceRecord[][] {
  const clusters: { tokens: string[]; items: NormalizedSourceRecord[] }[] = [];

  for (const record of records) {
    const tokens = tokenizeNormalizedTitle(record.title);
    let matchedCluster: { tokens: string[]; items: NormalizedSourceRecord[] } | null = null;

    for (const cluster of clusters) {
      const sameUrl = cluster.items.some((item) => item.url === record.url);
      if (sameUrl || jaccardSimilarity(tokens, cluster.tokens) >= similarityThreshold) {
        matchedCluster = cluster;
        break;
      }
    }

    if (matchedCluster) {
      matchedCluster.items.push(record);
    } else {
      clusters.push({ tokens, items: [record] });
    }
  }

  return clusters.map((c) => c.items);
}

export function classifyTopicAndGroup(
  title: string,
  description: string
): {
  category: TechCategory;
  topicGroup: Exclude<TopicFilter, 'All'>;
  cardType: StoryCardType;
} {
  const text = `${title} ${description}`.toLowerCase();

  if (/\b(cve|vulnerability|zero-day|ransomware|breach|malware|security|phishing|encryption)\b/.test(text)) {
    return { category: 'Cybersecurity', topicGroup: 'Security', cardType: 'cybersecurity' };
  }
  if (/\b(agent|agentic|mcp|tool calling|multi-agent|autonomous workflow)\b/.test(text)) {
    return { category: 'AI Agents', topicGroup: 'AI', cardType: 'ai_research' };
  }
  if (/\b(arxiv|paper|benchmark|preprint|theorem|ablation|transformer|diffusion)\b/.test(text)) {
    return { category: 'Research and Innovation', topicGroup: 'Research', cardType: 'ai_research' };
  }
  if (/\b(india|bengaluru|bangalore|bhashini|upi|iit|indian|sarvam)\b/.test(text)) {
    return { category: 'Indian Technology Ecosystem', topicGroup: 'Industry', cardType: 'industry_update' };
  }
  if (/\b(llm|model|gpt|gemini|claude|llama|mistral|neural|inference|generative)\b/.test(text)) {
    return { category: 'Artificial Intelligence', topicGroup: 'AI', cardType: 'breaking_announcement' };
  }
  if (/\b(github|open source|open-source|mit license|apache 2|repo|repository)\b/.test(text)) {
    return { category: 'Open Source', topicGroup: 'Development', cardType: 'open_source' };
  }
  if (/\b(kubernetes|aws|gcp|azure|cloud|docker|terraform|serverless|ebpf)\b/.test(text)) {
    return { category: 'Cloud Computing', topicGroup: 'Cloud', cardType: 'developer_tool' };
  }
  if (/\b(spark|warehouse|lakehouse|kafka|postgres|sqlite|sql|etl|duckdb|iceberg)\b/.test(text)) {
    return { category: 'Data Engineering', topicGroup: 'Data', cardType: 'developer_tool' };
  }
  if (/\b(robot|humanoid|chip|gpu|semiconductor|tsmc|nvidia|cuda|quantum|qubit)\b/.test(text)) {
    return { category: 'Semiconductors', topicGroup: 'Research', cardType: 'industry_update' };
  }
  if (/\b(internship|hiring|career|resume|interview|skill|fellowship)\b/.test(text)) {
    return { category: 'Career and Internships', topicGroup: 'Careers', cardType: 'career_skill' };
  }
  if (/\b(typescript|rust|python|react|vite|compiler|ide|sdk|framework|api)\b/.test(text)) {
    return { category: 'Software Development', topicGroup: 'Development', cardType: 'developer_tool' };
  }

  return { category: 'Startups and Industry', topicGroup: 'Industry', cardType: 'industry_update' };
}

export function evaluateEvidenceStatus(sources: StorySourceLink[]): EvidenceStatus {
  if (sources.length === 0) return 'Unverified Claim';
  const hasOfficial = sources.some(
    (s) => s.sourceType === 'official' || s.sourceType === 'research' || s.sourceType === 'documentation'
  );
  const independentCount = new Set(
    sources.filter((s) => s.sourceType === 'independent' || s.sourceType === 'official').map((s) => s.sourceName)
  ).size;

  if (hasOfficial && independentCount >= 2) return 'Primary Source Confirmed';
  if (hasOfficial) return 'Primary Source Confirmed';
  if (independentCount >= 2) return 'Independently Corroborated';
  if (sources.every((s) => s.sourceType === 'community')) return 'Community Discussion';
  return 'Developing Story';
}

export function mapCategoryToTopicGroup(category: TechCategory): Exclude<TopicFilter, 'All'> {
  switch (category) {
    case 'Artificial Intelligence':
    case 'Machine Learning':
    case 'Generative AI':
    case 'AI Agents':
      return 'AI';
    case 'Software Development':
    case 'Programming Languages':
    case 'Open Source':
      return 'Development';
    case 'Cloud Computing':
    case 'DevOps':
      return 'Cloud';
    case 'Data Engineering':
      return 'Data';
    case 'Cybersecurity':
      return 'Security';
    case 'Research and Innovation':
    case 'Quantum Computing':
    case 'Semiconductors':
    case 'Robotics and Physical AI':
      return 'Research';
    case 'Career and Internships':
      return 'Careers';
    case 'Startups and Industry':
    case 'Indian Technology Ecosystem':
    default:
      return 'Industry';
  }
}

export function rankStoriesForUser(
  stories: TechStory[],
  prefs: Pick<UserPreferences, 'interests'>,
  tab: 'for_you' | 'following' | 'latest',
  followedHandles: string[] = []
): TechStory[] {
  const interestSet = new Set(prefs.interests);
  const followedSet = new Set(followedHandles.map((h) => h.toLowerCase()));

  const list = [...stories];
  if (tab === 'latest') {
    return list.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  }

  if (tab === 'following') {
    const matched = list.filter((s) => {
      const pubHandle = `@${s.publisher
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 18)}`;
      const authorHandle = (s.authorHandle || '').toLowerCase();
      return (
        followedSet.has(pubHandle) ||
        (authorHandle && followedSet.has(authorHandle)) ||
        interestSet.has(s.category)
      );
    });
    const pool = matched.length > 0 ? matched : list;
    return pool.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  }

  // 'for_you': rank by interest alignment + editorial importance + breaking + recency
  // Never hide important stories outside interests!
  const now = Date.now();
  return list.sort((a, b) => {
    const score = (s: TechStory): number => {
      let val = 0;
      if (s.importanceLevel === 'high') val += 40;
      if (s.isBreaking) val += 30;
      if (interestSet.has(s.category)) val += 25;
      if (s.evidenceStatus === 'Primary Source Confirmed') val += 15;
      else if (s.evidenceStatus === 'Independently Corroborated') val += 10;
      const ageHours = Math.max(0, (now - Date.parse(s.publishedAt)) / (1000 * 60 * 60));
      val += Math.max(0, 24 - Math.min(24, ageHours * 0.4));
      return val;
    };
    return score(b) - score(a);
  });
}

export function inferStoryChannelType(story: TechStory): SourceChannelType {
  if (story.sourceChannelType) return story.sourceChannelType;
  const pub = story.publisher.toLowerCase();
  const url = story.originalUrl.toLowerCase();
  if (url.includes('youtube.com') || url.includes('youtu.be') || pub.includes('youtube')) {
    return 'youtube';
  }
  if (url.includes('github.com') || story.cardType === 'open_source' || pub.includes('github')) {
    return 'github';
  }
  if (
    pub.includes('hacker news') ||
    pub.includes('dev.to') ||
    pub.includes('lobste') ||
    pub.includes('reddit') ||
    pub.includes('social') ||
    story.evidenceStatus === 'Community Discussion'
  ) {
    return 'social_discussion';
  }
  return 'research_news';
}

export function matchesSourceChannelFilter(
  story: TechStory,
  channelFilter?: SourceChannelFilter
): boolean {
  if (!channelFilter || channelFilter === 'All') return true;
  const ch = inferStoryChannelType(story);
  if (channelFilter === 'YouTube') return ch === 'youtube';
  if (channelFilter === 'GitHub') return ch === 'github';
  if (channelFilter === 'Social') return ch === 'social_discussion';
  if (channelFilter === 'Research & News') return ch === 'research_news';
  return true;
}

export function filterStories(
  stories: TechStory[],
  options: {
    topic?: TopicFilter;
    sourceChannel?: SourceChannelFilter;
    query?: string;
    category?: string;
    evidenceStatus?: string;
    cardType?: string;
  }
): TechStory[] {
  const q = (options.query || '').trim().toLowerCase();
  return stories.filter((story) => {
    if (!matchesSourceChannelFilter(story, options.sourceChannel)) {
      return false;
    }
    if (options.topic && options.topic !== 'All' && story.topicGroup !== options.topic) {
      return false;
    }
    if (options.category && options.category !== 'All' && story.category !== options.category) {
      return false;
    }
    if (
      options.evidenceStatus &&
      options.evidenceStatus !== 'All' &&
      story.evidenceStatus !== options.evidenceStatus
    ) {
      return false;
    }
    if (options.cardType && options.cardType !== 'All' && story.cardType !== options.cardType) {
      return false;
    }
    if (q) {
      const haystack = [
        story.headline,
        story.shortSummary,
        story.whyItMatters,
        story.category,
        story.publisher,
        ...story.entities.companies,
        ...story.entities.technologies,
        ...story.entities.models,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function formatRelativeTime(isoDate: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) return 'Recently';
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function truncateAtWordBoundary(text: string, maxLength = 320): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace >= Math.floor(maxLength * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,:;.\-\s]+$/, '')}...`;
}

const BREAKING_ELIGIBLE_SOURCES = new Set([
  'openai-news',
  'google-developers',
  'aws-news',
  'nvidia-dev',
  'techcrunch',
  'the-verge',
]);

export function computeStorySignals(
  primary: NormalizedSourceRecord,
  cluster: NormalizedSourceRecord[],
  nowMs = Date.now()
): {
  importanceLevel: 'high' | 'standard';
  isBreaking: boolean;
  isTrending: boolean;
} {
  const pubMs = Date.parse(primary.published_at);
  const ageHours = Number.isNaN(pubMs) ? 999 : Math.max(0, (nowMs - pubMs) / (1000 * 60 * 60));
  const hnScore = Number(primary.metadata.hnScore || 0);
  const githubStars = Number(primary.metadata.stars || 0);

  // Only primary announcements/security advisories from official/news feeds within 12h count as Breaking;
  // routine GitHub repo updates (sorted by updated_at) and arXiv preprints are never auto-marked Breaking.
  const isBreakingEligibleSource = BREAKING_ELIGIBLE_SOURCES.has(primary.source_id);
  const isBreakingType =
    primary.content_type === 'breaking_announcement' || primary.content_type === 'cybersecurity';
  const isBreaking = isBreakingEligibleSource && isBreakingType && ageHours <= 12;

  const isTrending =
    hnScore >= 100 || (primary.source_id === 'github-repositories' && githubStars >= 2000);

  const importanceLevel: 'high' | 'standard' =
    cluster.length > 1 || primary.source_id === 'openai-news' || hnScore >= 150
      ? 'high'
      : 'standard';

  return { importanceLevel, isBreaking, isTrending };
}


export const TECH_CATEGORIES = [
  'Artificial Intelligence',
  'Machine Learning',
  'Generative AI',
  'AI Agents',
  'Software Development',
  'Programming Languages',
  'Cloud Computing',
  'Data Engineering',
  'Cybersecurity',
  'DevOps',
  'Open Source',
  'Startups and Industry',
  'Robotics and Physical AI',
  'Quantum Computing',
  'Semiconductors',
  'Career and Internships',
  'Research and Innovation',
  'Indian Technology Ecosystem',
] as const;

export type TechCategory = (typeof TECH_CATEGORIES)[number];

export const TOPIC_FILTERS = [
  'All',
  'AI',
  'Development',
  'Cloud',
  'Data',
  'Security',
  'Research',
  'Industry',
  'Careers',
] as const;

export type TopicFilter = (typeof TOPIC_FILTERS)[number];

export const EXPERIENCE_LEVELS = [
  'Beginner / Fresher',
  'Intermediate',
  'Advanced',
  'Professional',
] as const;

export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const EXPLANATION_STYLES = [
  'Simple explanations',
  'Balanced technical explanations',
  'Deep technical explanations',
] as const;

export type ExplanationStyle = (typeof EXPLANATION_STYLES)[number];

export type EvidenceStatus =
  | 'Primary Source Confirmed'
  | 'Independently Corroborated'
  | 'Developing Story'
  | 'Community Discussion'
  | 'Unverified Claim';

export type StoryCardType =
  | 'breaking_announcement'
  | 'ai_research'
  | 'developer_tool'
  | 'industry_update'
  | 'open_source'
  | 'cybersecurity'
  | 'career_skill';

export type DataOrigin = 'live_source' | 'curated_reference';

export type SourceChannelType = 'youtube' | 'github' | 'social_discussion' | 'research_news';

export const SOURCE_CHANNEL_FILTERS = [
  'All',
  'YouTube',
  'GitHub',
  'Social',
  'Research & News',
] as const;

export type SourceChannelFilter = (typeof SOURCE_CHANNEL_FILTERS)[number];

export interface NormalizedSourceRecord {
  source_id: string;
  source_name: string;
  title: string;
  url: string;
  author?: string;
  published_at: string;
  discovered_at: string;
  description: string;
  image_url?: string;
  channel_type?: SourceChannelType;
  category: TechCategory;
  content_type: StoryCardType;
  external_id: string;
  metadata: Record<string, string | number | boolean>;
}

export interface StorySourceLink {
  sourceName: string;
  sourceType: 'official' | 'independent' | 'research' | 'documentation' | 'community';
  url: string;
  publishedAt: string;
  claimSummary: string;
  contradictionNote?: string;
}

export interface StoryExplanationLevel {
  summary: string;
  whatHappened: string;
  technicalExplanation: string;
  howItWorks: string;
  whatToLearn: string;
}

export interface TechStory {
  id: string;
  headline: string;
  category: TechCategory;
  topicGroup: Exclude<TopicFilter, 'All'>;
  cardType: StoryCardType;
  importanceLevel: 'high' | 'standard';
  isBreaking: boolean;
  isTrending: boolean;
  dataOrigin: DataOrigin;
  sourceChannelType?: SourceChannelType;
  mediaKind?: 'youtube_video' | 'github_repo' | 'article';
  authorHandle?: string;
  externalMetrics?: {
    stars?: number;
    language?: string;
    comments?: number;
    score?: number;
  };
  publisher: string;
  publishedAt: string;
  readingTimeMinutes: number;
  corroboratingSourcesCount: number;
  evidenceStatus: EvidenceStatus;
  thumbnailUrl?: string;
  shortSummary: string;
  whyItMatters: string;
  whatHappened: string;
  technicalExplanation: string;
  howItWorks: string;
  industryImpact: string;
  whatToLearn: string;
  practicalApplications: string[];
  limitations: string[];
  relatedIds: string[];
  entities: {
    companies: string[];
    technologies: string[];
    models: string[];
    researchTopics: string[];
  };
  claims: string[];
  sources: StorySourceLink[];
  originalUrl: string;
  explanationsByLevel: {
    simple: StoryExplanationLevel;
    technical: StoryExplanationLevel;
    advanced: StoryExplanationLevel;
  };
}

export interface TechTool {
  id: string;
  name: string;
  tagline: string;
  description: string;
  problemSolved: string;
  category:
    | 'AI tools'
    | 'Developer tools'
    | 'Productivity'
    | 'Cloud'
    | 'Data engineering'
    | 'Security'
    | 'Open source';
  features: string[];
  pricingStatus: 'Free' | 'Paid' | 'Freemium' | 'Open Source';
  pricingNote: string;
  pricingSourceUrl: string;
  pricingVerifiedAt: string;
  officialUrl: string;
  docsUrl: string;
  githubUrl?: string;
  beginnerDifficulty: 'Beginner Friendly' | 'Intermediate' | 'Advanced';
  alternatives: string[];
  dataOrigin: DataOrigin;
}

export interface ArchitectureNode {
  id: string;
  label: string;
  role: string;
  detail: string;
}

export interface LearningQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningModule {
  id: string;
  title: string;
  subtitle: string;
  category: TechCategory;
  difficulty: ExperienceLevel;
  estimatedMinutes: number;
  introduction: string;
  beginnerExplanation: string;
  technicalExplanation: string;
  architectureNodes: ArchitectureNode[];
  workflowSteps: { step: string; title: string; detail: string }[];
  realWorldApplications: string[];
  toolsAndFrameworks: { name: string; role: string; url: string }[];
  githubRepos: { name: string; description: string; url: string }[];
  limitations: string[];
  futureDevelopments: string[];
  codeExample: {
    language: string;
    caption: string;
    code: string;
  };
  quiz: LearningQuizQuestion[];
  references: { label: string; url: string }[];
}

export interface TrendingItem {
  id: string;
  name: string;
  section:
    | 'Trending AI models'
    | 'Popular developer tools'
    | 'Fast-growing GitHub repositories'
    | 'Research developments'
    | 'Technology announcements'
    | 'Emerging industry discussions';
  category: TechCategory;
  whyTrending: string;
  sourceName: string;
  officialUrl: string;
  popularitySignal: string;
  growthSignal: string;
  editorialImportance: 'High' | 'Moderate' | 'Exploratory';
  verifiedMetricNote?: string;
  dataOrigin: DataOrigin;
}

export interface BriefingArchive {
  id: string;
  dateLabel: string;
  title: string;
  storyIds: string[];
  completed: boolean;
}

export interface UserPreferences {
  displayName: string;
  email?: string;
  interests: TechCategory[];
  experienceLevel: ExperienceLevel;
  explanationStyle: ExplanationStyle;
  theme: 'dark' | 'light' | 'system';
  notificationFrequency: 'daily' | 'important_only' | 'paused';
  onboardingCompleted: boolean;
  interestsCompleted: boolean;
  readingSpeedWpm: number;
  language: string;
  bannerPresetId?: string;
  bio?: string;
}

export interface ProfileMedia {
  avatarDataUrl?: string;
  bannerDataUrl?: string;
}

export interface SavedCollection {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface SavedItem {
  id: string;
  itemType: 'article' | 'tool' | 'research' | 'module' | 'briefing';
  itemId: string;
  title: string;
  subtitle: string;
  category: string;
  collectionId: string;
  url?: string;
  savedAt: string;
}

export interface ReadingHistoryEntry {
  id: string;
  itemType: 'article' | 'briefing' | 'module';
  itemId: string;
  title: string;
  category: string;
  durationMinutes: number;
  completedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category:
    | 'Major AI announcements'
    | 'New tools matching interests'
    | 'Important security updates'
    | 'New research'
    | 'Daily briefing ready'
    | 'Saved topic updates'
    | 'Community replies';
  createdAt: string;
  read: boolean;
  targetScreen?: ScreenId;
  targetId?: string;
}

export interface DiscussionPost {
  id: string;
  authorUid: string;
  authorName: string;
  storyId: string;
  kind: 'comment' | 'question' | 'github_share';
  content: string;
  githubUrl?: string;
  parentId?: string;
  isReported: boolean;
  likesCount: number;
  likedByMe?: boolean;
  createdAt: string;
}

export interface SocialAccount {
  id: string;
  uid: string;
  displayName: string;
  handle: string;
  bio: string;
  category: TechCategory;
  avatarUrl?: string;
  bannerPresetId: string;
  accountKind: 'member' | 'creator';
  verified: boolean;
  followersCount: number;
  followingCount: number;
  followsCurrentUser?: boolean;
  isRealUser?: boolean;
}

export interface UserSocialPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorHandle: string;
  authorAvatarUrl?: string;
  content: string;
  category: TechCategory;
  linkUrl?: string;
  createdAt: string;
  likesCount: number;
  likedByMe?: boolean;
  repostsCount: number;
  repostedByMe?: boolean;
}

export type ScreenId =
  | 'splash'
  | 'onboarding'
  | 'interests'
  | 'home'
  | 'detail'
  | 'explore'
  | 'briefing'
  | 'deep_dive'
  | 'trending'
  | 'tools'
  | 'verification'
  | 'search'
  | 'saved'
  | 'community'
  | 'notifications'
  | 'profile'
  | 'followers'
  | 'user_profile'
  | 'settings';

import type {
  NormalizedSourceRecord,
  SourceChannelType,
  StorySourceLink,
  TechStory,
} from '../types/techpulse.js';
import {
  calculateReadingTimeMinutes,
  clusterSourceRecords,
  computeStorySignals,
  evaluateEvidenceStatus,
  mapCategoryToTopicGroup,
} from '../utils/intelligence.js';
import { SOURCE_CONNECTORS, type ConnectorHealth } from './connectors.js';

export interface LiveIngestionResult {
  stories: TechStory[];
  health: ConnectorHealth[];
  ingestedAt: string;
  liveRecordCount: number;
}

const CACHE_TTL_MS = 3 * 60 * 1000;
let cachedResult: { expiresAt: number; payload: LiveIngestionResult } | null = null;

function inferSourceType(
  sourceId: string,
  channelType?: SourceChannelType
): StorySourceLink['sourceType'] {
  if (sourceId === 'arxiv-cs-ai' || sourceId === 'huggingface-blog') return 'research';
  if (
    channelType === 'social_discussion' ||
    sourceId === 'hacker-news' ||
    sourceId === 'devto-community' ||
    sourceId === 'reddit-tech-social' ||
    sourceId === 'lobsters'
  ) {
    return 'community';
  }
  if (
    sourceId === 'openai-news' ||
    sourceId === 'google-developers' ||
    sourceId === 'aws-news' ||
    sourceId === 'nvidia-dev' ||
    sourceId === 'github-repositories' ||
    sourceId === 'github-blog' ||
    channelType === 'youtube'
  ) {
    return 'official';
  }
  return 'independent';
}

function inferChannelType(primary: NormalizedSourceRecord): SourceChannelType {
  if (primary.channel_type) return primary.channel_type;
  if (primary.source_id.startsWith('youtube')) return 'youtube';
  if (primary.source_id.startsWith('github')) return 'github';
  if (
    primary.source_id === 'hacker-news' ||
    primary.source_id === 'devto-community' ||
    primary.source_id === 'reddit-tech-social' ||
    primary.source_id === 'lobsters' ||
    primary.source_id === 'x-social-tech-mirror'
  ) {
    return 'social_discussion';
  }
  return 'research_news';
}

function buildStoryFromCluster(cluster: NormalizedSourceRecord[], index: number): TechStory {
  const primary = cluster[0];
  const channelType = inferChannelType(primary);
  const sourceLinks: StorySourceLink[] = cluster.map((rec) => ({
    sourceName: rec.source_name,
    sourceType: inferSourceType(rec.source_id, rec.channel_type),
    url: rec.url,
    publishedAt: rec.published_at,
    claimSummary: rec.description || rec.title,
  }));

  const evidenceStatus = evaluateEvidenceStatus(sourceLinks);
  const readingTimeMinutes = calculateReadingTimeMinutes([
    primary.title,
    primary.description,
    ...cluster.map((c) => c.description),
  ]);

  const summary =
    primary.description ||
    `${primary.title} — surfaced from ${primary.source_name}.`;

  const topicGroup = mapCategoryToTopicGroup(primary.category);
  const signals = computeStorySignals(primary, cluster);

  const stars = typeof primary.metadata.stars === 'number' ? primary.metadata.stars : undefined;
  const language =
    typeof primary.metadata.language === 'string' ? primary.metadata.language : undefined;
  const comments =
    typeof primary.metadata.comments === 'number'
      ? primary.metadata.comments
      : typeof primary.metadata.hnComments === 'number'
        ? primary.metadata.hnComments
        : undefined;
  const score =
    typeof primary.metadata.score === 'number'
      ? primary.metadata.score
      : typeof primary.metadata.hnScore === 'number'
        ? primary.metadata.hnScore
        : undefined;

  return {
    id: `live-${primary.source_id}-${index}-${primary.external_id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)}`,
    headline: primary.title,
    category: primary.category,
    topicGroup,
    cardType: primary.content_type,
    importanceLevel: signals.importanceLevel,
    isBreaking: signals.isBreaking,
    isTrending: signals.isTrending,
    dataOrigin: 'live_source',
    sourceChannelType: channelType,
    mediaKind:
      channelType === 'youtube'
        ? 'youtube_video'
        : channelType === 'github'
          ? 'github_repo'
          : 'article',
    externalMetrics:
      stars !== undefined || language || comments !== undefined || score !== undefined
        ? { stars, language, comments, score }
        : undefined,
    publisher: primary.source_name,
    publishedAt: primary.published_at,
    readingTimeMinutes,
    corroboratingSourcesCount: new Set(cluster.map((c) => c.source_name)).size,
    evidenceStatus,
    thumbnailUrl: primary.image_url,
    shortSummary: summary,
    whyItMatters: `Live update captured from ${primary.source_name}. Open the thread view or generate an AI-assisted technical breakdown grounded in this source.`,
    whatHappened: summary,
    technicalExplanation: `Source excerpt: ${summary} Click "Generate AI Breakdown" in the thread view to synthesize multi-level explanations using Gemini.`,
    howItWorks: 'Follow the primary source link below for original architecture notes, benchmarks, video walkthroughs, or repository code.',
    industryImpact: `Tracked under ${primary.category} via Tech+'s ${primary.source_name} connector.`,
    whatToLearn: `Review the primary publication from ${primary.source_name} and explore related concepts in Tech+ Deep Dive.`,
    practicalApplications: ['Evaluate applicability against your current engineering stack via the primary link.'],
    limitations: ['Live feed items show authorized excerpts only; click the original publisher link for full details.'],
    relatedIds: [],
    entities: {
      companies: [primary.source_name],
      technologies: [primary.category],
      models: [],
      researchTopics: [primary.category],
    },
    claims: [summary],
    sources: sourceLinks,
    originalUrl: primary.url,
    explanationsByLevel: {
      simple: {
        summary,
        whatHappened: summary,
        technicalExplanation: `Reported by ${primary.source_name}. Use the AI Deepen button for a tailored plain-language explanation.`,
        howItWorks: `See ${primary.source_name} for full details.`,
        whatToLearn: `Explore ${primary.category} fundamentals in Deep Dive Learning.`,
      },
      technical: {
        summary,
        whatHappened: summary,
        technicalExplanation: summary,
        howItWorks: `Source record URL: ${primary.url}`,
        whatToLearn: `Review primary documentation linked from ${primary.source_name}.`,
      },
      advanced: {
        summary,
        whatHappened: summary,
        technicalExplanation: summary,
        howItWorks: `Metadata keys: ${Object.keys(primary.metadata).join(', ') || 'standard RSS/API record'}.`,
        whatToLearn: `Inspect original implementation, video, or paper directly at ${primary.url}.`,
      },
    },
  };
}

export async function runLiveIngestionPipeline(forceRefresh = false): Promise<LiveIngestionResult> {
  if (!forceRefresh && cachedResult && Date.now() < cachedResult.expiresAt) {
    return cachedResult.payload;
  }

  const allRecords: NormalizedSourceRecord[] = [];
  const health: ConnectorHealth[] = [];

  await Promise.all(
    SOURCE_CONNECTORS.map(async (connector) => {
      try {
        const records = await connector.fetchRecords();
        allRecords.push(...records);
        health.push({
          sourceId: connector.id,
          sourceName: connector.name,
          method: connector.method,
          status: 'ok',
          fetchedCount: records.length,
        });
      } catch (err) {
        health.push({
          sourceId: connector.id,
          sourceName: connector.name,
          method: connector.method,
          status: 'unavailable',
          fetchedCount: 0,
          message: err instanceof Error ? err.message : 'Feed unavailable',
        });
      }
    })
  );

  // Sort freshest items first so clustering preserves recent primary publications at cluster head
  allRecords.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));

  const clusters = clusterSourceRecords(allRecords);
  const stories = clusters.map((cluster, idx) => buildStoryFromCluster(cluster, idx));

  const payload: LiveIngestionResult = {
    stories,
    health,
    ingestedAt: new Date().toISOString(),
    liveRecordCount: allRecords.length,
  };

  cachedResult = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload,
  };

  return payload;
}

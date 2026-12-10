import type {
  NormalizedSourceRecord,
  SourceChannelType,
  StoryCardType,
  TechCategory,
} from '../types/techpulse.js';
import {
  classifyTopicAndGroup,
  sanitizeExternalUrl,
  truncateAtWordBoundary,
} from '../utils/intelligence.js';

export interface ConnectorHealth {
  sourceId: string;
  sourceName: string;
  method: string;
  status: 'ok' | 'unavailable';
  fetchedCount: number;
  message?: string;
}

export interface SourceConnector {
  id: string;
  name: string;
  method: string;
  fetchRecords: () => Promise<NormalizedSourceRecord[]>;
}

export function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractXmlTag(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]) : '';
}

export function parseRssOrAtomXml(
  xml: string,
  sourceId: string,
  sourceName: string,
  fallbackCategory: TechCategory = 'Artificial Intelligence',
  fallbackType: StoryCardType = 'industry_update',
  limit = 12,
  channelType: SourceChannelType = 'research_news'
): NormalizedSourceRecord[] {
  const nowIso = new Date().toISOString();
  const records: NormalizedSourceRecord[] = [];

  const rssItems = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const atomEntries = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  const blocks = (rssItems.length > 0 ? rssItems : atomEntries).slice(0, limit);

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const title = extractXmlTag(block, 'title');
    let link = extractXmlTag(block, 'link');
    if (!link) {
      const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
      if (hrefMatch) link = hrefMatch[1];
    }
    const safeUrl = sanitizeExternalUrl(link);
    if (!title || !safeUrl) continue;

    const description =
      extractXmlTag(block, 'description') ||
      extractXmlTag(block, 'summary') ||
      extractXmlTag(block, 'content') ||
      `${title} — reported by ${sourceName}.`;

    const thumbMatch =
      block.match(/<media:(?:thumbnail|content)[^>]+url=["']([^"']+)["']/i) ||
      block.match(/<enclosure[^>]+type=["']image\/[^"']+["'][^>]+url=["']([^"']+)["']/i);
    const imageUrl = thumbMatch ? sanitizeExternalUrl(thumbMatch[1]) || undefined : undefined;

    const pubRaw =
      extractXmlTag(block, 'pubDate') ||
      extractXmlTag(block, 'published') ||
      extractXmlTag(block, 'updated');
    const publishedAt =
      pubRaw && !Number.isNaN(Date.parse(pubRaw)) ? new Date(pubRaw).toISOString() : nowIso;

    const classified = classifyTopicAndGroup(title, description);

    records.push({
      source_id: sourceId,
      source_name: sourceName,
      title,
      url: safeUrl,
      author: extractXmlTag(block, 'author') || extractXmlTag(block, 'dc:creator') || undefined,
      published_at: publishedAt,
      discovered_at: nowIso,
      description: truncateAtWordBoundary(description, 320),
      image_url: imageUrl,
      channel_type: channelType,
      category: classified.category || fallbackCategory,
      content_type: classified.cardType || fallbackType,
      external_id: extractXmlTag(block, 'guid') || extractXmlTag(block, 'id') || `${sourceId}-${i}`,
      metadata: { feedType: rssItems.length > 0 ? 'rss' : 'atom' },
    });
  }

  return records;
}

export function parseYouTubeAtomXml(
  xml: string,
  channelId: string,
  channelName: string,
  fallbackCategory: TechCategory = 'Software Development',
  limit = 8
): NormalizedSourceRecord[] {
  const nowIso = new Date().toISOString();
  const entries = (xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || []).slice(0, limit);
  const records: NormalizedSourceRecord[] = [];

  for (let i = 0; i < entries.length; i++) {
    const block = entries[i];
    const title = extractXmlTag(block, 'title');
    const videoId = extractXmlTag(block, 'yt:videoId');
    let link = '';
    const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
    if (hrefMatch) link = hrefMatch[1];
    if (!link && videoId) {
      link = `https://www.youtube.com/watch?v=${videoId}`;
    }
    const safeUrl = sanitizeExternalUrl(link);
    if (!title || !safeUrl) continue;

    const rawDesc = extractXmlTag(block, 'media:description') || `${title} — YouTube video by ${channelName}.`;
    const thumbMatch = block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i);
    const fallbackThumb = videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : undefined;
    const imageUrl = sanitizeExternalUrl(thumbMatch?.[1] || fallbackThumb) || undefined;

    const pubRaw = extractXmlTag(block, 'published') || extractXmlTag(block, 'updated');
    const publishedAt =
      pubRaw && !Number.isNaN(Date.parse(pubRaw)) ? new Date(pubRaw).toISOString() : nowIso;

    const classified = classifyTopicAndGroup(title, rawDesc);

    records.push({
      source_id: `youtube-${channelId}`,
      source_name: `${channelName} (YouTube)`,
      title,
      url: safeUrl,
      author: channelName,
      published_at: publishedAt,
      discovered_at: nowIso,
      description: truncateAtWordBoundary(rawDesc, 300),
      image_url: imageUrl,
      channel_type: 'youtube',
      category: classified.category || fallbackCategory,
      content_type: classified.cardType || 'developer_tool',
      external_id: videoId || `yt-${channelId}-${i}`,
      metadata: {
        platform: 'youtube',
        videoId: videoId || '',
        channelId,
      },
    });
  }

  return records;
}

export const hackerNewsConnector: SourceConnector = {
  id: 'hacker-news',
  name: 'Hacker News Top & Best',
  method: 'Official Firebase REST API',
  async fetchRecords() {
    const [topRes, bestRes] = await Promise.all([
      fetch('https://hacker-news.firebaseio.com/v0/topstories.json', {
        signal: AbortSignal.timeout(3500),
      }),
      fetch('https://hacker-news.firebaseio.com/v0/beststories.json', {
        signal: AbortSignal.timeout(3500),
      }),
    ]);
    if (!topRes.ok) throw new Error(`HN HTTP ${topRes.status}`);
    const topIds = (await topRes.json()) as number[];
    const bestIds = bestRes.ok ? ((await bestRes.json()) as number[]) : [];
    const mergedIds = Array.from(new Set([...topIds.slice(0, 18), ...bestIds.slice(0, 10)])).slice(0, 24);

    interface HackerNewsItem {
      id: number;
      type?: string;
      title?: string;
      url?: string;
      by?: string;
      time?: number;
      score?: number;
      descendants?: number;
    }

    const items = await Promise.all(
      mergedIds.map(async (id): Promise<HackerNewsItem | null> => {
        try {
          const res = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
            signal: AbortSignal.timeout(2500),
          });
          if (!res.ok) return null;
          return (await res.json()) as HackerNewsItem;
        } catch {
          return null;
        }
      })
    );

    const nowIso = new Date().toISOString();
    const records: NormalizedSourceRecord[] = [];

    for (const item of items) {
      if (!item || item.type !== 'story' || !item.title) continue;
      const safeUrl = sanitizeExternalUrl(item.url) || `https://news.ycombinator.com/item?id=${item.id}`;
      const classified = classifyTopicAndGroup(item.title, '');
      records.push({
        source_id: 'hacker-news',
        source_name: 'Hacker News',
        title: String(item.title),
        url: safeUrl,
        author: item.by ? String(item.by) : undefined,
        published_at: item.time ? new Date(item.time * 1000).toISOString() : nowIso,
        discovered_at: nowIso,
        description: `Developer community thread (${Number(item.score || 0)} points, ${Number(item.descendants || 0)} comments on Hacker News).`,
        channel_type: 'social_discussion',
        category: classified.category,
        content_type: classified.cardType,
        external_id: String(item.id),
        metadata: {
          hnScore: Number(item.score || 0),
          hnComments: Number(item.descendants || 0),
          hnThreadUrl: `https://news.ycombinator.com/item?id=${item.id}`,
        },
      });
    }

    return records;
  },
};

export const arxivConnector: SourceConnector = {
  id: 'arxiv-cs-ai',
  name: 'arXiv cs.AI / cs.LG / cs.SE',
  method: 'Official Atom Query API',
  async fetchRecords() {
    const res = await fetch(
      'https://export.arxiv.org/api/query?search_query=cat:cs.AI+OR+cat:cs.LG+OR+cat:cs.SE&sortBy=submittedDate&sortOrder=descending&max_results=16',
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) throw new Error(`arXiv HTTP ${res.status}`);
    const xml = await res.text();
    return parseRssOrAtomXml(
      xml,
      'arxiv-cs-ai',
      'arXiv Research',
      'Research and Innovation',
      'ai_research',
      16,
      'research_news'
    );
  },
};

export const githubConnector: SourceConnector = {
  id: 'github-repositories',
  name: 'GitHub Trending & Open Source',
  method: 'Official REST API v3',
  async fetchRecords() {
    const queries = [
      'https://api.github.com/search/repositories?q=topic:ai-agents+stars:>100&sort=updated&order=desc&per_page=14',
      'https://api.github.com/search/repositories?q=topic:llm+OR+topic:developer-tools+stars:>250&sort=updated&order=desc&per_page=14',
      'https://api.github.com/search/repositories?q=topic:open-source+stars:>500&sort=updated&order=desc&per_page=12',
    ];

    const responses = await Promise.all(
      queries.map(async (qUrl) => {
        try {
          const res = await fetch(qUrl, {
            headers: {
              Accept: 'application/vnd.github+json',
              'User-Agent': 'TechPlus-Aggregator',
            },
            signal: AbortSignal.timeout(4000),
          });
          if (!res.ok) return [];
          const data = (await res.json()) as {
            items?: Array<{
              id: number;
              full_name: string;
              html_url: string;
              description: string | null;
              stargazers_count: number;
              language: string | null;
              updated_at: string;
              owner?: { login?: string };
            }>;
          };
          return data.items || [];
        } catch {
          return [];
        }
      })
    );

    const seen = new Set<number>();
    const nowIso = new Date().toISOString();
    const records: NormalizedSourceRecord[] = [];

    for (const repoList of responses) {
      for (const repo of repoList) {
        if (seen.has(repo.id)) continue;
        seen.add(repo.id);
        const safeUrl = sanitizeExternalUrl(repo.html_url);
        if (!safeUrl) continue;
        const classified = classifyTopicAndGroup(repo.full_name, repo.description || '');
        records.push({
          source_id: 'github-repositories',
          source_name: 'GitHub Open Source',
          title: `${repo.full_name} — Open-Source Repository`,
          url: safeUrl,
          author: repo.owner?.login,
          published_at: repo.updated_at || nowIso,
          discovered_at: nowIso,
          description: truncateAtWordBoundary(
            repo.description || 'Active open-source AI and developer engineering repository.',
            280
          ),
          channel_type: 'github',
          category: classified.category === 'Startups and Industry' ? 'Open Source' : classified.category,
          content_type: 'open_source',
          external_id: String(repo.id),
          metadata: {
            stars: repo.stargazers_count,
            language: repo.language || 'Multiple',
          },
        });
      }
    }

    if (records.length === 0) {
      throw new Error('GitHub API returned 0 repositories or rate limited');
    }

    return records;
  },
};

export const devToConnector: SourceConnector = {
  id: 'devto-community',
  name: 'Dev.to Engineering Discussions',
  method: 'Public JSON API',
  async fetchRecords() {
    const res = await fetch('https://dev.to/api/articles?per_page=18&top=1', {
      headers: { 'User-Agent': 'TechPlus-Aggregator' },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) throw new Error(`Dev.to HTTP ${res.status}`);
    const items = (await res.json()) as Array<{
      id: number;
      title: string;
      description: string;
      url: string;
      cover_image?: string | null;
      social_image?: string | null;
      published_at: string;
      comments_count?: number;
      public_reactions_count?: number;
      user?: { name?: string; username?: string };
    }>;

    const nowIso = new Date().toISOString();
    const records: NormalizedSourceRecord[] = [];
    for (const item of items) {
      const safeUrl = sanitizeExternalUrl(item.url);
      if (!item.title || !safeUrl) continue;
      const classified = classifyTopicAndGroup(item.title, item.description || '');
      const imageUrl = sanitizeExternalUrl(item.cover_image || item.social_image || undefined) || undefined;
      records.push({
        source_id: 'devto-community',
        source_name: 'Dev.to Community',
        title: item.title,
        url: safeUrl,
        author: item.user?.name || item.user?.username,
        published_at: item.published_at || nowIso,
        discovered_at: nowIso,
        description: truncateAtWordBoundary(
          item.description || 'Community engineering article and developer discussion.',
          300
        ),
        image_url: imageUrl,
        channel_type: 'social_discussion',
        category: classified.category,
        content_type: classified.cardType,
        external_id: String(item.id),
        metadata: {
          score: Number(item.public_reactions_count || 0),
          comments: Number(item.comments_count || 0),
        },
      });
    }
    return records;
  },
};

export const redditTechConnector: SourceConnector = {
  id: 'reddit-tech-social',
  name: 'Reddit AI & Programming',
  method: 'Public Subreddit JSON Feed',
  async fetchRecords() {
    const res = await fetch(
      'https://www.reddit.com/r/MachineLearning+programming+LocalLLaMA/hot.json?limit=15',
      {
        headers: { 'User-Agent': 'TechPlus-Reader/1.0 (+https://techplus.app)' },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) throw new Error(`Reddit HTTP ${res.status}`);
    const data = (await res.json()) as {
      data?: {
        children?: Array<{
          data?: {
            id: string;
            title: string;
            selftext?: string;
            url?: string;
            permalink?: string;
            subreddit_name_prefixed?: string;
            author?: string;
            score?: number;
            num_comments?: number;
            created_utc?: number;
          };
        }>;
      };
    };

    const nowIso = new Date().toISOString();
    const records: NormalizedSourceRecord[] = [];
    for (const child of data.data?.children || []) {
      const p = child.data;
      if (!p || !p.title) continue;
      const fallbackLink = p.permalink ? `https://www.reddit.com${p.permalink}` : '';
      const safeUrl = sanitizeExternalUrl(p.url) || sanitizeExternalUrl(fallbackLink);
      if (!safeUrl) continue;
      const classified = classifyTopicAndGroup(p.title, p.selftext || '');
      records.push({
        source_id: 'reddit-tech-social',
        source_name: p.subreddit_name_prefixed || 'Reddit Tech',
        title: p.title,
        url: safeUrl,
        author: p.author,
        published_at: p.created_utc ? new Date(p.created_utc * 1000).toISOString() : nowIso,
        discovered_at: nowIso,
        description: truncateAtWordBoundary(
          p.selftext ||
            `Social discussion thread in ${p.subreddit_name_prefixed || 'tech communities'} (${Number(p.score || 0)} upvotes, ${Number(p.num_comments || 0)} comments).`,
          300
        ),
        channel_type: 'social_discussion',
        category: classified.category,
        content_type: classified.cardType,
        external_id: p.id,
        metadata: {
          score: Number(p.score || 0),
          comments: Number(p.num_comments || 0),
        },
      });
    }
    return records;
  },
};

export function createYouTubeConnector(
  channelId: string,
  channelName: string,
  fallbackCategory: TechCategory
): SourceConnector {
  return {
    id: `youtube-${channelId}`,
    name: `${channelName} (YouTube)`,
    method: 'Official YouTube Atom Feed',
    async fetchRecords() {
      const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
        headers: { 'User-Agent': 'TechPlus-YouTube-Reader/1.0' },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) throw new Error(`${channelName} YouTube HTTP ${res.status}`);
      const xml = await res.text();
      return parseYouTubeAtomXml(xml, channelId, channelName, fallbackCategory, 6);
    },
  };
}

export function createRssConnector(
  id: string,
  name: string,
  feedUrl: string,
  fallbackCategory: TechCategory,
  fallbackType: StoryCardType,
  limit = 10,
  channelType: SourceChannelType = 'research_news'
): SourceConnector {
  return {
    id,
    name,
    method: 'Public RSS / Atom Feed',
    async fetchRecords() {
      const res = await fetch(feedUrl, {
        headers: { 'User-Agent': 'TechPlus-RSS-Reader/1.0' },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) throw new Error(`${name} HTTP ${res.status}`);
      const xml = await res.text();
      return parseRssOrAtomXml(xml, id, name, fallbackCategory, fallbackType, limit, channelType);
    },
  };
}

export const SOURCE_CONNECTORS: SourceConnector[] = [
  // Multi-query GitHub + Social Discussion Aggregators
  githubConnector,
  hackerNewsConnector,
  devToConnector,
  redditTechConnector,
  createRssConnector(
    'lobsters',
    'Lobste.rs',
    'https://lobste.rs/rss',
    'Software Development',
    'developer_tool',
    12,
    'social_discussion'
  ),
  createRssConnector(
    'x-social-tech-mirror',
    'X & Social Tech Pulse',
    'https://news.google.com/rss/search?q=site:x.com+OR+%22AI+agents%22+OR+%22open+source%22+developer+technology&hl=en-US&gl=US&ceid=US:en',
    'Artificial Intelligence',
    'industry_update',
    14,
    'social_discussion'
  ),

  // YouTube Engineering, AI & Developer Channels
  createYouTubeConnector('UCsBjURrPoezykLs9EqgamOA', 'Fireship', 'Software Development'),
  createYouTubeConnector('UC_x5XG1OV2P6uZZ5FSM9Ttw', 'Google for Developers', 'AI Agents'),
  createYouTubeConnector('UCbfYPyITQ-7l4upoX8nvctg', 'Two Minute Papers', 'Research and Innovation'),
  createYouTubeConnector('UCXUPKJO5MZQN11PqgIvyuvQ', 'Andrej Karpathy', 'Machine Learning'),
  createYouTubeConnector('UCHlNU7kIZhRgSbhHvFoy72w', 'Hugging Face', 'Open Source'),
  createYouTubeConnector('UCLq8gNoee7oXM7MvTdjyQvA', 'Vercel', 'Software Development'),
  createYouTubeConnector('UC8butISFwT-Wl7EV0hUK0BQ', 'freeCodeCamp', 'Programming Languages'),

  // Research & Official Engineering Blogs
  arxivConnector,
  createRssConnector(
    'huggingface-blog',
    'Hugging Face Blog',
    'https://huggingface.co/blog/feed.xml',
    'Open Source',
    'ai_research',
    10,
    'research_news'
  ),
  createRssConnector(
    'github-blog',
    'The GitHub Blog',
    'https://github.blog/feed/',
    'Open Source',
    'open_source',
    10,
    'github'
  ),
  createRssConnector(
    'techcrunch',
    'TechCrunch',
    'https://techcrunch.com/feed/',
    'Startups and Industry',
    'industry_update',
    10,
    'research_news'
  ),
  createRssConnector(
    'the-verge',
    'The Verge',
    'https://www.theverge.com/rss/index.xml',
    'Artificial Intelligence',
    'industry_update',
    10,
    'research_news'
  ),
  createRssConnector(
    'openai-news',
    'OpenAI News',
    'https://openai.com/news/rss.xml',
    'Artificial Intelligence',
    'breaking_announcement',
    10,
    'research_news'
  ),
  createRssConnector(
    'google-developers',
    'Google Developers Blog',
    'https://developers.googleblog.com/feeds/posts/default',
    'Software Development',
    'developer_tool',
    10,
    'research_news'
  ),
  createRssConnector(
    'aws-news',
    'AWS News Blog',
    'https://aws.amazon.com/blogs/aws/feed/',
    'Cloud Computing',
    'industry_update',
    10,
    'research_news'
  ),
  createRssConnector(
    'nvidia-dev',
    'NVIDIA Technical Blog',
    'https://developer.nvidia.com/blog/feed/',
    'Semiconductors',
    'ai_research',
    10,
    'research_news'
  ),
];

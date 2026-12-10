import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateReadingTimeMinutes,
  classifyTopicAndGroup,
  clusterSourceRecords,
  computeStorySignals,
  evaluateEvidenceStatus,
  filterStories,
  rankStoriesForUser,
  sanitizeExternalUrl,
  truncateAtWordBoundary,
} from './intelligence';
import type { NormalizedSourceRecord, TechStory } from '../types/techpulse';

test('calculateReadingTimeMinutes calculates duration from actual word count', () => {
  const words400 = Array.from({ length: 400 }, () => 'token').join(' ');
  assert.equal(calculateReadingTimeMinutes([words400], 200), 2);
  assert.equal(calculateReadingTimeMinutes(['short snippet'], 200), 1);
});

test('sanitizeExternalUrl allows only http/https URLs and blocks javascript:/data:', () => {
  assert.equal(sanitizeExternalUrl('https://openai.com/news'), 'https://openai.com/news');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeExternalUrl('not a url'), null);
});

test('clusterSourceRecords merges duplicate stories across sources while preserving all records', () => {
  const records: NormalizedSourceRecord[] = [
    {
      source_id: 'openai',
      source_name: 'OpenAI News',
      title: 'OpenAI Releases Reasoning Model Update for Developers',
      url: 'https://openai.com/index/reasoning-update',
      published_at: '2026-12-09T10:00:00Z',
      discovered_at: '2026-12-09T10:05:00Z',
      description: 'Official release notes.',
      category: 'Artificial Intelligence',
      content_type: 'breaking_announcement',
      external_id: '1',
      metadata: {},
    },
    {
      source_id: 'hn',
      source_name: 'Hacker News',
      title: 'OpenAI Releases Reasoning Model Update for Developers and API',
      url: 'https://news.ycombinator.com/item?id=999',
      published_at: '2026-12-09T10:20:00Z',
      discovered_at: '2026-12-09T10:25:00Z',
      description: 'Discussion thread.',
      category: 'Artificial Intelligence',
      content_type: 'breaking_announcement',
      external_id: '999',
      metadata: {},
    },
    {
      source_id: 'arxiv',
      source_name: 'arXiv cs.LG',
      title: 'Sub-millisecond KV Cache Compression for Edge Transformers',
      url: 'https://arxiv.org/abs/2612.0001',
      published_at: '2026-12-09T09:00:00Z',
      discovered_at: '2026-12-09T09:10:00Z',
      description: 'Research paper.',
      category: 'Research and Innovation',
      content_type: 'ai_research',
      external_id: '2612.0001',
      metadata: {},
    },
  ];

  const clusters = clusterSourceRecords(records);
  assert.equal(clusters.length, 2);
  assert.equal(clusters[0].length, 2);
  assert.equal(clusters[1].length, 1);
});

test('classifyTopicAndGroup classifies cybersecurity, AI agents, and Indian ecosystem accurately', () => {
  assert.equal(
    classifyTopicAndGroup('Critical CVE vulnerability patched in OpenSSL', 'Security advisory').category,
    'Cybersecurity'
  );
  assert.equal(
    classifyTopicAndGroup('Multi-agent MCP tool calling standard gains adoption', 'Agentic workflow').category,
    'AI Agents'
  );
  assert.equal(
    classifyTopicAndGroup('Bengaluru startup launches Sarvam speech model for Indian languages', 'India AI').category,
    'Indian Technology Ecosystem'
  );
});

test('evaluateEvidenceStatus distinguishes primary, corroborated, and community sources', () => {
  assert.equal(
    evaluateEvidenceStatus([
      {
        sourceName: 'Official Blog',
        sourceType: 'official',
        url: 'https://example.com',
        publishedAt: '2026-12-09T00:00:00Z',
        claimSummary: 'Primary announcement',
      },
    ]),
    'Primary Source Confirmed'
  );
  assert.equal(
    evaluateEvidenceStatus([
      {
        sourceName: 'Hacker News',
        sourceType: 'community',
        url: 'https://news.ycombinator.com',
        publishedAt: '2026-12-09T00:00:00Z',
        claimSummary: 'Thread',
      },
    ]),
    'Community Discussion'
  );
});

test('rankStoriesForUser boosts user interests without hiding high-importance stories', () => {
  const baseStory = (overrides: Partial<TechStory>): TechStory => ({
    id: 's1',
    headline: 'Story',
    category: 'Artificial Intelligence',
    topicGroup: 'AI',
    cardType: 'breaking_announcement',
    importanceLevel: 'standard',
    isBreaking: false,
    isTrending: false,
    dataOrigin: 'curated_reference',
    publisher: 'Source',
    publishedAt: new Date().toISOString(),
    readingTimeMinutes: 3,
    corroboratingSourcesCount: 2,
    evidenceStatus: 'Primary Source Confirmed',
    shortSummary: 'Summary',
    whyItMatters: 'Matters',
    whatHappened: 'Happened',
    technicalExplanation: 'Tech',
    howItWorks: 'Works',
    industryImpact: 'Impact',
    whatToLearn: 'Learn',
    practicalApplications: [],
    limitations: [],
    relatedIds: [],
    entities: { companies: [], technologies: [], models: [], researchTopics: [] },
    claims: [],
    sources: [],
    originalUrl: 'https://example.com',
    explanationsByLevel: {
      simple: { summary: '', whatHappened: '', technicalExplanation: '', howItWorks: '', whatToLearn: '' },
      technical: { summary: '', whatHappened: '', technicalExplanation: '', howItWorks: '', whatToLearn: '' },
      advanced: { summary: '', whatHappened: '', technicalExplanation: '', howItWorks: '', whatToLearn: '' },
    },
    ...overrides,
  });

  const sInterest = baseStory({ id: 'interest', category: 'Cybersecurity', topicGroup: 'Security' });
  const sMajorOther = baseStory({
    id: 'major',
    category: 'Semiconductors',
    topicGroup: 'Research',
    importanceLevel: 'high',
    isBreaking: true,
  });

  const ranked = rankStoriesForUser([sInterest, sMajorOther], { interests: ['Cybersecurity'] }, 'for_you');
  assert.equal(ranked.length, 2); // Does not hide non-interest stories
  assert.equal(ranked[0].id, 'major'); // High importance + breaking ranks above standard interest

  const filtered = filterStories(ranked, { topic: 'Security' });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'interest');
});

test('truncateAtWordBoundary never slices words in half', () => {
  const input = 'Build fast, calibrated local AI logic into your Android, iOS, web, and desktop applications without cloud latency.';
  const truncated = truncateAtWordBoundary(input, 80);
  assert.ok(truncated.endsWith('...'));
  assert.ok(!truncated.includes('applicat...'));
  assert.equal(truncateAtWordBoundary('Short text', 80), 'Short text');
});

test('computeStorySignals avoids marking routine GitHub pushes as Breaking', () => {
  const nowMs = Date.parse('2026-12-09T12:00:00Z');
  const ghRecord: NormalizedSourceRecord = {
    source_id: 'github-repositories',
    source_name: 'GitHub Open Source',
    title: 'owner/repo — Open-Source Repository',
    url: 'https://github.com/owner/repo',
    published_at: '2026-12-09T11:55:00Z',
    discovered_at: '2026-12-09T12:00:00Z',
    description: 'Active repository.',
    category: 'Open Source',
    content_type: 'open_source',
    external_id: '100',
    metadata: { stars: 350 },
  };
  const ghSignals = computeStorySignals(ghRecord, [ghRecord], nowMs);
  assert.equal(ghSignals.isBreaking, false);
  assert.equal(ghSignals.importanceLevel, 'standard');
  assert.equal(ghSignals.isTrending, false);

  const openaiRecord: NormalizedSourceRecord = {
    ...ghRecord,
    source_id: 'openai-news',
    source_name: 'OpenAI News',
    content_type: 'breaking_announcement',
    metadata: {},
  };
  const openaiSignals = computeStorySignals(openaiRecord, [openaiRecord], nowMs);
  assert.equal(openaiSignals.isBreaking, true);
  assert.equal(openaiSignals.importanceLevel, 'high');
});

import { parseYouTubeAtomXml } from '../server/connectors';

test('parseYouTubeAtomXml extracts video ID, thumbnail, and youtube channel metadata', () => {
  const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
    <entry>
      <yt:videoId>abc123XYZ</yt:videoId>
      <title>Building AI Agents in 100 Seconds</title>
      <link rel="alternate" href="https://www.youtube.com/watch?v=abc123XYZ"/>
      <published>2026-12-09T08:00:00+00:00</published>
      <media:group>
        <media:thumbnail url="https://i1.ytimg.com/vi/abc123XYZ/hqdefault.jpg" width="480" height="360"/>
        <media:description>Fast technical overview of tool-calling AI agents.</media:description>
      </media:group>
    </entry>
  </feed>`;

  const recs = parseYouTubeAtomXml(sampleXml, 'UCsBjURrPoezykLs9EqgamOA', 'Fireship', 'AI Agents');
  assert.equal(recs.length, 1);
  assert.equal(recs[0].channel_type, 'youtube');
  assert.equal(recs[0].url, 'https://www.youtube.com/watch?v=abc123XYZ');
  assert.equal(recs[0].image_url, 'https://i1.ytimg.com/vi/abc123XYZ/hqdefault.jpg');
  assert.equal(recs[0].source_name, 'Fireship (YouTube)');
});

test('filterStories filters accurately by sourceChannel (YouTube, GitHub, Social, Research & News)', () => {
  const mk = (id: string, sourceChannelType: TechStory['sourceChannelType'], originalUrl: string): TechStory => ({
    id,
    headline: `Item ${id}`,
    category: 'Artificial Intelligence',
    topicGroup: 'AI',
    cardType: 'industry_update',
    importanceLevel: 'standard',
    isBreaking: false,
    isTrending: false,
    dataOrigin: 'live_source',
    sourceChannelType,
    publisher: 'Pub',
    publishedAt: '2026-12-09T10:00:00Z',
    readingTimeMinutes: 2,
    corroboratingSourcesCount: 1,
    evidenceStatus: 'Primary Source Confirmed',
    shortSummary: 'Summary',
    whyItMatters: 'Why',
    whatHappened: 'What',
    technicalExplanation: 'Tech',
    howItWorks: 'How',
    industryImpact: 'Impact',
    whatToLearn: 'Learn',
    practicalApplications: [],
    limitations: [],
    relatedIds: [],
    entities: { companies: [], technologies: [], models: [], researchTopics: [] },
    claims: [],
    sources: [],
    originalUrl,
    explanationsByLevel: {
      simple: { summary: '', whatHappened: '', technicalExplanation: '', howItWorks: '', whatToLearn: '' },
      technical: { summary: '', whatHappened: '', technicalExplanation: '', howItWorks: '', whatToLearn: '' },
      advanced: { summary: '', whatHappened: '', technicalExplanation: '', howItWorks: '', whatToLearn: '' },
    },
  });

  const pool = [
    mk('yt', 'youtube', 'https://youtube.com/watch?v=1'),
    mk('gh', 'github', 'https://github.com/org/repo'),
    mk('soc', 'social_discussion', 'https://news.ycombinator.com/item?id=1'),
    mk('res', 'research_news', 'https://arxiv.org/abs/1'),
  ];

  assert.deepEqual(filterStories(pool, { sourceChannel: 'YouTube' }).map((s) => s.id), ['yt']);
  assert.deepEqual(filterStories(pool, { sourceChannel: 'GitHub' }).map((s) => s.id), ['gh']);
  assert.deepEqual(filterStories(pool, { sourceChannel: 'Social' }).map((s) => s.id), ['soc']);
  assert.deepEqual(filterStories(pool, { sourceChannel: 'Research & News' }).map((s) => s.id), ['res']);
});



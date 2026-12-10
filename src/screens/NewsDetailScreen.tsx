import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Repeat2,
  Share,
  Sparkles,
} from 'lucide-react';
import { PublisherAvatar, StickyXHeader, toHandle, toHashtag, VerifiedBadge } from '../components/XPrimitives';
import { IMAGE_ASSETS } from '../data/curatedKnowledge';
import { useTechPulse } from '../context/TechPulseContext';
import { formatRelativeTime, sanitizeExternalUrl } from '../utils/intelligence';

type LevelKey = 'simple' | 'technical' | 'advanced';

export const NewsDetailScreen: React.FC = () => {
  const {
    user,
    stories,
    selectedStoryId,
    preferences,
    navigateTo,
    isItemSaved,
    toggleSaveItem,
  } = useTechPulse();

  const story = useMemo(
    () => stories.find((s) => s.id === selectedStoryId) || stories[0],
    [stories, selectedStoryId]
  );

  const defaultLevel: LevelKey =
    preferences.explanationStyle === 'Simple explanations'
      ? 'simple'
      : preferences.explanationStyle === 'Deep technical explanations'
        ? 'advanced'
        : 'technical';

  const [level, setLevel] = useState<LevelKey>(defaultLevel);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const [aiBreakdown, setAiBreakdown] = useState<Record<string, string> | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [qaAnswer, setQaAnswer] = useState<string | null>(null);
  const [qaLoading, setQaLoading] = useState(false);

  if (!story) return null;

  const activeContent = story.explanationsByLevel[level];
  const safeOriginalUrl = sanitizeExternalUrl(story.originalUrl);
  const relatedStories = (
    stories.filter((s) => story.relatedIds.includes(s.id)).length > 0
      ? stories.filter((s) => story.relatedIds.includes(s.id))
      : stories.filter((s) => s.id !== story.id).slice(0, 2)
  );
  const saved = isItemSaved(story.id);
  const isConfirmed = story.evidenceStatus === 'Primary Source Confirmed';

  const handleCopySummary = async () => {
    const text = `${story.headline} (${story.publisher})\n\nSummary: ${aiBreakdown?.summary || activeContent.summary}\n\nWhy it matters: ${story.whyItMatters}\n\nSource: ${story.originalUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: story.headline, url: story.originalUrl });
      } else {
        await navigator.clipboard.writeText(`${story.headline} — ${story.originalUrl}`);
      }
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    }
  };

  const handleGenerateAiBreakdown = async (targetLevel: LevelKey) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const label =
        targetLevel === 'simple'
          ? 'Simple'
          : targetLevel === 'advanced'
            ? 'Advanced'
            : 'Technical';
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headline: story.headline,
          sourceName: story.publisher,
          summary: story.shortSummary,
          url: story.originalUrl,
          level: label,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to generate AI breakdown');
      }
      setAiBreakdown(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI service unavailable');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setQaLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headline: story.headline,
          sourceName: story.publisher,
          summary: story.shortSummary,
          url: story.originalUrl,
          level: level === 'simple' ? 'Simple' : level === 'advanced' ? 'Advanced' : 'Technical',
          question: question.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to answer question');
      setQaAnswer(data.answer);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Question request failed');
    } finally {
      setQaLoading(false);
    }
  };

  const threadNodes: {
    part: string;
    label: string;
    handle: string;
    body: React.ReactNode;
  }[] = [
    {
      part: '1/8',
      label: 'Executive Summary & What Happened',
      handle: '@techpulse_ai',
      body: (
        <div className="space-y-2.5 text-[15px] leading-[21px] text-tp-text">
          <p>{aiBreakdown?.summary || activeContent.summary}</p>
          <p className="text-tp-text-secondary">
            <strong className="text-tp-text">What happened: </strong>
            {aiBreakdown?.whatHappened || activeContent.whatHappened || story.whatHappened}
          </p>
        </div>
      ),
    },
    {
      part: '2/8',
      label: 'Why It Matters',
      handle: '@techpulse_ai',
      body: (
        <p className="text-[15px] leading-[21px] text-tp-text">
          {aiBreakdown?.whyItMatters || story.whyItMatters}
        </p>
      ),
    },
    {
      part: '3/8',
      label: 'Technical Explanation',
      handle: '@techpulse_arch',
      body: (
        <p className="text-[15px] leading-[21px] text-tp-text">
          {aiBreakdown?.technicalExplanation ||
            activeContent.technicalExplanation ||
            story.technicalExplanation}
        </p>
      ),
    },
    {
      part: '4/8',
      label: 'How It Works',
      handle: '@techpulse_arch',
      body: (
        <p className="text-[15px] leading-[21px] text-tp-text whitespace-pre-line">
          {aiBreakdown?.howItWorks || activeContent.howItWorks || story.howItWorks}
        </p>
      ),
    },
    {
      part: '5/8',
      label: 'Industry Impact',
      handle: '@techpulse_radar',
      body: (
        <p className="text-[15px] leading-[21px] text-tp-text">{story.industryImpact}</p>
      ),
    },
    {
      part: '6/8',
      label: 'What Developers & Freshers Should Learn',
      handle: '@techpulse_learn',
      body: (
        <p className="text-[15px] leading-[21px] text-tp-text">
          {aiBreakdown?.whatToLearn || activeContent.whatToLearn || story.whatToLearn}
        </p>
      ),
    },
    {
      part: '7/8',
      label: 'Practical Applications & Limitations',
      handle: '@techpulse_notes',
      body: (
        <div className="space-y-3 text-[14px] leading-[20px]">
          {story.practicalApplications.length > 0 && (
            <div className="space-y-1">
              <p className="font-bold text-tp-text">Applications</p>
              <ul className="list-disc pl-5 space-y-1 text-tp-text-secondary">
                {story.practicalApplications.map((appItem) => (
                  <li key={appItem}>{appItem}</li>
                ))}
              </ul>
            </div>
          )}
          {story.limitations.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-tp-border/60">
              <p className="font-bold text-tp-text">Limitations &amp; open questions</p>
              <ul className="list-disc pl-5 space-y-1 text-tp-text-secondary">
                {story.limitations.map((lim) => (
                  <li key={lim}>{lim}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ),
    },
    {
      part: '8/8',
      label: `Sources & Evidence (${story.sources.length})`,
      handle: '@techpulse_verify',
      body: (
        <div className="space-y-2.5">
          {story.sources.map((src, idx) => {
            const safeSrcUrl = sanitizeExternalUrl(src.url);
            return (
              <div
                key={idx}
                className="rounded-2xl border border-tp-border bg-tp-bg-secondary p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-tp-text truncate">{src.sourceName}</span>
                    <VerifiedBadge variant="gold" />
                    <span className="text-tp-text-secondary capitalize">· {src.sourceType}</span>
                  </div>
                  {safeSrcUrl && (
                    <a
                      href={safeSrcUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-tp-accent font-medium hover:underline shrink-0"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
                <p className="text-[14px] text-tp-text/90 leading-[19px]">{src.claimSummary}</p>
                {src.contradictionNote && (
                  <p className="text-[13px] text-tp-warning">Note: {src.contradictionNote}</p>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => navigateTo('verification', { storyId: story.id })}
            className="text-[14px] text-tp-accent hover:underline font-medium"
          >
            Inspect full Source Trust &amp; Claim verification →
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full">
      {/* Sticky X "Post" Header */}
      <StickyXHeader
        title="Post"
        subtitle={`${story.category} · ${story.readingTimeMinutes} min read`}
        onBack={() => navigateTo('home')}
        backLabel="Back to Home Feed"
        rightSlot={
          safeOriginalUrl ? (
            <a
              href={safeOriginalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[13px] font-bold hover:opacity-90"
            >
              <span>Original</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : null
        }
      />

      {/* Focal X Post */}
      <article className="px-4 pt-3.5 pb-2 border-b border-tp-border">
        {/* Author Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <PublisherAvatar name={story.publisher} />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="font-bold text-[15px] text-tp-text truncate">
                  {story.publisher}
                </span>
                <VerifiedBadge variant={isConfirmed ? 'gold' : 'blue'} />
              </div>
              <p className="text-[14px] text-tp-text-secondary truncate">
                {toHandle(story.publisher)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('verification', { storyId: story.id })}
            title={story.evidenceStatus}
            className={`inline-flex items-center gap-1 text-[12px] font-bold px-3 py-1 rounded-full border border-tp-border hover:bg-tp-hover whitespace-nowrap shrink-0 ${
              isConfirmed ? 'text-tp-success' : 'text-tp-accent'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isConfirmed ? 'Primary Confirmed' : story.evidenceStatus}</span>
          </button>
        </div>

        {/* Enlarged Focal Headline + Summary */}
        <div className="mt-3.5 space-y-2.5">
          <h1 className="font-display text-[20px] sm:text-[22px] font-extrabold text-tp-text leading-[27px]">
            {story.headline}
          </h1>
          <p className="text-[16px] text-tp-text/95 leading-[23px]">
            {story.shortSummary}{' '}
            <span className="text-tp-accent">{toHashtag(story.category)}</span>
          </p>
        </div>

        {/* Media Frame */}
        {story.thumbnailUrl && (
          <div className="mt-3.5 rounded-2xl overflow-hidden border border-tp-border bg-tp-bg-secondary aspect-[16/9]">
            <img
              src={story.thumbnailUrl}
              alt={story.headline}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* X Timestamp & Real Metrics Strip */}
        <div className="mt-3.5 pb-3 border-b border-tp-border flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-tp-text-secondary tabular-nums">
          <span>{formatRelativeTime(story.publishedAt)}</span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-tp-text">{story.readingTimeMinutes} min</strong> thread read
          </span>
          {story.corroboratingSourcesCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-tp-text">{story.corroboratingSourcesCount}</strong> verified sources
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{aiBreakdown ? 'Live Gemini Synthesis' : 'Verified Synthesis'}</span>
        </div>

        {/* X Focal Icon Bar */}
        <div className="py-1.5 border-b border-tp-border flex items-center justify-around text-tp-text-secondary">
          <button
            type="button"
            onClick={() => navigateTo('community', { storyId: story.id })}
            aria-label="Discuss story in community"
            className="p-2.5 rounded-full hover:bg-tp-accent/10 hover:text-tp-accent transition-colors inline-flex items-center gap-1.5 text-[13px]"
          >
            <MessageCircle className="w-5 h-5" aria-hidden="true" />
            <span>Discuss</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('verification', { storyId: story.id })}
            aria-label="Verify sources"
            className="p-2.5 rounded-full hover:bg-tp-success/10 hover:text-tp-success transition-colors inline-flex items-center gap-1.5 text-[13px]"
          >
            <Repeat2 className="w-5 h-5" aria-hidden="true" />
            <span>Evidence</span>
          </button>

          <button
            type="button"
            onClick={() =>
              void toggleSaveItem({
                itemType: story.cardType === 'ai_research' ? 'research' : 'article',
                itemId: story.id,
                title: story.headline,
                subtitle: story.shortSummary,
                category: story.category,
                collectionId: 'col-ai-eng',
                url: story.originalUrl,
              })
            }
            aria-label={saved ? 'Remove bookmark' : 'Bookmark post'}
            className={`p-2.5 rounded-full hover:bg-tp-accent/10 transition-colors inline-flex items-center gap-1.5 text-[13px] ${
              saved ? 'text-tp-accent' : 'hover:text-tp-accent'
            }`}
          >
            <Bookmark className={`w-5 h-5 ${saved ? 'fill-tp-accent' : ''}`} aria-hidden="true" />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            aria-label="Copy thread summary"
            className="p-2.5 rounded-full hover:bg-tp-accent/10 hover:text-tp-accent transition-colors inline-flex items-center gap-1.5 text-[13px]"
          >
            {copiedSummary ? (
              <Check className="w-5 h-5 text-tp-success" aria-hidden="true" />
            ) : (
              <Copy className="w-5 h-5" aria-hidden="true" />
            )}
            <span>{copiedSummary ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share post"
            className="p-2.5 rounded-full hover:bg-tp-accent/10 hover:text-tp-accent transition-colors"
          >
            {copiedShare ? (
              <Check className="w-5 h-5 text-tp-success" aria-hidden="true" />
            ) : (
              <Share className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Depth Level Controls + Live Gemini Refresh */}
        <div className="pt-3 pb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Explanation depth">
            {(
              [
                { id: 'simple', label: 'Simple' },
                { id: 'technical', label: 'Technical' },
                { id: 'advanced', label: 'Advanced' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setLevel(opt.id);
                  setAiBreakdown(null);
                }}
                aria-pressed={level === opt.id}
                className={`px-3.5 py-1 rounded-full text-[13px] font-bold transition-colors ${
                  level === opt.id
                    ? 'bg-tp-accent text-white'
                    : 'bg-tp-elevated text-tp-text-secondary hover:text-tp-text'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleGenerateAiBreakdown(level)}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-tp-border text-[13px] font-bold text-tp-accent hover:bg-tp-accent/10 transition-colors disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{aiLoading ? 'Synthesizing...' : 'Refresh with Gemini AI'}</span>
          </button>
        </div>
      </article>

      {aiError && (
        <div role="alert" className="px-4 py-3 border-b border-tp-border bg-tp-warning/10 text-[13px] text-tp-text">
          {aiError}
        </div>
      )}

      {/* X "Post your reply" Inline Gemini Q&A Composer */}
      <section className="px-4 py-3 border-b border-tp-border">
        <form onSubmit={handleAskQuestion} className="flex items-start gap-3">
          <img
            src={user?.photoURL || IMAGE_ASSETS.defaultAvatar}
            alt={preferences.displayName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border border-tp-border shrink-0 mt-0.5"
          />
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a clarifying question about this thread..."
              aria-label="Ask a clarifying question"
              className="flex-1 bg-transparent py-2 text-[15px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none"
            />
            <button
              type="submit"
              disabled={qaLoading || !question.trim()}
              className="px-4 py-1.5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold disabled:opacity-50 shrink-0"
            >
              {qaLoading ? 'Asking...' : 'Ask'}
            </button>
          </div>
        </form>

        {qaAnswer && (
          <div className="mt-3 pt-3 border-t border-tp-border/60 flex gap-3">
            <PublisherAvatar name="Tech+ AI" size="sm" isAi />
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-1 text-[14px]">
                <span className="font-bold text-tp-text">Tech+ AI</span>
                <VerifiedBadge variant="blue" />
                <span className="text-tp-text-secondary">@txp_ai · Reply</span>
              </div>
              <p className="text-[14px] text-tp-text leading-[20px] whitespace-pre-line">
                {qaAnswer}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* End-to-End Scrollable Connected Thread (1/8 to 8/8) */}
      <section aria-label="Scrollable intelligence thread" className="border-b border-tp-border">
        {threadNodes.map((node, index) => {
          const isLast = index === threadNodes.length - 1;
          return (
            <div
              key={node.part}
              className={`px-4 flex gap-3 hover:bg-tp-hover transition-colors ${
                index === 0 ? 'pt-3.5' : 'pt-1'
              } ${isLast ? 'pb-4' : 'pb-1'}`}
            >
              {/* Continuous 2px Thread Connector Spine */}
              <div className="flex flex-col items-center w-10 shrink-0">
                {index > 0 && <div className="w-[2px] h-2 bg-tp-thread-line" aria-hidden="true" />}
                <PublisherAvatar name="Tech+" size="md" isAi />
                {!isLast && (
                  <div className="w-[2px] flex-1 bg-tp-thread-line mt-1 min-h-[20px]" aria-hidden="true" />
                )}
              </div>

              <div className="flex-1 min-w-0 pb-4">
                <div className="flex items-center justify-between gap-2 text-[14px] leading-5">
                  <div className="flex items-center gap-1 min-w-0 flex-wrap">
                    <span className="font-bold text-tp-text">{node.label}</span>
                    <VerifiedBadge variant="blue" />
                    <span className="text-tp-text-secondary">{node.handle}</span>
                  </div>
                  <span className="text-[12px] font-mono text-tp-accent shrink-0">
                    {node.part}
                  </span>
                </div>
                <div className="mt-1.5">{node.body}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Connected Related Developments Thread (End-to-End Scroll Continuation) */}
      <section aria-label="Related developments thread" className="border-b border-tp-border">
        <div className="px-4 py-3 border-b border-tp-border flex items-center justify-between">
          <h2 className="font-display font-extrabold text-[17px] text-tp-text">
            Related developments
          </h2>
          <button
            type="button"
            onClick={() => navigateTo('explore', { topic: story.topicGroup })}
            className="text-[14px] text-tp-accent hover:underline"
          >
            Explore {story.topicGroup}
          </button>
        </div>

        {relatedStories.map((rel, idx) => {
          const isLast = idx === relatedStories.length - 1;
          return (
            <div
              key={rel.id}
              onClick={() => navigateTo('detail', { storyId: rel.id })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigateTo('detail', { storyId: rel.id });
                }
              }}
              className="px-4 py-3 flex gap-3 hover:bg-tp-hover cursor-pointer transition-colors"
            >
              <div className="flex flex-col items-center w-10 shrink-0">
                <PublisherAvatar name={rel.publisher} />
                {!isLast && (
                  <div className="w-[2px] flex-1 bg-tp-thread-line mt-1 min-h-[16px]" aria-hidden="true" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-1 text-[14px] flex-wrap">
                  <span className="font-bold text-tp-text">{rel.publisher}</span>
                  <VerifiedBadge variant="blue" />
                  <span className="text-tp-text-secondary">
                    {toHandle(rel.publisher)} · {formatRelativeTime(rel.publishedAt)}
                  </span>
                </div>
                <p className="text-[15px] font-bold text-tp-text leading-5">{rel.headline}</p>
                <p className="text-[14px] text-tp-text-secondary leading-[19px] line-clamp-2">
                  {rel.shortSummary}
                </p>
                <span className="inline-block text-[13px] text-tp-accent">
                  Open connected thread →
                </span>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};

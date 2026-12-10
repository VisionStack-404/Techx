import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Play,
  SkipForward,
} from 'lucide-react';
import { PublisherAvatar, StickyXHeader, toHandle, VerifiedBadge } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import { calculateReadingTimeMinutes, sanitizeExternalUrl } from '../utils/intelligence';

export const DailyBriefingScreen: React.FC = () => {
  const {
    stories,
    briefingArchives,
    preferences,
    isItemSaved,
    toggleSaveItem,
    recordReadCompletion,
    navigateTo,
  } = useTechPulse();

  const [selectedArchiveId, setSelectedArchiveId] = useState(briefingArchives[0].id);
  const [mode, setMode] = useState<'overview' | 'reading' | 'completed'>('overview');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedStoryIds, setCompletedStoryIds] = useState<string[]>([]);

  const archive = useMemo(
    () => briefingArchives.find((b) => b.id === selectedArchiveId) || briefingArchives[0],
    [briefingArchives, selectedArchiveId]
  );

  const briefingStories = useMemo(() => {
    return archive.storyIds
      .map((id) => stories.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [archive.storyIds, stories]);

  const storyDurations = useMemo(
    () =>
      briefingStories.map((st) =>
        calculateReadingTimeMinutes(
          [st.headline, st.shortSummary, st.whyItMatters, st.whatHappened],
          preferences.readingSpeedWpm
        )
      ),
    [briefingStories, preferences.readingSpeedWpm]
  );

  const totalEstimatedMinutes = storyDurations.reduce((sum, m) => sum + m, 0);
  const remainingMinutes = storyDurations
    .slice(currentIndex)
    .reduce((sum, m) => sum + m, 0);

  const currentStory = briefingStories[currentIndex];

  const handleStart = () => {
    setCurrentIndex(0);
    setCompletedStoryIds([]);
    setMode('reading');
  };

  const advanceBriefing = async (markLearned: boolean) => {
    if (!currentStory) return;
    if (markLearned) {
      setCompletedStoryIds((prev) =>
        prev.includes(currentStory.id) ? prev : [...prev, currentStory.id]
      );
    }

    if (currentIndex < briefingStories.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      await recordReadCompletion({
        itemType: 'briefing',
        itemId: archive.id,
        title: archive.title,
        category: 'Daily Tech+',
        durationMinutes: totalEstimatedMinutes,
      });
      setMode('completed');
    }
  };

  if (mode === 'reading' && currentStory) {
    const safeUrl = sanitizeExternalUrl(currentStory.originalUrl);
    const saved = isItemSaved(currentStory.id);
    return (
      <div className="w-full">
        <StickyXHeader
          title="Focused Briefing"
          subtitle={`Post ${currentIndex + 1} of ${briefingStories.length} · ~${remainingMinutes} min remaining`}
          onBack={() => setMode('overview')}
          backLabel="Return to full briefing thread"
        >
          <div className="h-1 bg-tp-elevated w-full">
            <div
              className="h-full bg-tp-accent transition-all duration-200"
              style={{ width: `${((currentIndex + 1) / briefingStories.length) * 100}%` }}
            />
          </div>
        </StickyXHeader>

        <article className="px-4 py-5 border-b border-tp-border space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <PublisherAvatar name={currentStory.publisher} />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="font-bold text-[15px] text-tp-text truncate">
                    {currentStory.publisher}
                  </span>
                  <VerifiedBadge variant="gold" />
                </div>
                <p className="text-[13px] text-tp-text-secondary">
                  {toHandle(currentStory.publisher)} · {currentStory.category}
                </p>
              </div>
            </div>
            <span className="text-[12px] font-mono text-tp-accent">
              {currentIndex + 1}/{briefingStories.length}
            </span>
          </div>

          <h2 className="font-display text-xl font-extrabold text-tp-text leading-snug">
            {currentStory.headline}
          </h2>

          <p className="text-[15px] text-tp-text leading-[22px]">{currentStory.shortSummary}</p>

          <div className="rounded-2xl border border-tp-border bg-tp-bg-secondary p-4 space-y-1">
            <p className="text-[13px] font-bold text-tp-accent">Why it matters</p>
            <p className="text-[14px] text-tp-text/90 leading-[20px]">{currentStory.whyItMatters}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <span className="text-tp-text-secondary font-medium">Sources:</span>
            {currentStory.sources.map((src, i) => {
              const url = sanitizeExternalUrl(src.url);
              return url ? (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-tp-accent hover:underline"
                >
                  <span>{src.sourceName}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              ) : null;
            })}
          </div>

          <div className="pt-4 border-t border-tp-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void toggleSaveItem({
                    itemType: 'article',
                    itemId: currentStory.id,
                    title: currentStory.headline,
                    subtitle: currentStory.shortSummary,
                    category: currentStory.category,
                    collectionId: 'col-ai-eng',
                    url: safeUrl || undefined,
                  })
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-tp-border text-[13px] font-bold ${
                  saved ? 'text-tp-accent border-tp-accent' : 'text-tp-text hover:bg-tp-hover-strong'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-tp-accent' : ''}`} aria-hidden="true" />
                <span>{saved ? 'Saved' : 'Save'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('detail', { storyId: currentStory.id })}
                className="px-3.5 py-1.5 rounded-full border border-tp-border text-[13px] font-bold text-tp-text hover:bg-tp-hover-strong"
              >
                Full thread
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void advanceBriefing(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-bold text-tp-text-secondary hover:text-tp-text hover:bg-tp-hover-strong"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Skip</span>
              </button>
              <button
                type="button"
                onClick={() => void advanceBriefing(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold"
              >
                <span>
                  {currentIndex < briefingStories.length - 1 ? 'Next post' : 'Finish'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </article>
      </div>
    );
  }

  if (mode === 'completed') {
    const coveredTopics = Array.from(new Set(briefingStories.map((s) => s.category)));
    const learnedStories = briefingStories.filter((s) => completedStoryIds.includes(s.id));
    return (
      <div className="w-full">
        <StickyXHeader
          title="Briefing Completed"
          subtitle={`${archive.dateLabel} · ${learnedStories.length}/${briefingStories.length} reviewed`}
          onBack={() => setMode('overview')}
        />

        <div className="px-4 py-6 border-b border-tp-border space-y-5">
          <div className="flex items-center gap-3 text-tp-success">
            <CheckCircle2 className="w-7 h-7 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-extrabold text-tp-text">
                You’re caught up for today
              </h2>
              <p className="text-[13px] text-tp-text-secondary">
                Topics covered: {coveredTopics.join(' · ')}
              </p>
            </div>
          </div>

          <div className="divide-y divide-tp-border border-y border-tp-border">
            {(learnedStories.length > 0 ? learnedStories : briefingStories).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => navigateTo('detail', { storyId: st.id })}
                className="w-full text-left py-3 hover:bg-tp-hover flex items-center justify-between gap-3"
              >
                <span className="text-[15px] font-bold text-tp-text">{st.headline}</span>
                <span className="text-[13px] text-tp-accent shrink-0">Open</span>
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-tp-bg-secondary border border-tp-border p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[15px] font-bold text-tp-text">Next: Deep Dive Thread</p>
              <p className="text-[13px] text-tp-text-secondary">
                Explore How AI Agents Work in a structured 11-part thread.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMode('overview')}
                className="px-4 py-1.5 rounded-full border border-tp-border text-[13px] font-bold text-tp-text hover:bg-tp-hover-strong"
              >
                Thread view
              </button>
              <button
                type="button"
                onClick={() => navigateTo('deep_dive')}
                className="px-4 py-1.5 rounded-full bg-tp-accent text-white text-[13px] font-bold hover:bg-tp-accent-hover"
              >
                Open Deep Dive
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <StickyXHeader
        title="Daily Tech+"
        subtitle={`${archive.dateLabel} · ~${totalEstimatedMinutes} min thread`}
        rightSlot={
          <button
            type="button"
            onClick={handleStart}
            disabled={briefingStories.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[13px] font-bold disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Focused Reader</span>
          </button>
        }
      />

      {/* Briefing Lead Post */}
      <section className="px-4 py-4 border-b border-tp-border space-y-2">
        <div className="flex items-center gap-3">
          <PublisherAvatar name="Tech+" isAi />
          <div>
            <div className="flex items-center gap-1">
              <span className="font-bold text-[15px] text-tp-text">Daily Tech+ Briefing</span>
              <VerifiedBadge variant="gold" />
            </div>
            <p className="text-[13px] text-tp-text-secondary">
              @txp_daily · {archive.dateLabel}
            </p>
          </div>
        </div>

        <h2 className="font-display text-xl font-extrabold text-tp-text leading-snug">
          {archive.title}
        </h2>
        <p className="text-[14px] text-tp-text-secondary tabular-nums flex items-center gap-2">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {briefingStories.length} connected posts · ~{totalEstimatedMinutes} min at {preferences.readingSpeedWpm} wpm
          </span>
        </p>
      </section>

      {/* Scrollable End-to-End Connected Briefing Thread */}
      <section aria-label="Scrollable Daily Briefing Thread" className="border-b border-tp-border">
        {briefingStories.map((st, idx) => {
          const isLast = idx === briefingStories.length - 1;
          const saved = isItemSaved(st.id);
          const safeUrl = sanitizeExternalUrl(st.originalUrl);
          return (
            <div key={st.id} className="px-4 pt-3 pb-1 flex gap-3 hover:bg-tp-hover transition-colors">
              <div className="flex flex-col items-center w-10 shrink-0">
                {idx > 0 && <div className="w-[2px] h-1.5 bg-tp-thread-line" aria-hidden="true" />}
                <PublisherAvatar name={st.publisher} />
                {!isLast && (
                  <div className="w-[2px] flex-1 bg-tp-thread-line mt-1 min-h-[18px]" aria-hidden="true" />
                )}
              </div>

              <div className="flex-1 min-w-0 pb-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[14px]">
                  <div className="flex items-center gap-1 min-w-0 flex-wrap">
                    <span className="font-bold text-tp-text truncate">{st.publisher}</span>
                    <VerifiedBadge variant="blue" />
                    <span className="text-tp-text-secondary">
                      {toHandle(st.publisher)} · {storyDurations[idx]}m
                    </span>
                  </div>
                  <span className="text-[12px] font-mono text-tp-accent shrink-0">
                    {idx + 1}/{briefingStories.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo('detail', { storyId: st.id })}
                  className="text-left text-[15px] font-bold text-tp-text hover:text-tp-accent leading-5"
                >
                  {st.headline}
                </button>
                <p className="text-[14px] text-tp-text/90 leading-[20px]">{st.shortSummary}</p>
                <p className="text-[13px] text-tp-text-secondary">
                  <strong className="text-tp-text">Why it matters: </strong>
                  {st.whyItMatters}
                </p>

                <div className="pt-1 flex items-center gap-4 text-[13px] text-tp-text-secondary">
                  <button
                    type="button"
                    onClick={() => navigateTo('detail', { storyId: st.id })}
                    className="text-tp-accent hover:underline"
                  >
                    Open full thread
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void toggleSaveItem({
                        itemType: 'article',
                        itemId: st.id,
                        title: st.headline,
                        subtitle: st.shortSummary,
                        category: st.category,
                        collectionId: 'col-ai-eng',
                        url: safeUrl || undefined,
                      })
                    }
                    className={saved ? 'text-tp-accent font-bold' : 'hover:text-tp-text'}
                  >
                    {saved ? 'Saved' : 'Bookmark'}
                  </button>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-tp-text"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        <div className="px-4 py-3 border-t border-tp-border flex items-center justify-between">
          <span className="text-[13px] text-tp-text-secondary">
            Done scrolling? Log briefing completion to your profile.
          </span>
          <button
            type="button"
            onClick={async () => {
              await recordReadCompletion({
                itemType: 'briefing',
                itemId: archive.id,
                title: archive.title,
                category: 'Daily Tech+',
                durationMinutes: totalEstimatedMinutes,
              });
              setMode('completed');
            }}
            className="px-4 py-1.5 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[13px] font-bold hover:opacity-90"
          >
            Mark Complete
          </button>
        </div>
      </section>

      {/* Previous Briefings Switcher */}
      <section className="px-4 py-4 space-y-3">
        <div className="flex items-center gap-2 text-tp-text-secondary">
          <History className="w-4 h-4" aria-hidden="true" />
          <h3 className="font-display font-bold text-[15px] text-tp-text">Previous Briefings</h3>
        </div>
        <div className="divide-y divide-tp-border border border-tp-border rounded-2xl overflow-hidden">
          {briefingArchives.map((item) => {
            const active = item.id === archive.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedArchiveId(item.id);
                  setMode('overview');
                }}
                className={`w-full text-left px-4 py-3 hover:bg-tp-hover transition-colors flex items-center justify-between gap-3 ${
                  active ? 'bg-tp-accent/10' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-tp-text truncate">{item.title}</p>
                  <p className="text-[13px] text-tp-text-secondary">{item.dateLabel}</p>
                </div>
                <span className={`text-[12px] font-bold shrink-0 ${active ? 'text-tp-accent' : 'text-tp-text-secondary'}`}>
                  {active ? 'Selected' : item.completed ? 'Completed' : 'Open'}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

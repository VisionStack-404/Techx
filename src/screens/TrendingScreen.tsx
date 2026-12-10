import React, { useMemo, useState } from 'react';
import { ExternalLink, Flame, TrendingUp } from 'lucide-react';
import { StickyXHeader } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import { sanitizeExternalUrl } from '../utils/intelligence';

const SECTIONS = [
  'All',
  'Trending AI models',
  'Popular developer tools',
  'Fast-growing GitHub repositories',
  'Research developments',
  'Technology announcements',
  'Emerging industry discussions',
] as const;

export const TrendingScreen: React.FC = () => {
  const { trending, stories, navigateTo } = useTechPulse();
  const [sectionFilter, setSectionFilter] = useState<(typeof SECTIONS)[number]>('All');

  const liveTrendingStories = useMemo(
    () => stories.filter((s) => s.dataOrigin === 'live_source' && s.isTrending),
    [stories]
  );

  const visibleItems = useMemo(() => {
    if (sectionFilter === 'All') return trending;
    return trending.filter((t) => t.section === sectionFilter);
  }, [trending, sectionFilter]);

  return (
    <div className="w-full">
      <StickyXHeader
        title="Trends"
        subtitle="Separating momentum & popularity from editorial importance"
        onBack={() => navigateTo('explore')}
      >
        <div className="flex items-center overflow-x-auto no-scrollbar border-t border-tp-border/40">
          {SECTIONS.map((sec) => {
            const active = sectionFilter === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className="relative px-4 h-[44px] flex items-center justify-center hover:bg-tp-hover whitespace-nowrap shrink-0"
              >
                <span
                  className={`text-[13px] ${
                    active ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
                  }`}
                >
                  {sec}
                </span>
                {active && (
                  <span className="absolute bottom-0 inset-x-3 h-1 rounded-full bg-tp-accent" />
                )}
              </button>
            );
          })}
        </div>
      </StickyXHeader>

      {/* Live Ecosystem Signals */}
      {liveTrendingStories.length > 0 && sectionFilter === 'All' && (
        <section className="border-b border-tp-border">
          <div className="px-4 py-3 flex items-center gap-2 border-b border-tp-border/60">
            <Flame className="w-4 h-4 text-tp-warning" aria-hidden="true" />
            <h2 className="font-display font-extrabold text-[16px] text-tp-text">
              Live Ecosystem Signals ({liveTrendingStories.length})
            </h2>
          </div>
          <div className="divide-y divide-tp-border">
            {liveTrendingStories.slice(0, 4).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => navigateTo('detail', { storyId: st.id })}
                className="w-full text-left px-4 py-3 hover:bg-tp-hover transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[13px] text-tp-text-secondary">
                    {st.publisher} · {st.category}
                  </p>
                  <p className="text-[15px] font-bold text-tp-text truncate">{st.headline}</p>
                </div>
                <span className="text-[13px] text-tp-accent font-bold shrink-0">Inspect</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Numbered X Trend List */}
      <div className="divide-y divide-tp-border">
        {visibleItems.map((item, idx) => {
          const safeUrl = sanitizeExternalUrl(item.officialUrl);
          return (
            <article key={item.id} className="px-4 py-3.5 hover:bg-tp-hover transition-colors space-y-2">
              <div className="flex items-center justify-between gap-2 text-[13px] text-tp-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-tp-accent" aria-hidden="true" />
                  <span>
                    {idx + 1} · {item.section} · {item.category}
                  </span>
                </span>
                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-tp-accent font-bold hover:underline"
                  >
                    <span>{item.sourceName}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>

              <h2 className="font-display font-extrabold text-[16px] text-tp-text">
                {item.name}
              </h2>

              <p className="text-[14px] text-tp-text/90 leading-[20px]">{item.whyTrending}</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[13px]">
                <div>
                  <span className="font-bold text-tp-text">Popularity: </span>
                  <span className="text-tp-text-secondary">{item.popularitySignal}</span>
                </div>
                <div>
                  <span className="font-bold text-tp-text">Growth: </span>
                  <span className="text-tp-text-secondary">{item.growthSignal}</span>
                </div>
                <div>
                  <span className="font-bold text-tp-text">Importance: </span>
                  <span className="text-tp-text-secondary">{item.editorialImportance}</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { ArrowRight, History, Search } from 'lucide-react';
import { StoryCard } from '../components/StoryCard';
import { useTechPulse } from '../context/TechPulseContext';
import { TECH_CATEGORIES } from '../types/techpulse';
import { filterStories } from '../utils/intelligence';

const SUGGESTED_SEARCHES = [
  'Latest AI models',
  'AI agent frameworks',
  'KV cache compression',
  'Cybersecurity pinning',
  'DuckDB',
  'Indian AI',
  'Engineering hiring',
];

export const SearchScreen: React.FC = () => {
  const {
    stories,
    tools,
    modules,
    recentSearches,
    addRecentSearch,
    isItemSaved,
    toggleSaveItem,
    navigateTo,
  } = useTechPulse();

  const [queryText, setQueryText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [evidenceFilter, setEvidenceFilter] = useState('All');
  const [contentTypeFilter, setContentTypeFilter] = useState<'all' | 'stories' | 'tools' | 'modules'>('all');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (queryText.trim()) addRecentSearch(queryText.trim());
  };

  const matchedStories = useMemo(() => {
    if (contentTypeFilter !== 'all' && contentTypeFilter !== 'stories') return [];
    return filterStories(stories, {
      query: queryText,
      category: categoryFilter,
      evidenceStatus: evidenceFilter,
    });
  }, [stories, queryText, categoryFilter, evidenceFilter, contentTypeFilter]);

  const matchedTools = useMemo(() => {
    if (contentTypeFilter !== 'all' && contentTypeFilter !== 'tools') return [];
    const q = queryText.trim().toLowerCase();
    return tools.filter((t) => {
      if (!q) return true;
      return `${t.name} ${t.tagline} ${t.description} ${t.category}`.toLowerCase().includes(q);
    });
  }, [tools, queryText, contentTypeFilter]);

  const matchedModules = useMemo(() => {
    if (contentTypeFilter !== 'all' && contentTypeFilter !== 'modules') return [];
    const q = queryText.trim().toLowerCase();
    return modules.filter((m) => {
      if (!q) return true;
      return `${m.title} ${m.subtitle} ${m.category} ${m.introduction}`.toLowerCase().includes(q);
    });
  }, [modules, queryText, contentTypeFilter]);

  const totalResults = matchedStories.length + matchedTools.length + matchedModules.length;

  return (
    <div className="w-full">
      {/* X Sticky Search Bar + Filter Tabs */}
      <header className="sticky top-0 z-20 bg-tp-bg/85 backdrop-blur-md border-b border-tp-border">
        <form onSubmit={handleSubmit} className="px-4 py-2">
          <div className="flex items-center gap-3 h-[42px] px-4 rounded-full bg-tp-elevated border border-transparent focus-within:bg-tp-bg focus-within:border-tp-accent transition-colors">
            <Search className="w-4 h-4 text-tp-text-secondary shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search models, tools, research, or companies"
              aria-label="Search Tech+ knowledge base"
              className="w-full bg-transparent text-[15px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none"
            />
          </div>
        </form>

        {/* X Underline Type Tabs */}
        <div className="grid grid-cols-4 h-[46px] border-t border-tp-border/40">
          {(
            [
              { id: 'all', label: 'Top' },
              { id: 'stories', label: 'Posts' },
              { id: 'tools', label: 'Tools' },
              { id: 'modules', label: 'Deep Dives' },
            ] as const
          ).map((tab) => {
            const active = contentTypeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setContentTypeFilter(tab.id)}
                className="relative flex items-center justify-center hover:bg-tp-hover whitespace-nowrap"
              >
                <span
                  className={`text-[14px] ${
                    active ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
                  }`}
                >
                  {tab.label}
                </span>
                {active && <span className="absolute bottom-0 w-12 h-1 rounded-full bg-tp-accent" />}
              </button>
            );
          })}
        </div>
      </header>

      {/* Compact Filters */}
      <div className="px-4 py-2.5 border-b border-tp-border grid grid-cols-1 sm:grid-cols-2 gap-2">
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-1.5 rounded-full bg-tp-elevated text-[13px] text-tp-text focus:outline-none"
        >
          <option value="All">All Categories</option>
          {TECH_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by evidence status"
          value={evidenceFilter}
          onChange={(e) => setEvidenceFilter(e.target.value)}
          className="px-3.5 py-1.5 rounded-full bg-tp-elevated text-[13px] text-tp-text focus:outline-none"
        >
          <option value="All">Any Evidence Status</option>
          <option value="Primary Source Confirmed">Primary Source Confirmed</option>
          <option value="Independently Corroborated">Independently Corroborated</option>
          <option value="Developing Story">Developing Story</option>
          <option value="Community Discussion">Community Discussion</option>
        </select>
      </div>

      {/* Recent & Suggested Queries */}
      {!queryText.trim() && (
        <div className="border-b border-tp-border divide-y divide-tp-border">
          <section className="px-4 py-3.5 space-y-2.5">
            <h2 className="text-[13px] font-bold text-tp-text-secondary flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              Recent searches
            </h2>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQueryText(item)}
                  className="px-3 py-1 rounded-full bg-tp-elevated hover:bg-tp-hover-strong text-[13px] text-tp-text"
                >
                  {item}
                </button>
              ))}
            </div>
          </section>

          <section className="px-4 py-3.5 space-y-2.5">
            <h2 className="text-[13px] font-bold text-tp-text-secondary">Try searching for</h2>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_SEARCHES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setQueryText(item);
                    addRecentSearch(item);
                  }}
                  className="px-3 py-1 rounded-full border border-tp-border hover:bg-tp-hover text-[13px] font-medium text-tp-accent"
                >
                  {item}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Results Count Strip */}
      <div className="px-4 py-2 border-b border-tp-border text-[13px] text-tp-text-secondary tabular-nums">
        {totalResults} matching {totalResults === 1 ? 'result' : 'results'}
      </div>

      {/* Matching Deep Dive Modules */}
      {matchedModules.length > 0 && (
        <section className="border-b border-tp-border divide-y divide-tp-border">
          {matchedModules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => navigateTo('deep_dive', { moduleId: mod.id })}
              className="w-full text-left px-4 py-3.5 hover:bg-tp-hover flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[13px] text-tp-accent font-bold">
                  Deep Dive · {mod.category} · {mod.estimatedMinutes} min
                </p>
                <p className="text-[15px] font-bold text-tp-text">{mod.title}</p>
                <p className="text-[13px] text-tp-text-secondary truncate">{mod.subtitle}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-tp-text-secondary shrink-0" aria-hidden="true" />
            </button>
          ))}
        </section>
      )}

      {/* Matching Tools */}
      {matchedTools.length > 0 && (
        <section className="border-b border-tp-border divide-y divide-tp-border">
          {matchedTools.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => navigateTo('tools')}
              className="w-full text-left px-4 py-3 hover:bg-tp-hover flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[13px] text-tp-accent font-bold">
                  Tool · {t.category} · {t.pricingStatus}
                </p>
                <p className="text-[15px] font-bold text-tp-text">{t.name}</p>
                <p className="text-[13px] text-tp-text-secondary line-clamp-1">{t.tagline}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-tp-text-secondary shrink-0" aria-hidden="true" />
            </button>
          ))}
        </section>
      )}

      {/* Matching Stories Timeline */}
      <div>
        {matchedStories.map((story) => (
          <StoryCard
            key={story.id}
            story={story}
            saved={isItemSaved(story.id)}
            onOpen={() => navigateTo('detail', { storyId: story.id })}
            onToggleSave={() =>
              void toggleSaveItem({
                itemType: 'article',
                itemId: story.id,
                title: story.headline,
                subtitle: story.shortSummary,
                category: story.category,
                collectionId: 'col-ai-eng',
                url: story.originalUrl,
              })
            }
          />
        ))}
      </div>

      {totalResults === 0 && (
        <div className="px-6 py-12 text-center space-y-2 border-b border-tp-border">
          <p className="font-display text-lg font-extrabold text-tp-text">No results found</p>
          <p className="text-[14px] text-tp-text-secondary">
            Try clearing filters or searching for AI, Cloud, Security, or DuckDB.
          </p>
        </div>
      )}
    </div>
  );
};

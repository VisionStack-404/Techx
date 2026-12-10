import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Cpu,
  Globe,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { PublisherAvatar, toHandle, VerifiedBadge } from '../components/XPrimitives';
import { IMAGE_ASSETS } from '../data/curatedKnowledge';
import { useTechPulse } from '../context/TechPulseContext';
import type { TechCategory } from '../types/techpulse';
import { formatRelativeTime } from '../utils/intelligence';

const EXPLORE_SECTIONS: {
  id: string;
  label: string;
  title: string;
  description: string;
  categories: TechCategory[];
  thumbnail: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'ai',
    label: 'AI',
    title: 'Trending in AI',
    description: 'New AI models, AI agents, generative AI releases, computer vision, and research breakthroughs.',
    categories: ['Artificial Intelligence', 'AI Agents', 'Generative AI', 'Machine Learning'],
    thumbnail: IMAGE_ASSETS.heroAi,
    icon: TrendingUp,
  },
  {
    id: 'dev',
    label: 'Developer',
    title: 'Developer Discoveries',
    description: 'New frameworks, programming tools, IDEs, libraries, APIs, and open-source projects.',
    categories: ['Software Development', 'Programming Languages', 'Open Source'],
    thumbnail: IMAGE_ASSETS.devTools,
    icon: Wrench,
  },
  {
    id: 'industry',
    label: 'Industry',
    title: 'Industry Intelligence',
    description: 'Company announcements, acquisitions, funding, product launches, and cloud infrastructure.',
    categories: ['Startups and Industry', 'Cloud Computing', 'DevOps', 'Data Engineering'],
    thumbnail: IMAGE_ASSETS.cloudInfra,
    icon: Globe,
  },
  {
    id: 'emerging',
    label: 'Emerging',
    title: 'Emerging Technology',
    description: 'Robotics, quantum computing, semiconductors, space technology, and physical AI.',
    categories: ['Semiconductors', 'Robotics and Physical AI', 'Quantum Computing', 'Research and Innovation'],
    thumbnail: IMAGE_ASSETS.roboticsHw,
    icon: Cpu,
  },
  {
    id: 'india',
    label: 'India Tech',
    title: 'Indian Technology Ecosystem',
    description: 'Indian startups, sovereign AI initiatives, engineering hubs, developer events, and public APIs.',
    categories: ['Indian Technology Ecosystem'],
    thumbnail: IMAGE_ASSETS.indiaTech,
    icon: Compass,
  },
  {
    id: 'career',
    label: 'Careers',
    title: 'Career & Learning',
    description: 'Emerging engineering skills, internships, certifications, hackathons, and interview rigor.',
    categories: ['Career and Internships'],
    thumbnail: IMAGE_ASSETS.devTools,
    icon: BookOpen,
  },
];

export const ExploreScreen: React.FC = () => {
  const { stories, tools, modules, navigateTo, openFollowersScreen } = useTechPulse();
  const [query, setQuery] = useState('');
  const [selectedSection, setSelectedSection] = useState<string>('all');

  const visibleSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXPLORE_SECTIONS.filter((sec) => {
      if (selectedSection !== 'all' && sec.id !== selectedSection) return false;
      if (!q) return true;
      const secMatch =
        sec.title.toLowerCase().includes(q) || sec.description.toLowerCase().includes(q);
      const storyMatch = stories.some(
        (s) =>
          sec.categories.includes(s.category) &&
          (s.headline.toLowerCase().includes(q) || s.shortSummary.toLowerCase().includes(q))
      );
      return secMatch || storyMatch;
    });
  }, [query, selectedSection, stories]);

  return (
    <div className="w-full">
      {/* X Explore Sticky Search + Underline Domain Tabs */}
      <header className="sticky top-0 z-20 bg-tp-bg/85 backdrop-blur-md border-b border-tp-border">
        <div className="px-4 py-2 flex items-center gap-3">
          <div className="flex-1 flex items-center gap-3 h-[40px] px-4 rounded-full bg-tp-elevated border border-transparent focus-within:bg-tp-bg focus-within:border-tp-accent transition-colors">
            <Search className="w-4 h-4 text-tp-text-secondary shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search discovery domains or developments"
              aria-label="Filter explore sections"
              className="w-full bg-transparent text-[14px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => navigateTo('trending')}
            aria-label="Open Trending Tech"
            className="w-9 h-9 rounded-full flex items-center justify-center text-tp-text hover:bg-tp-hover-strong shrink-0"
          >
            <TrendingUp className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Horizontal X Tabs */}
        <div className="flex items-center overflow-x-auto no-scrollbar border-t border-tp-border/40">
          <button
            type="button"
            onClick={() => setSelectedSection('all')}
            className="relative px-4 h-[46px] flex items-center justify-center hover:bg-tp-hover whitespace-nowrap shrink-0"
          >
            <span
              className={`text-[14px] ${
                selectedSection === 'all' ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
              }`}
            >
              For you
            </span>
            {selectedSection === 'all' && (
              <span className="absolute bottom-0 inset-x-3 h-1 rounded-full bg-tp-accent" />
            )}
          </button>
          {EXPLORE_SECTIONS.map((sec) => {
            const active = selectedSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSection(sec.id)}
                className="relative px-4 h-[46px] flex items-center justify-center hover:bg-tp-hover whitespace-nowrap shrink-0"
              >
                <span
                  className={`text-[14px] ${
                    active ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
                  }`}
                >
                  {sec.label}
                </span>
                {active && (
                  <span className="absolute bottom-0 inset-x-3 h-1 rounded-full bg-tp-accent" />
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* X Explore Hero Spotlight Banner */}
      <section
        onClick={() => navigateTo('deep_dive', { moduleId: modules[0].id })}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigateTo('deep_dive', { moduleId: modules[0].id });
          }
        }}
        className="relative aspect-[16/9] max-h-[260px] w-full overflow-hidden border-b border-tp-border cursor-pointer group"
      >
        <img
          src={IMAGE_ASSETS.heroAi}
          alt={modules[0].title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex flex-col justify-end p-5">
          <span className="text-[13px] font-bold text-[#1D9BF0]">
            Structured Learning · {modules[0].estimatedMinutes} min
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-tight mt-0.5">
            {modules[0].title}
          </h2>
          <p className="text-[14px] text-white/85 line-clamp-1 mt-1">{modules[0].subtitle}</p>
        </div>
      </section>

      {/* Quick X Explore Sub-Hub Links */}
      <div className="px-4 py-3 border-b border-tp-border flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => openFollowersScreen('discover')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tp-elevated hover:bg-tp-hover-strong text-[13px] font-bold text-tp-text whitespace-nowrap shrink-0"
        >
          <Users className="w-3.5 h-3.5 text-tp-accent" aria-hidden="true" />
          <span>People &amp; Followers</span>
        </button>
        <button
          type="button"
          onClick={() => navigateTo('trending')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tp-elevated hover:bg-tp-hover-strong text-[13px] font-bold text-tp-text whitespace-nowrap shrink-0"
        >
          <TrendingUp className="w-3.5 h-3.5 text-tp-accent" aria-hidden="true" />
          <span>Trending Tech</span>
        </button>
        <button
          type="button"
          onClick={() => navigateTo('tools')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tp-elevated hover:bg-tp-hover-strong text-[13px] font-bold text-tp-text whitespace-nowrap shrink-0"
        >
          <Wrench className="w-3.5 h-3.5 text-tp-accent-secondary" aria-hidden="true" />
          <span>New Tools ({tools.length})</span>
        </button>
        <button
          type="button"
          onClick={() => navigateTo('verification')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tp-elevated hover:bg-tp-hover-strong text-[13px] font-bold text-tp-text whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-tp-success" aria-hidden="true" />
          <span>Source Verification</span>
        </button>
      </div>

      {/* Scrollable Domain Threads */}
      <div className="divide-y divide-tp-border">
        {visibleSections.map((section) => {
          const Icon = section.icon;
          const matchingStories = stories.filter((s) =>
            section.categories.includes(s.category)
          );
          return (
            <section key={section.id} className="py-3">
              {/* Domain Header Row */}
              <div className="px-4 py-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-tp-accent/15 text-tp-accent flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-extrabold text-[17px] text-tp-text truncate">
                      {section.title}
                    </h2>
                    <p className="text-[13px] text-tp-text-secondary line-clamp-1">
                      {section.description}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('home', { topic: section.label })}
                  className="text-[13px] font-bold text-tp-accent hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                >
                  <span>Feed</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Connected Domain Posts */}
              {matchingStories.slice(0, 2).map((st, idx, arr) => {
                const isLast = idx === arr.length - 1;
                return (
                  <div
                    key={st.id}
                    onClick={() => navigateTo('detail', { storyId: st.id })}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigateTo('detail', { storyId: st.id });
                      }
                    }}
                    className="px-4 py-2.5 flex gap-3 hover:bg-tp-hover cursor-pointer transition-colors"
                  >
                    <div className="flex flex-col items-center w-10 shrink-0">
                      <PublisherAvatar name={st.publisher} size="sm" />
                      {!isLast && (
                        <div className="w-[2px] flex-1 bg-tp-thread-line mt-1 min-h-[12px]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 text-[14px] flex-wrap">
                        <span className="font-bold text-tp-text">{st.publisher}</span>
                        <VerifiedBadge variant="blue" />
                        <span className="text-tp-text-secondary">
                          {toHandle(st.publisher)} · {formatRelativeTime(st.publishedAt)}
                        </span>
                      </div>
                      <p className="text-[15px] font-bold text-tp-text leading-5 mt-0.5">
                        {st.headline}
                      </p>
                      <p className="text-[14px] text-tp-text-secondary line-clamp-2 mt-0.5">
                        {st.shortSummary}
                      </p>
                    </div>
                  </div>
                );
              })}

              {matchingStories.length === 0 && (
                <p className="px-4 py-2 text-[13px] text-tp-text-secondary">
                  Live stories in this domain appear automatically when ingested.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};

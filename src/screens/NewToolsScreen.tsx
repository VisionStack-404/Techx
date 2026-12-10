import React, { useMemo, useState } from 'react';
import { Bookmark, ExternalLink } from 'lucide-react';
import { PublisherAvatar, StickyXHeader, toHandle, VerifiedBadge } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import { sanitizeExternalUrl } from '../utils/intelligence';

const TOOL_FILTERS = [
  'All',
  'AI tools',
  'Developer tools',
  'Productivity',
  'Cloud',
  'Data engineering',
  'Security',
  'Open source',
] as const;

export const NewToolsScreen: React.FC = () => {
  const { tools, isItemSaved, toggleSaveItem, navigateTo } = useTechPulse();
  const [filter, setFilter] = useState<(typeof TOOL_FILTERS)[number]>('All');

  const filteredTools = useMemo(() => {
    if (filter === 'All') return tools;
    if (filter === 'Open source') {
      return tools.filter((t) => t.pricingStatus === 'Open Source' || Boolean(t.githubUrl));
    }
    return tools.filter((t) => t.category === filter);
  }, [tools, filter]);

  return (
    <div className="w-full">
      <StickyXHeader
        title="New Tools"
        subtitle="Verified developer & AI tools with documented pricing"
        onBack={() => navigateTo('explore')}
      >
        <div className="flex items-center overflow-x-auto no-scrollbar border-t border-tp-border/40">
          {TOOL_FILTERS.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className="relative px-4 h-[44px] flex items-center justify-center hover:bg-tp-hover whitespace-nowrap shrink-0"
              >
                <span
                  className={`text-[13px] ${
                    active ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
                  }`}
                >
                  {cat}
                </span>
                {active && (
                  <span className="absolute bottom-0 inset-x-3 h-1 rounded-full bg-tp-accent" />
                )}
              </button>
            );
          })}
        </div>
      </StickyXHeader>

      <div className="divide-y divide-tp-border">
        {filteredTools.map((tool) => {
          const saved = isItemSaved(tool.id);
          const safeOfficial = sanitizeExternalUrl(tool.officialUrl);
          const safeDocs = sanitizeExternalUrl(tool.docsUrl);
          const safeGithub = sanitizeExternalUrl(tool.githubUrl);
          const safePricing = sanitizeExternalUrl(tool.pricingSourceUrl);

          return (
            <article key={tool.id} className="px-4 py-3.5 flex gap-3 hover:bg-tp-hover transition-colors">
              <PublisherAvatar name={tool.name} />

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="font-bold text-[15px] text-tp-text">{tool.name}</span>
                      <VerifiedBadge variant="blue" />
                      <span className="text-[14px] text-tp-text-secondary">
                        {toHandle(tool.name)} · {tool.category}
                      </span>
                    </div>
                    <p className="text-[13px] text-tp-text-secondary">
                      {tool.tagline} · {tool.beginnerDifficulty}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void toggleSaveItem({
                        itemType: 'tool',
                        itemId: tool.id,
                        title: tool.name,
                        subtitle: tool.tagline,
                        category: tool.category,
                        collectionId: 'col-tools',
                        url: tool.officialUrl,
                      })
                    }
                    aria-label={saved ? `Remove ${tool.name} bookmark` : `Save ${tool.name}`}
                    className={`p-2 rounded-full hover:bg-tp-accent/10 transition-colors ${
                      saved ? 'text-tp-accent' : 'text-tp-text-secondary hover:text-tp-accent'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-tp-accent' : ''}`} aria-hidden="true" />
                  </button>
                </div>

                <p className="text-[15px] text-tp-text leading-[20px]">{tool.description}</p>

                <div className="rounded-2xl border border-tp-border bg-tp-bg-secondary p-3 space-y-1 text-[13px]">
                  <p>
                    <strong className="text-tp-text">Solves: </strong>
                    <span className="text-tp-text-secondary">{tool.problemSolved}</span>
                  </p>
                  <p>
                    <strong className="text-tp-text">Pricing ({tool.pricingStatus}): </strong>
                    <span className="text-tp-text-secondary">{tool.pricingNote}</span>
                  </p>
                  <p className="text-tp-text-secondary tabular-nums">
                    Verified {tool.pricingVerifiedAt}
                    {safePricing && (
                      <>
                        {' · '}
                        <a
                          href={safePricing}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-tp-accent hover:underline"
                        >
                          Pricing link
                        </a>
                      </>
                    )}
                  </p>
                </div>

                <ul className="list-disc pl-4 text-[13px] text-tp-text-secondary space-y-0.5">
                  {tool.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>

                <p className="text-[13px] text-tp-text-secondary">
                  <strong className="text-tp-text">Alternatives: </strong>
                  {tool.alternatives.join(', ')}
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-4 text-[13px] font-bold">
                  {safeOfficial && (
                    <a
                      href={safeOfficial}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-tp-accent hover:underline"
                    >
                      <span>Website</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                  {safeDocs && (
                    <a
                      href={safeDocs}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-tp-text hover:underline"
                    >
                      <span>Docs</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                  {safeGithub && (
                    <a
                      href={safeGithub}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-tp-text-secondary hover:text-tp-text hover:underline"
                    >
                      <span>GitHub</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Info, ShieldCheck } from 'lucide-react';
import { PublisherAvatar, StickyXHeader, VerifiedBadge } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import { formatRelativeTime, sanitizeExternalUrl } from '../utils/intelligence';

export const SourceVerificationScreen: React.FC = () => {
  const { stories, selectedStoryId, navigateTo, connectorHealth, lastIngestedAt } = useTechPulse();

  const activeStory = useMemo(
    () => stories.find((s) => s.id === selectedStoryId) || stories[0],
    [stories, selectedStoryId]
  );

  return (
    <div className="w-full">
      <StickyXHeader
        title="Source Trust & Notes"
        subtitle="Primary facts separated from AI synthesis"
        onBack={() => navigateTo('home')}
      />

      {/* Story Selector Bar */}
      <div className="px-4 py-3 border-b border-tp-border space-y-1.5">
        <label htmlFor="verify-story-select" className="block text-[13px] font-bold text-tp-text-secondary">
          Inspect story evidence thread
        </label>
        <select
          id="verify-story-select"
          value={activeStory?.id}
          onChange={(e) => navigateTo('verification', { storyId: e.target.value })}
          className="w-full px-3.5 py-2 rounded-full bg-tp-elevated text-[14px] text-tp-text focus:outline-none focus:ring-1 focus:ring-tp-accent"
        >
          {stories.map((st) => (
            <option key={st.id} value={st.id}>
              [{st.evidenceStatus}] {st.headline}
            </option>
          ))}
        </select>
      </div>

      {activeStory && (
        <section className="px-4 py-4 border-b border-tp-border space-y-4">
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <span className="inline-flex items-center gap-1.5 font-bold text-tp-success">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {activeStory.evidenceStatus}
            </span>
            <button
              type="button"
              onClick={() => navigateTo('detail', { storyId: activeStory.id })}
              className="text-tp-accent font-bold hover:underline"
            >
              Open post thread
            </button>
          </div>

          <h2 className="font-display text-lg font-extrabold text-tp-text leading-snug">
            {activeStory.headline}
          </h2>

          {/* X Community-Notes style Fact vs AI Interpretation Cards */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-tp-border bg-tp-bg-secondary p-4 space-y-2">
              <h3 className="text-[13px] font-bold text-tp-text flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-tp-success" aria-hidden="true" />
                Confirmed Source Claims
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-[14px] text-tp-text/90">
                {activeStory.claims.map((claim) => (
                  <li key={claim}>{claim}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-tp-border bg-tp-bg-secondary p-4 space-y-2">
              <h3 className="text-[13px] font-bold text-tp-text flex items-center gap-1.5">
                <Info className="w-4 h-4 text-tp-accent" aria-hidden="true" />
                AI Synthesis &amp; Caveats
              </h3>
              <p className="text-[14px] text-tp-text-secondary leading-[20px]">
                {activeStory.whyItMatters}
              </p>
              {activeStory.limitations.map((lim) => (
                <p key={lim} className="text-[13px] text-tp-warning flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{lim}</span>
                </p>
              ))}
            </div>
          </div>

          {/* Connected Source Nodes */}
          <div className="pt-2">
            <h3 className="text-[14px] font-bold text-tp-text mb-2">
              Corroborating Sources ({activeStory.sources.length})
            </h3>
            {activeStory.sources.map((src, idx) => {
              const safeUrl = sanitizeExternalUrl(src.url);
              const isLast = idx === activeStory.sources.length - 1;
              return (
                <div key={idx} className="flex gap-3 pt-1">
                  <div className="flex flex-col items-center w-9 shrink-0">
                    <PublisherAvatar name={src.sourceName} size="sm" />
                    {!isLast && <div className="w-[2px] flex-1 bg-tp-thread-line mt-1 min-h-[14px]" />}
                  </div>
                  <div className="flex-1 min-w-0 pb-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="font-bold text-tp-text">{src.sourceName}</span>
                        <VerifiedBadge variant="gold" />
                        <span className="text-tp-text-secondary capitalize">
                          · {src.sourceType} · {formatRelativeTime(src.publishedAt)}
                        </span>
                      </div>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-tp-accent font-bold hover:underline shrink-0"
                        >
                          <span>Verify</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <p className="text-[14px] text-tp-text/90">{src.claimSummary}</p>
                    {src.contradictionNote && (
                      <p className="text-[13px] text-tp-warning">Nuance: {src.contradictionNote}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Live Connector Table */}
      <section className="px-4 py-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-[15px] text-tp-text">
            Live Source Connectors
          </h2>
          {lastIngestedAt && (
            <span className="text-[12px] text-tp-text-secondary tabular-nums">
              Checked {formatRelativeTime(lastIngestedAt)}
            </span>
          )}
        </div>
        <div className="overflow-x-auto rounded-2xl border border-tp-border">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-tp-border bg-tp-bg-secondary text-tp-text-secondary">
                <th className="py-2.5 px-3 font-bold">Connector</th>
                <th className="py-2.5 px-3 font-bold">Method</th>
                <th className="py-2.5 px-3 font-bold">Status</th>
                <th className="py-2.5 px-3 text-right font-bold">Items</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tp-border">
              {connectorHealth.map((c) => (
                <tr key={c.sourceId}>
                  <td className="py-2.5 px-3 font-bold text-tp-text">{c.sourceName}</td>
                  <td className="py-2.5 px-3 text-tp-text-secondary">{c.method}</td>
                  <td className="py-2.5 px-3">
                    <span className={c.status === 'ok' ? 'text-tp-success font-bold' : 'text-tp-warning'}>
                      {c.status === 'ok' ? 'Reachable' : 'Fallback'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-tp-text">{c.fetchedCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

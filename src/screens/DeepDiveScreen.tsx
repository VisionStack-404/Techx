import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { PublisherAvatar, StickyXHeader, VerifiedBadge } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import { sanitizeExternalUrl } from '../utils/intelligence';

export const DeepDiveScreen: React.FC = () => {
  const {
    modules,
    selectedModuleId,
    navigateTo,
    isItemSaved,
    toggleSaveItem,
    completedModuleIds,
    recordReadCompletion,
    preferences,
  } = useTechPulse();

  const mod = useMemo(
    () => modules.find((m) => m.id === selectedModuleId) || modules[0],
    [modules, selectedModuleId]
  );

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    intro: true,
    beginner: true,
    technical: true,
    architecture: true,
    workflow: true,
    apps: true,
    tools: true,
    repos: true,
    limitations: true,
    future: true,
    quiz: true,
  });

  const [selectedNodeId, setSelectedNodeId] = useState(mod.architectureNodes[0]?.id || '');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const [customTopic, setCustomTopic] = useState('');
  const [customOutline, setCustomOutline] = useState<{
    topic: string;
    introduction: string;
    beginnerExplanation: string;
    technicalExplanation: string;
    workflowSteps: string[];
    realWorldApplications: string[];
    limitations: string[];
  } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const expandedCount = Object.values(expandedSections).filter(Boolean).length;
  const progressPct = Math.round((expandedCount / Object.keys(expandedSections).length) * 100);
  const isCompleted = completedModuleIds.includes(mod.id);
  const saved = isItemSaved(mod.id);
  const activeNode =
    mod.architectureNodes.find((n) => n.id === selectedNodeId) || mod.architectureNodes[0];

  const handleGenerateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTopic.trim()) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/ai/deep-dive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: customTopic.trim(),
          level: preferences.experienceLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate module');
      setCustomOutline({ topic: customTopic.trim(), ...data });
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate Deep Dive');
    } finally {
      setGenerating(false);
    }
  };

  const threadSections: {
    key: string;
    indexLabel: string;
    title: string;
    content: React.ReactNode;
  }[] = [
    { key: 'intro', indexLabel: '01/11', title: 'Introduction', content: <p>{mod.introduction}</p> },
    {
      key: 'beginner',
      indexLabel: '02/11',
      title: 'Beginner-Friendly Explanation',
      content: <p>{mod.beginnerExplanation}</p>,
    },
    {
      key: 'technical',
      indexLabel: '03/11',
      title: 'Technical Explanation & Code Pattern',
      content: (
        <div className="space-y-3">
          <p>{mod.technicalExplanation}</p>
          <div className="rounded-2xl border border-tp-border bg-tp-bg-secondary overflow-hidden">
            <div className="px-3.5 py-2 border-b border-tp-border text-[12px] font-mono text-tp-text-secondary flex justify-between">
              <span>{mod.codeExample.caption}</span>
              <span>{mod.codeExample.language}</span>
            </div>
            <pre className="p-3.5 text-[12px] font-mono text-tp-text overflow-x-auto leading-relaxed">
              <code>{mod.codeExample.code}</code>
            </pre>
          </div>
        </div>
      ),
    },
    {
      key: 'architecture',
      indexLabel: '04/11',
      title: 'Interactive Architecture Diagram',
      content: (
        <div className="space-y-3">
          <p className="text-[13px] text-tp-text-secondary">
            Tap any pipeline stage to inspect responsibilities:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {mod.architectureNodes.map((node) => {
              const active = activeNode?.id === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`px-3 py-1.5 rounded-full border text-[13px] font-bold transition-colors ${
                    active
                      ? 'bg-tp-accent border-tp-accent text-white'
                      : 'border-tp-border text-tp-text-secondary hover:text-tp-text hover:bg-tp-hover'
                  }`}
                >
                  {node.label}
                </button>
              );
            })}
          </div>
          {activeNode && (
            <div className="rounded-2xl border border-tp-border bg-tp-bg-secondary p-3.5 space-y-1">
              <p className="text-[13px] font-bold text-tp-accent">
                {activeNode.label} — {activeNode.role}
              </p>
              <p className="text-[14px] text-tp-text leading-[20px]">{activeNode.detail}</p>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'workflow',
      indexLabel: '05/11',
      title: 'Step-by-Step Workflow',
      content: (
        <ol className="space-y-2">
          {mod.workflowSteps.map((ws) => (
            <li key={ws.step} className="rounded-2xl border border-tp-border bg-tp-bg-secondary p-3">
              <p className="text-[12px] font-mono text-tp-accent">{ws.step}</p>
              <p className="text-[14px] font-bold text-tp-text mt-0.5">{ws.title}</p>
              <p className="text-[13px] text-tp-text-secondary mt-0.5">{ws.detail}</p>
            </li>
          ))}
        </ol>
      ),
    },
    {
      key: 'apps',
      indexLabel: '06/11',
      title: 'Real-World Applications',
      content: (
        <ul className="list-disc pl-5 space-y-1">
          {mod.realWorldApplications.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      ),
    },
    {
      key: 'tools',
      indexLabel: '07/11',
      title: 'Tools & Frameworks',
      content: (
        <ul className="divide-y divide-tp-border border border-tp-border rounded-2xl overflow-hidden">
          {mod.toolsAndFrameworks.map((tf) => {
            const url = sanitizeExternalUrl(tf.url);
            return (
              <li key={tf.name} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-bold text-tp-text">{tf.name}</p>
                  <p className="text-[13px] text-tp-text-secondary">{tf.role}</p>
                </div>
                {url && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[13px] font-bold text-tp-accent hover:underline shrink-0"
                  >
                    <span>Docs</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      ),
    },
    {
      key: 'repos',
      indexLabel: '08/11',
      title: 'GitHub Repositories',
      content: (
        <ul className="divide-y divide-tp-border border border-tp-border rounded-2xl overflow-hidden">
          {mod.githubRepos.map((repo) => {
            const url = sanitizeExternalUrl(repo.url);
            return (
              <li key={repo.name} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-mono font-bold text-tp-text">{repo.name}</p>
                  <p className="text-[13px] text-tp-text-secondary">{repo.description}</p>
                </div>
                {url && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[13px] font-bold text-tp-accent hover:underline shrink-0"
                  >
                    <span>GitHub</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      ),
    },
    {
      key: 'limitations',
      indexLabel: '09/11',
      title: 'Limitations & Challenges',
      content: (
        <ul className="list-disc pl-5 space-y-1">
          {mod.limitations.map((lim) => (
            <li key={lim}>{lim}</li>
          ))}
        </ul>
      ),
    },
    {
      key: 'future',
      indexLabel: '10/11',
      title: 'Future Developments',
      content: (
        <ul className="list-disc pl-5 space-y-1">
          {mod.futureDevelopments.map((fut) => (
            <li key={fut}>{fut}</li>
          ))}
        </ul>
      ),
    },
    {
      key: 'quiz',
      indexLabel: '11/11',
      title: 'Knowledge Check (Interactive X Polls)',
      content: (
        <div className="space-y-4">
          {mod.quiz.map((q) => {
            const picked = quizAnswers[q.id];
            const answered = picked !== undefined;
            const correct = picked === q.correctIndex;
            return (
              <div key={q.id} className="rounded-2xl border border-tp-border p-3.5 space-y-2.5">
                <p className="text-[14px] font-bold text-tp-text">{q.question}</p>
                <div className="space-y-1.5">
                  {q.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                      className={`w-full text-left px-3.5 py-2 rounded-xl border text-[13px] transition-colors ${
                        picked === idx
                          ? idx === q.correctIndex
                            ? 'bg-tp-success/15 border-tp-success text-tp-text font-bold'
                            : 'bg-tp-danger/15 border-tp-danger text-tp-text'
                          : 'border-tp-border text-tp-text-secondary hover:text-tp-text hover:bg-tp-hover'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {answered && (
                  <p className={`text-[13px] ${correct ? 'text-tp-success' : 'text-tp-warning'}`}>
                    {correct ? 'Correct: ' : 'Explanation: '}
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[12px] text-tp-text-secondary">
              Refs:{' '}
              {mod.references.map((r, idx) => {
                const u = sanitizeExternalUrl(r.url);
                return u ? (
                  <a
                    key={r.label}
                    href={u}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-tp-accent hover:underline mr-2"
                  >
                    {r.label}
                    {idx < mod.references.length - 1 ? ',' : ''}
                  </a>
                ) : null;
              })}
            </div>
            <button
              type="button"
              onClick={() =>
                void recordReadCompletion({
                  itemType: 'module',
                  itemId: mod.id,
                  title: mod.title,
                  category: mod.category,
                  durationMinutes: mod.estimatedMinutes,
                })
              }
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-bold transition-colors ${
                isCompleted
                  ? 'bg-tp-success/15 text-tp-success border border-tp-success/40'
                  : 'bg-tp-accent hover:bg-tp-accent-hover text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isCompleted ? 'Module Completed' : 'Complete Module'}</span>
            </button>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full">
      <StickyXHeader
        title="Deep Dive Learning"
        subtitle={`${mod.category} · ${mod.estimatedMinutes} min thread`}
        rightSlot={
          <button
            type="button"
            onClick={() =>
              void toggleSaveItem({
                itemType: 'module',
                itemId: mod.id,
                title: mod.title,
                subtitle: mod.subtitle,
                category: mod.category,
                collectionId: 'col-ai-eng',
              })
            }
            aria-label={saved ? 'Remove module bookmark' : 'Save module'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-tp-border text-[13px] font-bold ${
              saved ? 'text-tp-accent border-tp-accent' : 'text-tp-text hover:bg-tp-hover-strong'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-tp-accent' : ''}`} aria-hidden="true" />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        }
      >
        {/* Module Selector Tabs */}
        <div className="flex items-center overflow-x-auto no-scrollbar border-t border-tp-border/40">
          {modules.map((m) => {
            const active = m.id === mod.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  navigateTo('deep_dive', { moduleId: m.id });
                  setSelectedNodeId(m.architectureNodes[0]?.id || '');
                  setQuizAnswers({});
                }}
                className="relative px-4 h-[44px] flex items-center justify-center hover:bg-tp-hover whitespace-nowrap shrink-0"
              >
                <span
                  className={`text-[13px] ${
                    active ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
                  }`}
                >
                  {m.title}
                </span>
                {active && <span className="absolute bottom-0 inset-x-3 h-1 rounded-full bg-tp-accent" />}
              </button>
            );
          })}
        </div>
        <div className="h-0.5 bg-tp-elevated w-full">
          <div
            className="h-full bg-tp-accent transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </StickyXHeader>

      {/* Lead Thread Post */}
      <section className="px-4 py-4 border-b border-tp-border space-y-2">
        <div className="flex items-center justify-between text-[13px] text-tp-text-secondary tabular-nums">
          <span className="font-bold text-tp-accent">
            {mod.category} · {mod.difficulty}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {mod.estimatedMinutes} min · {progressPct}% open
          </span>
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-tp-text">
          {mod.title}
        </h2>
        <p className="text-[15px] text-tp-text-secondary">{mod.subtitle}</p>
      </section>

      {/* Scrollable End-to-End 11-Part X Thread */}
      <div className="border-b border-tp-border">
        {threadSections.map((sec, idx) => {
          const open = Boolean(expandedSections[sec.key]);
          const isLast = idx === threadSections.length - 1;
          return (
            <section
              key={sec.key}
              className="px-4 pt-3 pb-1 flex gap-3 hover:bg-tp-hover/50 transition-colors"
            >
              <div className="flex flex-col items-center w-10 shrink-0">
                {idx > 0 && <div className="w-[2px] h-1.5 bg-tp-thread-line" aria-hidden="true" />}
                <PublisherAvatar name="Tech+" size="md" isAi />
                {!isLast && (
                  <div className="w-[2px] flex-1 bg-tp-thread-line mt-1 min-h-[16px]" aria-hidden="true" />
                )}
              </div>

              <div className="flex-1 min-w-0 pb-4">
                <button
                  type="button"
                  onClick={() => toggleSection(sec.key)}
                  aria-expanded={open}
                  className="w-full flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                    <span className="font-bold text-[15px] text-tp-text">{sec.title}</span>
                    <VerifiedBadge variant="blue" />
                    <span className="text-[13px] font-mono text-tp-accent">{sec.indexLabel}</span>
                  </div>
                  {open ? (
                    <ChevronUp className="w-4 h-4 text-tp-text-secondary shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-tp-text-secondary shrink-0" aria-hidden="true" />
                  )}
                </button>
                {open && (
                  <div className="mt-2 text-[14px] text-tp-text/90 leading-[21px]">
                    {sec.content}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Gemini Custom Outline X Composer */}
      <section className="px-4 py-4 space-y-3 border-b border-tp-border">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-tp-accent" aria-hidden="true" />
          <h3 className="font-display font-bold text-[15px] text-tp-text">
            Generate a Custom Deep Dive Thread
          </h3>
        </div>
        <form onSubmit={handleGenerateCustom} className="flex items-center gap-2">
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="e.g., WebAssembly Component Model or Raft Consensus"
            aria-label="Enter technology topic for Deep Dive"
            className="flex-1 px-4 py-2 rounded-full bg-tp-elevated text-[14px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none focus:ring-1 focus:ring-tp-accent"
          />
          <button
            type="submit"
            disabled={generating || !customTopic.trim()}
            className="px-4 py-2 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold disabled:opacity-50 shrink-0"
          >
            {generating ? 'Generating...' : 'Generate'}
          </button>
        </form>

        {genError && (
          <p role="alert" className="text-[13px] text-tp-warning">
            {genError}
          </p>
        )}

        {customOutline && (
          <div className="rounded-2xl border border-tp-border bg-tp-bg-secondary p-4 space-y-2.5 text-[14px]">
            <h4 className="font-display font-bold text-tp-text">{customOutline.topic}</h4>
            <p className="text-tp-text/90">{customOutline.introduction}</p>
            <p className="text-tp-text-secondary">
              <strong className="text-tp-text">Simple: </strong>
              {customOutline.beginnerExplanation}
            </p>
            <p className="text-tp-text-secondary">
              <strong className="text-tp-text">Technical: </strong>
              {customOutline.technicalExplanation}
            </p>
            <ul className="list-disc pl-5 text-[13px] text-tp-text-secondary space-y-1">
              {customOutline.workflowSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
};

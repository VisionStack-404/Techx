import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ExternalLink, Flag, Heart, Shield } from 'lucide-react';
import { PublisherAvatar, StickyXHeader, toHandle, VerifiedBadge } from '../components/XPrimitives';
import { IMAGE_ASSETS } from '../data/curatedKnowledge';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useTechPulse } from '../context/TechPulseContext';
import type { DiscussionPost } from '../types/techpulse';
import { sanitizeFirestoreId } from '../utils/firebaseHelpers';
import { formatRelativeTime, sanitizeExternalUrl } from '../utils/intelligence';

export const CommunityScreen: React.FC = () => {
  const { user, authReady, authError, stories, selectedStoryId, preferences, signInWithGoogle, navigateTo } =
    useTechPulse();
  const [storyFilter, setStoryFilter] = useState(
    selectedStoryId || stories[0]?.id || 'story-mcp-agent-interop'
  );
  const [posts, setPosts] = useState<DiscussionPost[]>([
    {
      id: 'sample-disc-1',
      authorUid: 'community-demo',
      authorName: 'Ananya (Platform Eng)',
      storyId: 'story-mcp-agent-interop',
      kind: 'comment',
      content:
        'Using JSON-RPC over stdio locally made debugging our staging schema tools much easier than maintaining separate OpenAI/Claude adapters.',
      isReported: false,
      likesCount: 4,
      likedByMe: false,
      createdAt: '2026-12-09T15:15:00Z',
    },
    {
      id: 'sample-disc-2',
      authorUid: 'community-demo-2',
      authorName: 'Rohan (CS Grad)',
      storyId: 'story-mcp-agent-interop',
      kind: 'github_share',
      content:
        'Reference TypeScript SDK repository for testing local MCP servers cleanly.',
      githubUrl: 'https://github.com/modelcontextprotocol/typescript-sdk',
      isReported: false,
      likesCount: 2,
      likedByMe: false,
      createdAt: '2026-12-09T15:40:00Z',
    },
  ]);

  const [kind, setKind] = useState<DiscussionPost['kind']>('comment');
  const [content, setContent] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    async function loadDiscussions() {
      try {
        const q = query(
          collection(db, 'discussions'),
          where('isReported', '==', false),
          limit(30)
        );
        const snap = await getDocs(q);
        if (!active || snap.empty) return;
        const remote: DiscussionPost[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorUid: String(data.authorUid),
              authorName: String(data.authorName || 'Reader'),
              storyId: String(data.storyId),
              kind: data.kind,
              content: String(data.content),
              githubUrl: data.githubUrl ? String(data.githubUrl) : undefined,
              isReported: Boolean(data.isReported),
              likesCount: 0,
              createdAt: data.createdAt?.toDate
                ? data.createdAt.toDate().toISOString()
                : new Date().toISOString(),
            };
          })
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        setPosts((prev) => {
          const ids = new Set(remote.map((r) => r.id));
          return [...remote, ...prev.filter((p) => !ids.has(p.id))];
        });
      } catch (err) {
        setErrorMsg('Unable to load cloud discussions right now.');
        handleFirestoreError(err, OperationType.LIST, 'discussions');
      }
    }
    void loadDiscussions();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  const visiblePosts = useMemo(
    () => posts.filter((p) => !p.isReported && (storyFilter === 'all' || p.storyId === storyFilter)),
    [posts, storyFilter]
  );

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanContent = content.trim();
    if (cleanContent.length < 2 || cleanContent.length > 1200) {
      setErrorMsg('Please enter between 2 and 1200 characters.');
      return;
    }

    const safeRepo = githubUrl.trim() ? sanitizeExternalUrl(githubUrl) : null;
    if (kind === 'github_share' && !safeRepo) {
      setErrorMsg('Please enter a valid http/https GitHub or repository URL.');
      return;
    }

    setSubmitting(true);
    const id = `disc-${Date.now()}`;
    const rawStoryId =
      storyFilter === 'all' ? stories[0]?.id || 'story-mcp-agent-interop' : storyFilter;
    const safeStoryId = sanitizeFirestoreId(rawStoryId, 'story-mcp-agent-interop');
    const safeAuthorName =
      (preferences.displayName || user?.displayName || 'Reader').trim().slice(0, 60) || 'Reader';
    const newPost: DiscussionPost = {
      id,
      authorUid: user?.uid || 'guest-local',
      authorName: safeAuthorName,
      storyId: safeStoryId,
      kind,
      content: cleanContent,
      githubUrl: safeRepo ? safeRepo.slice(0, 300) : undefined,
      isReported: false,
      likesCount: 0,
      likedByMe: false,
      createdAt: new Date().toISOString(),
    };

    try {
      if (user) {
        const payload: Record<string, unknown> = {
          authorUid: user.uid,
          authorName: newPost.authorName,
          storyId: newPost.storyId,
          kind: newPost.kind,
          content: newPost.content,
          isReported: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (newPost.githubUrl) payload.githubUrl = newPost.githubUrl;
        await setDoc(doc(db, 'discussions', id), payload);
      }
      setPosts((prev) => [newPost, ...prev]);
      setContent('');
      setGithubUrl('');
    } catch (err) {
      setErrorMsg('Unable to submit post to cloud right now.');
      if (user) {
        handleFirestoreError(err, OperationType.CREATE, `discussions/${id}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByMe: !p.likedByMe,
              likesCount: p.likedByMe ? Math.max(0, p.likesCount - 1) : p.likesCount + 1,
            }
          : p
      )
    );
  };

  const handleReport = async (postId: string) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, isReported: true } : p)));
    if (user && !postId.startsWith('sample-')) {
      try {
        await updateDoc(doc(db, 'discussions', postId), {
          isReported: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `discussions/${postId}`);
      }
    }
  };

  return (
    <div className="w-full">
      <StickyXHeader
        title="Communities"
        subtitle="Evidence-focused engineering discussions"
        onBack={() => navigateTo('home')}
      />

      {/* Guidelines Banner */}
      <div className="px-4 py-2.5 border-b border-tp-border flex flex-wrap items-center justify-between gap-2 text-[13px] text-tp-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-tp-success shrink-0" aria-hidden="true" />
          Cite primary repos and keep notes engineering-focused.
        </span>
        {!user && (
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="text-tp-accent font-bold hover:underline"
          >
            Sign in to sync globally
          </button>
        )}
      </div>

      {authError && (
        <div
          role="alert"
          className="px-4 py-2.5 border-b border-tp-danger/30 bg-tp-danger/10 text-[13px] text-tp-danger"
        >
          {authError}
        </div>
      )}

      {/* Thread Topic Selector */}
      <div className="px-4 py-2.5 border-b border-tp-border flex items-center gap-2.5">
        <label htmlFor="disc-story-select" className="text-[13px] font-bold text-tp-text-secondary shrink-0">
          Thread:
        </label>
        <select
          id="disc-story-select"
          value={storyFilter}
          onChange={(e) => setStoryFilter(e.target.value)}
          className="flex-1 px-3 py-1.5 rounded-full bg-tp-elevated text-[13px] text-tp-text focus:outline-none"
        >
          <option value="all">All Discussions</option>
          {stories.slice(0, 8).map((st) => (
            <option key={st.id} value={st.id}>
              {st.headline}
            </option>
          ))}
        </select>
      </div>

      {/* Authentic X Post Composer */}
      <form onSubmit={handlePost} className="px-4 py-3.5 border-b border-tp-border flex gap-3">
        <img
          src={user?.photoURL || IMAGE_ASSETS.defaultAvatar}
          alt={preferences.displayName}
          referrerPolicy="no-referrer"
          className="w-10 h-10 rounded-full object-cover border border-tp-border shrink-0"
        />
        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'comment', label: 'Comment' },
                { id: 'question', label: 'Question' },
                { id: 'github_share', label: 'GitHub Repo' },
              ] as const
            ).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setKind(k.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-bold transition-colors ${
                  kind === k.id
                    ? 'bg-tp-accent text-white'
                    : 'bg-tp-elevated text-tp-text-secondary hover:text-tp-text'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          <textarea
            rows={2}
            maxLength={1200}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              kind === 'question'
                ? 'Ask a specific technical question...'
                : 'Post a concise engineering observation...'
            }
            aria-label="Discussion contribution"
            className="w-full bg-transparent text-[16px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none resize-none"
          />

          {kind === 'github_share' && (
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/org/repository"
              aria-label="GitHub repository URL"
              className="w-full px-3.5 py-2 rounded-full bg-tp-elevated text-[13px] text-tp-text focus:outline-none focus:ring-1 focus:ring-tp-accent"
            />
          )}

          {errorMsg && (
            <p role="alert" className="text-[13px] text-tp-danger">
              {errorMsg}
            </p>
          )}

          <div className="pt-2 border-t border-tp-border/60 flex items-center justify-between">
            <span className="text-[12px] text-tp-text-secondary tabular-nums">
              {content.length}/1200
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold disabled:opacity-50"
            >
              {submitting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </div>
      </form>

      {/* Posts Feed */}
      <div className="divide-y divide-tp-border">
        {visiblePosts.map((post) => {
          const safeGitHub = sanitizeExternalUrl(post.githubUrl);
          return (
            <article key={post.id} className="px-4 py-3.5 flex gap-3 hover:bg-tp-hover transition-colors">
              <PublisherAvatar name={post.authorName} />
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[14px]">
                  <div className="flex items-center gap-1 min-w-0 flex-wrap">
                    <span className="font-bold text-tp-text truncate">{post.authorName}</span>
                    <VerifiedBadge variant="blue" />
                    <span className="text-tp-text-secondary">
                      {toHandle(post.authorName)} · {formatRelativeTime(post.createdAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleReport(post.id)}
                    aria-label="Report post"
                    className="p-1.5 rounded-full text-tp-text-secondary hover:text-tp-danger hover:bg-tp-danger/10"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="text-[15px] text-tp-text leading-[20px]">{post.content}</p>

                {safeGitHub && (
                  <a
                    href={safeGitHub}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[13px] font-mono text-tp-accent hover:underline"
                  >
                    <span>{safeGitHub}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}

                <div className="pt-1 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(post.id)}
                    className={`group inline-flex items-center gap-1.5 text-[13px] tabular-nums transition-colors ${
                      post.likedByMe ? 'text-tp-danger' : 'text-tp-text-secondary hover:text-tp-danger'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${post.likedByMe ? 'fill-tp-danger' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{post.likesCount}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

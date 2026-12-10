import React, { useState } from 'react';
import { Link2 } from 'lucide-react';
import { IMAGE_ASSETS } from '../data/curatedKnowledge';
import { useTechPulse } from '../context/TechPulseContext';
import { TECH_CATEGORIES, type TechCategory } from '../types/techpulse';

interface PostComposerProps {
  onPublished?: () => void;
  placeholder?: string;
}

export const PostComposer: React.FC<PostComposerProps> = ({
  onPublished,
  placeholder = 'Share a tech update, repo, or insight with followers...',
}) => {
  const { user, preferences, profileMedia, navigateTo, publishSocialPost } = useTechPulse();

  const [postText, setPostText] = useState('');
  const [postCategory, setPostCategory] = useState<TechCategory>(
    preferences.interests[0] || 'Artificial Intelligence'
  );
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [postLink, setPostLink] = useState('');
  const [postError, setPostError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const currentAvatarUrl =
    profileMedia.avatarDataUrl || user?.photoURL || IMAGE_ASSETS.defaultAvatar;

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (posting) return;
        setPostError(null);
        setPosting(true);
        try {
          const res = await publishSocialPost(
            postText,
            postCategory,
            showLinkInput ? postLink : undefined
          );
          if (!res.ok) {
            setPostError(res.error || 'Unable to publish post.');
            return;
          }
          setPostText('');
          setPostLink('');
          setShowLinkInput(false);
          onPublished?.();
        } catch {
          setPostError('Unable to sync post to Firebase right now.');
        } finally {
          setPosting(false);
        }
      }}
      className="px-4 py-3 border-b border-tp-border flex gap-3"
    >
      <button
        type="button"
        onClick={() => navigateTo('profile')}
        aria-label="Open your profile"
        className="w-10 h-10 rounded-full shrink-0 overflow-hidden border border-tp-border bg-tp-elevated"
      >
        <img
          src={currentAvatarUrl}
          alt={preferences.displayName}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </button>

      <div className="flex-1 min-w-0">
        <textarea
          value={postText}
          onChange={(e) => {
            setPostText(e.target.value);
            if (postError) setPostError(null);
          }}
          rows={2}
          maxLength={500}
          placeholder={placeholder}
          aria-label="Compose a tech post"
          className="w-full bg-transparent text-[15px] sm:text-[17px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none resize-none leading-6"
        />

        {showLinkInput && (
          <input
            type="url"
            value={postLink}
            onChange={(e) => setPostLink(e.target.value)}
            placeholder="https://github.com/..."
            aria-label="Attach link URL"
            className="mt-1.5 w-full px-3 py-1.5 rounded-xl bg-tp-elevated border border-tp-border text-[13px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none focus:border-tp-accent"
          />
        )}

        {postError && (
          <p role="alert" className="mt-1 text-[13px] text-tp-danger">
            {postError}
          </p>
        )}

        <div className="mt-2 pt-2 border-t border-tp-border/60 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowLinkInput((v) => !v)}
              aria-label="Attach URL"
              aria-pressed={showLinkInput}
              className={`p-2 rounded-full transition-colors ${
                showLinkInput
                  ? 'bg-tp-accent/15 text-tp-accent'
                  : 'text-tp-accent hover:bg-tp-accent/10'
              }`}
            >
              <Link2 className="w-4 h-4" aria-hidden="true" />
            </button>

            <select
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value as TechCategory)}
              aria-label="Post topic category"
              className="max-w-[165px] px-2.5 py-1 rounded-full bg-tp-elevated text-[12px] font-bold text-tp-text-secondary focus:outline-none truncate"
            >
              {TECH_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {postText.length > 0 && (
              <span className="text-[12px] text-tp-text-secondary tabular-nums">
                {postText.length}/500
              </span>
            )}
            <button
              type="submit"
              disabled={posting || postText.trim().length === 0}
              className="px-4 py-1.5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold transition-colors disabled:opacity-45"
            >
              {posting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

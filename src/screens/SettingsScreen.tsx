import React, { useState } from 'react';
import { Download, LogIn, LogOut, Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { StickyXHeader } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import {
  EXPERIENCE_LEVELS,
  EXPLANATION_STYLES,
  type ExperienceLevel,
  type ExplanationStyle,
} from '../types/techpulse';

export const SettingsScreen: React.FC = () => {
  const {
    user,
    authError,
    signInWithGoogle,
    signOutUser,
    preferences,
    updatePreferences,
    savedItems,
    readingHistory,
    navigateTo,
    resetAllLocalData,
  } = useTechPulse();

  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      preferences,
      savedItems,
      readingHistory,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'techpulse-knowledge-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full">
      <StickyXHeader
        title="Settings"
        subtitle="Account sync, clarity defaults, display & privacy"
        onBack={() => navigateTo('profile')}
      />

      <div className="divide-y divide-tp-border">
        {/* Account */}
        <section className="px-4 py-4 space-y-3">
          <h2 className="font-display text-[17px] font-extrabold text-tp-text">Your Account</h2>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[15px] font-bold text-tp-text">
                {user ? user.displayName || user.email : 'Guest Session (Local Storage)'}
              </p>
              <p className="text-[13px] text-tp-text-secondary">
                {user
                  ? `Signed in via Google (${user.email})`
                  : 'Sign in with Google to sync bookmarks and history across devices.'}
              </p>
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-tp-border text-[13px] font-bold text-tp-text hover:bg-tp-hover-strong"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[13px] font-bold"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
          {authError && (
            <p
              role="alert"
              className="px-3.5 py-2 rounded-xl bg-tp-danger/10 border border-tp-danger/30 text-[13px] text-tp-danger"
            >
              {authError}
            </p>
          )}
        </section>

        {/* Personalization */}
        <section className="px-4 py-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[17px] font-extrabold text-tp-text">
              Content Preferences
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('interests')}
              className="text-[13px] font-bold text-tp-accent hover:underline"
            >
              Edit {preferences.interests.length} topics
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="set-exp-level" className="block text-[13px] font-bold text-tp-text-secondary">
                Experience Level
              </label>
              <select
                id="set-exp-level"
                value={preferences.experienceLevel}
                onChange={(e) =>
                  void updatePreferences({ experienceLevel: e.target.value as ExperienceLevel })
                }
                className="w-full px-3.5 py-2 rounded-full bg-tp-elevated text-[14px] text-tp-text focus:outline-none"
              >
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-exp-style" className="block text-[13px] font-bold text-tp-text-secondary">
                Explanation Clarity
              </label>
              <select
                id="set-exp-style"
                value={preferences.explanationStyle}
                onChange={(e) =>
                  void updatePreferences({ explanationStyle: e.target.value as ExplanationStyle })
                }
                className="w-full px-3.5 py-2 rounded-full bg-tp-elevated text-[14px] text-tp-text focus:outline-none"
              >
                {EXPLANATION_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-wpm" className="block text-[13px] font-bold text-tp-text-secondary tabular-nums">
              Briefing Pace Estimate: {preferences.readingSpeedWpm} words/min
            </label>
            <input
              id="set-wpm"
              type="range"
              min={120}
              max={320}
              step={20}
              value={preferences.readingSpeedWpm}
              onChange={(e) => void updatePreferences({ readingSpeedWpm: Number(e.target.value) })}
              className="w-full accent-tp-accent"
            />
          </div>
        </section>

        {/* Display Theme (Lights Out vs Light vs System) */}
        <section className="px-4 py-4 space-y-3">
          <h2 className="font-display text-[17px] font-extrabold text-tp-text">Display</h2>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'dark', label: 'Lights Out', icon: Moon },
                { id: 'light', label: 'Default Light', icon: Sun },
                { id: 'system', label: 'System', icon: Monitor },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = preferences.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void updatePreferences({ theme: opt.id })}
                  aria-pressed={active}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-full border text-[13px] font-bold transition-colors ${
                    active
                      ? 'border-tp-accent bg-tp-accent/15 text-tp-text'
                      : 'border-tp-border text-tp-text-secondary hover:text-tp-text hover:bg-tp-hover'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Notifications */}
        <section className="px-4 py-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[17px] font-extrabold text-tp-text">Notifications</h2>
            <button
              type="button"
              onClick={() => navigateTo('notifications')}
              className="text-[13px] font-bold text-tp-accent hover:underline"
            >
              Open Alerts
            </button>
          </div>
          <select
            aria-label="Daily briefing and alert schedule"
            value={preferences.notificationFrequency}
            onChange={(e) =>
              void updatePreferences({
                notificationFrequency: e.target.value as 'daily' | 'important_only' | 'paused',
              })
            }
            className="w-full sm:w-80 px-3.5 py-2 rounded-full bg-tp-elevated text-[14px] text-tp-text focus:outline-none"
          >
            <option value="daily">Daily briefing + important updates</option>
            <option value="important_only">Important AI &amp; security alerts only</option>
            <option value="paused">Paused</option>
          </select>
        </section>

        {/* Privacy & Data */}
        <section className="px-4 py-4 space-y-3">
          <h2 className="font-display text-[17px] font-extrabold text-tp-text">
            Privacy &amp; Data
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-tp-border text-[13px] font-bold text-tp-text hover:bg-tp-hover-strong"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-tp-danger/40 text-[13px] font-bold text-tp-danger hover:bg-tp-danger/10"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete Local Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void resetAllLocalData()}
                  className="px-4 py-2 rounded-full bg-tp-danger text-white text-[13px] font-bold"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 text-[13px] text-tp-text-secondary hover:text-tp-text"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Install App (PWA) */}
        <section className="px-4 py-4 space-y-2.5">
          <h2 className="font-display text-[17px] font-extrabold text-tp-text">
            Install Tech+ App (PWA)
          </h2>
          <p className="text-[13px] text-tp-text-secondary">
            Install Tech+ on your desktop or mobile home screen for standalone mode and offline cached reading.
          </p>
          <PWAInstallButton variant="card" />
        </section>

        {/* About */}
        <section className="px-4 py-4 space-y-1.5 text-[13px] text-tp-text-secondary">
          <h2 className="font-display text-[15px] font-bold text-tp-text">About Tech+</h2>
          <p>
            Tech+ (TXP) — Technology, understood. Language: {preferences.language}. PWA Release 2.0.
          </p>
        </section>
      </div>
    </div>
  );
};
